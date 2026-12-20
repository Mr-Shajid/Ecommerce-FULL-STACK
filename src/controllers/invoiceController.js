const mongoose = require('mongoose');
const cartModel = require('../models/cartModel');
const invoiceProductModel = require('../models/invoiceProductModel');
const productModel = require('../models/productModel');
const ObjectId = mongoose.Types.ObjectId;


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

            let paymentSetting = {};


        } else {

        }


    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.toString(),
            message: "something went wrong"
        })
    }
}