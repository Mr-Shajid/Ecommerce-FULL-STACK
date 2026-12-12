const cartModel = require("../models/cartModel");
const productModel = require("../models/productModel");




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