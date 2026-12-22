const mongoose = require('mongoose');
const cartModel = require('../models/cartModel');
const invoiceProductModel = require('../models/invoiceProductModel');
const productModel = require('../models/productModel');
const userModel = require('../models/userModel');
const invoiceModel = require('../models/invoiceModel');
const ObjectId = mongoose.Types.ObjectId;
const axios = require('axios');

let redirect_url = "/cart-thank-you";

//create invoice
exports.createInvoice = async(req,res) => {
    try {
        let user_id = new ObjectId(req.headers._id);
        let cus_email = req.headers.email;

  //..............calcultaion of total payable and vat......

        let matchStage = {$match: { user_id }};
        let joinStageWithProduct = {
            $lookup: {
                from: "products",
                localField: "product_id",
                foreignField: "_id",
                as: "product",
            }
        };
        let unwindProductStage = { $unwind : "$product" };

        let cartProducts = await cartModel.aggregate([
            matchStage,
            joinStageWithProduct,
            unwindProductStage
        ])
        if(cartProducts.length > 0) {
            let totalAmount = 0;

            cartProducts.forEach((item)=> {
                let price;

                if(item?.product?.is_discunt === true) {
                    price = parseFloat(item?.product?.discount_price);
                } else {
                    price = parseFloat(item?.product?.price);
                }

                totalAmount = totalAmount + parseInt(item?.qty) * price;
            });
           
            let vat = totalAmount * 0.15 ;
            let shipping = 75;
            let totalPayable = totalAmount + vat + shipping;

   //............ prepare customer details and shipping details.....

            let user = await userModel.findById(user_id);
            if([user.cus_name,
                user.cus_add,
                user.cus_city,
                user.cus_country,
                user.cus_fax,
                user.cus_phone,
                user.cus_postcode,
                user.cus_state,
                user.ship_name,
                user.ship_add,
                user.ship_city,
                user.ship_country,
                user.ship_phone,
                user.ship_postcode,
                user.ship_state,].every((v)=> v === undefined)) {
                    return res.status(412).json({//412 required conditions not met
                        success: false,
                        message: "please go to dashboard and complete your profile information data!",
                    })
                }
            
            let cus_details = {
                Name: user?.cus_name,
                Email: cus_email,
                Address: user?.cus_add,
                Phone: user?.cus_phone,
            };
            let ship_details = {
                Name: user?.ship_name,
                City: user?.ship_city,
                Address: user?.ship_add,
                Phone: user?.ship_phone,
            }    
            

      //..........tanasiction and others id...............

            let tran_id = "tra-" + Date.now() + Math.floor(Math.random() * 90000000);
            let val_id = "val-" + Date.now() + Math.floor(Math.random() * 90000000);

      //...........create invoice.............
            
            let createInvoice = await invoiceModel.create({
                user_id: user_id,
                payable: parseFloat(totalPayable).toFixed(2),
                cus_details: cus_details,
                ship_details: ship_details,
                tran_id: tran_id,
                val_id: val_id,
                vat: vat,
                total: totalAmount,
            });

    //.............create invoice product.................

            let invoice_id = createInvoice._id;
            cartProducts.forEach(async(item)=> {
                await invoiceProductModel.create({
                    user_id : user_id,
                    product_id: item?.product_id,
                    invoice_id: invoice_id,
                    product_name: item?.product_name,
                    qty: item?.qty,
                    price: item.product.is_discunt === true
                    ? item?.product?.discount_price
                    : item?.product?.price,
                    color: item?.color,
                    size: item?.size
                })
            })

        // ..............remove stock ............

            for(const item of cartProducts){
                await productModel.updateOne(
                    {_id: item.product_id },
                    { $inc: { stock: -item.qty } }
                );
            }

        //..................remove carts............
        await cartModel.deleteMany({ user_id: user_id });

        //.............prepare SSL Payment................

            let paymentSetting = {
                store_id: process.env.SSLCZ_STORE_ID,
                store_passwd: process.env.SSLCZ_STORE_PASSWD,
                currency: process.env.SSLCZ_CURRENCY,
                success_url: process.env.SSLCZ_SUCCESS_URL,
                fail_url: process.env.SSLCZ_FAIL_URL,
                cancel_url: process.env.SSLCZ_CANCEL_URL,
                ipn_url: process.env.SSLCZ_IPN_URL,
                init_url: process.env.SSLCZ_INIT_URL,
            };

            let form = new FormData();
                //request parameters
            form.append("store_id",paymentSetting.store_id);
            form.append("store_passwd",paymentSetting.store_passwd);
            form.append("total_amount",totalPayable.toString());
            form.append("currency",paymentSetting.currency);
            form.append("tran_id",tran_id);
            form.append("success_url",`${paymentSetting.success_url}/${tran_id}`);
            form.append("fail_url",`${paymentSetting.fail_url}/${tran_id}`);
            form.append("cancel_url",`${paymentSetting.cancel_url}/${tran_id}`);
            form.append("ipn_url",`${paymentSetting.ipn_url}/${tran_id}`);

            //customer information
            form.append("cus_name", user?.cus_name);
            form.append("cus_email", cus_email);
            form.append("cus_add1", user?.cus_add);
            form.append("cus_add2", user?.cus_add);
            form.append("cus_city", user?.cus_city);
            form.append("cus_state", user?.cus_state);
            form.append("cus_postcode", user?.cus_postcode);
            form.append("cus_country", user?.cus_country);
            form.append("cus_phone", user?.cus_phone);

            //shipping information
            form.append("shipping_method", "YES")
            form.append("ship_name", user?.ship_name);
            form.append("ship_add1", user?.ship_add);
            form.append("ship_add2", user?.ship_add);
            form.append("ship_city", user?.ship_city);
            form.append("ship_state", user?.ship_state);
            form.append("ship_country", user?.ship_country);
            form.append("ship_postcode", user?.ship_postcode);
            form.append("ship_phone", user?.ship_phone);

            //product information
            form.append("product_name", "According Invoice");
            form.append("product_category", "According Invoice");
            form.append("product_profile", "According Invoice");
            form.append("product_amount", Number(totalPayable).toFixed(2));


            let SSLRes = await axios.post(paymentSetting.init_url, form);
            res.status(200).json({
                success: true,
                message: "payment updated successfully",
                data: SSLRes.data,
            })

        } else {
            return res.status(200).json({
                success: false,
                message: "cart empty"
            })
        }


    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.toString(),
            message: "something went wrong"
        })
    }
};

//read all invoice of a single user
exports.readAllInvoiceSingleUser = async(req,res) => {
    try {
        let user_id = new ObjectId(req.headers._id);
        let page_no = Number(req.params.page_no);
        let per_page = Number(req.params.per_page);

        let skipRow = (page_no - 1) * per_page;
        let matchStage = {
            $match : {
                user_id : user_id,
            },
        };

        let sortStage = { createdAt: -1 };

        let facetStage = {
            $facet: {
                totalCount: [ { $count: "count"}],
                data: [{$sort: sortStage}, {$skip: skipRow}, {$limit: per_page}]
            },
        };

        let products = await invoiceModel.aggregate([matchStage,facetStage]);

        res.status(200).json({
            success: true,
            message: "invoice fetched successfully",
            data: products[0],
        })
        
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.toString(),
            message: "something went wrong"
        })
    }
};

// read single invoice of a single user
exports.readSingleInvoiceSingleUser = async(req,res) => {
    try {
        let invoice_id = new ObjectId(req.params.invoice_id);

        let matchStage = {
            $match : {
                _id : invoice_id,
            },
        };


        let jointStageWithInvoiceProduct = {
            $lookup : {
                from: "invoicesproducts",
                localField: "_id",
                foreignField: "invoice_id",
                as: "invoiceProducts"
            }
        };

        let data = await invoiceModel.aggregate([
            matchStage,
            jointStageWithInvoiceProduct,
        ])

        res.status(200).json({
            success: true,
            message: "single invoice fetched successfully",
            data: data?.[0],
        })
        
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.toString(),
            message: "something went wrong"
        })
    }
};

// read invoice product list single user
exports.readInvoiceProductListSingleUser = async(req,res) => {
    try {
        let user_id = new ObjectId(req.headers._id);
        let page_no = Number(req.params.page_no);
        let per_page = Number(req.params.per_page);

        let skipRow = (page_no - 1) * per_page;
        let matchStage = {
            $match : {
                user_id : user_id,
            },
        };

        let sortStage = { createdAt: -1 };

        let joinStageWithProduct = {
            $lookup: {
                from: "products",
                localField: "product_id",
                foreignField: "_id",
                as: "product",
            },
        };

        //let unwindStage = {$unwind: "$product"};

        let projectionStage = {};
        let facetStage = {
            $facet: {
                totalCount: [{$count: "count"}],
                products: [
                    {$sort: sortStage},
                    {$skip: skipRow},
                    {$limit: per_page},
                ]
            }
        }

        let products = await invoiceProductModel.aggregate([matchStage,joinStageWithProduct,facetStage])


        res.status(200).json({
            success: true,
            message: " invoice product fetched successfully",
            data: products[0],
        })
        
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.toString(),
            message: "something went wrong"
        })
    }
};

//payment success
exports.paymentSuccess = async(req,res) => {
    try {
        
        let trx_id = req.params.trx_id;

        await invoiceModel.updateOne(
            { tran_id : trx_id },
            { payment_status: "success" }
        );

        res.redirect(redirect_url);

     
        
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.toString(),
            message: "something went wrong"
        });
    }
};

//payment cancel
exports.paymentCancel = async(req,res) => {
    try {
        
        let trx_id = req.params.trx_id;

        await invoiceModel.updateOne(
            { tran_id : trx_id },
            { payment_status: "cancel" }
        );

        res.redirect(redirect_url);

     
        
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.toString(),
            message: "something went wrong"
        });
    }
};

//payment fail
exports.paymentFail = async(req,res) => {
    try {
        
        let trx_id = req.params.trx_id;

        await invoiceModel.updateOne(
            { tran_id : trx_id },
            { payment_status: "fail" }
        );

        res.redirect(redirect_url);

     
        
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.toString(),
            message: "something went wrong"
        });
    }
};

//payment-ipn
exports.paymentIpn = async(req,res) => {
    try {
        
        let trx_id = req.params.trx_id;

        res.status(200).json({
            success: true,
            message: "check email",
        })

     
        
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.toString(),
            message: "something went wrong"
        });
    }
};