const mongoose = require('mongoose');
const cartModel = require("../models/cartModel");
const productModel = require("../models/productModel");
const ObjectId = mongoose.Types.ObjectId ;


// create cart
exports.createCart = async (req,res) => {
    try {
        let user_id = req.headers._id;
        const { product_id, product_name, color, size, qty } = req.body;

        // if stock available
        let product = await productModel.findById(product_id);

        //find existing cart
        let existingCart = await cartModel.findOne({
            user_id, 
            product_id, 
            product_name, 
            color, 
            size,
        });

        if( !!existingCart === true) {
            //for existing cart
            let newReqBody = {
                user_id, 
                product_id, 
                product_name, 
                color, 
                size,
                qty : parseInt(existingCart.qty) + parseInt(qty),
            }

            const carts = await cartModel.find({product_id}).select("qty");
            const totalQty = carts.reduce((sum,item) => sum + item.qty, 0);

            if(product?.stock < totalQty + qty) {
                return res.status(409).json({
                    success: false,
                    message: "Product is no longer in stock.",
                });
            }

            const updateData = await cartModel.updateOne(
                {
                    _id: existingCart._id,
                    user_id: existingCart.user_id,
                },
                { $set: newReqBody}
            );
            res.status(200).json({
            success: true,
            message: "product add to cart successfully",
            updateData,
            })

        } else {
            // for new product to add to cart
            const carts = await cartModel.find({product_id}).select("qty");
            const totalQty = carts.reduce((sum,item) => sum + item.qty, 0);

            if(product?.stock < totalQty + qty) {
                return res.statud(409).json({
                    success: false,
                    message: "Product is no longer in stock.",
                });
            }

            const data = await cartModel.create({
                user_id, 
                product_id, 
                product_name, 
                color, 
                qty,
                size,
            })

            res.status(200).json({
            success: true,
            message: "product add to cart successfully",
            data,
        })
        }

        
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.toString(),
            message: "Something went wrong",
    });
    }
};


//cart read
exports.readCart = async(req,res) => {
    try {
        let user_id = new ObjectId(req.headers._id) ;

        let matchStage = { $match: {user_id} };

        let joinWithProduct = {
            $lookup: 
            {from: "products",
            localField: "product_id",
            foreignField: "_id",
            as : "product",}
        }
        
        let unwindProductStage = { $unwind: "$product" };

        let joinWithBrand = {
            $lookup:
            {from: "brands",
            localField: "product.brand_id",
            foreignField: "_id",
            as : "brand",}
        }
        let joinWithCategory = {
            $lookup:
            {from: "categories",
            localField: "product.category_id",
            foreignField: "_id",
            as : "category",}
        }
        let unwindBrandStage = { $unwind: "$brand" };
        let unwindCategoryStage = { $unwind: "$category" };
        
        let projectStage = {
            $project: {
                _id : 1,
                user_id : 0,
                "product._id": 0,
                "product.category_id": 0,
                "product.brand_id": 0,
                "product.createdAt": 0,
                "product.updatedAt": 0,
                "product.description": 0,
                "brand._id" : 0,
                "brand.createdAt": 0,
                "brand.updatedAt": 0,
                "category._id" : 0,
                "category.createdAt": 0,
                "category.updatedAt": 0,

                category_id : 0,
                brand_id : 0,
                createdAt: 0,
                updatedAt: 0,

            }
        }

        let data = await cartModel.aggregate([
            matchStage, 
            joinWithProduct,
            unwindProductStage, 
            joinWithBrand, 
            unwindBrandStage,
            joinWithCategory, 
            unwindCategoryStage,
            projectStage
        ]);

        res.status(200).json({
            success: true,
            message: "cart fetched successfully",
            data,
        })

    } catch (error) {
        res.status(500).json({
        success: false,
        error: error.toString(),
        message: "Something went wrong",
    });
    }
};


//update cart
exports.updateCart = async (req,res) => {
    try {
        const { product_id, qty, inc } = req.body;

        let user_id = req.headers._id;
        let cart_id = new ObjectId(req.params.cart_id);
        let initQTY = 1;

        if(inc){
            //find the stock products
            let product = await productModel.findById(product_id);
            const carts = await cartModel.find({ product_id }).select("qty");
            const totalQty = carts.reduce((sum,item) => sum + item.qty, 0);

            if(product?.stock > totalQty + initQTY) {
                const data = await cartModel.updateOne(
                    { _id: cart_id, user_id: user_id },
                    { $set: { user_id, product_id, qty }}
                );
                return res.status(200).json({
                    success: true,
                    message: "cart update successfully, inc+",
                    data,
                });
            } else {
                return res.status(409).json({
                    success: true,
                    message: "added all the products in the stock",
                });
            }
        } else {
            const data = await cartModel.updateOne(
                    { _id: cart_id, user_id: user_id },
                    { $set: { user_id, product_id, qty }}
                );
            return res.status(200).json({
                    success: true,
                    message: "cart update successfully, inc-",
                    data,
                });
        }
    

    } catch (error) {
        res.status(500).json({
            success:false,
            error: error.toString(),
            message: "something went wrong"
        });
    }
};

//delete cart
exports.deleteCart = async (req,res) => {
    try {
        let cart_id = new ObjectId(req.params.cart_id);

        let data = await cartModel.findByIdAndDelete(cart_id);
        res.status(200).json({
            success: true,
            message: "cart deleted successfully",
        })
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.toString(),
            message: "Something went wrong",
    });
    }
};