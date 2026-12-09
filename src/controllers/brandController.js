const mongoose = require('mongoose');
const brandModel = require('../models/brandModel');
const productModel = require('../models/productModel');
const ObjectId = mongoose.Types.ObjectId ;



// create brand
exports.createBrand = async (req,res) => {
    try {
        const {brand_name, brand_image} = req.body;

        let data = await brandModel.create({brand_name, brand_image});
        res.status(200).json({
            success: true,
            message: "brand created successfully",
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

//all brand
exports.allBrand = async (req,res) => {
    try {
        let per_page = Number(req.params.per_page);
        let page_no = Number(req.params.page_no);

        let skipRow = (page_no - 1) * per_page;
        let sortStage = {createdAt : -1, };

        let joinWithProduct = {
            $lookup: {
                from: "products",
                localField: "_id",
                foreignField: "brand_id",
                as : "products"
            }
        };

        const addProductCount = {
            $addFields: {
                totalProduct : {$size: "$products"}
            }
        };

        let facetStage = {
            $facet: {
                toatlCount : [{$count : "count"}],
                brands: [
                    { $sort: sortStage },
                    { $limit: per_page },
                    { $skip: skipRow },
                    joinWithProduct,
                    addProductCount,
                    {
                        $project : {
                            updatedAt : 0,
                            products: 0
                        }
                    }
                ]
            }
        };

        let brands = await brandModel.aggregate([facetStage]);
        res.status(200).json({
            success: true,
            message: "brands fetched successfully",
            data: brands[0],
        })
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.toString(),
            message: "Something went wrong",
    });
    }
};

//get single brand
exports.singleBrand = async(req,res) => {
    try {
        const { id } = req.params;

        let data = await brandModel.findById(id);
        res.status(200).json({
            success: true,
            message: "single brand fetched successfully",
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

//update eBrand
exports.updateBrand = async(req,res) => {
    try {
        const { id } = req.params;
        let {brand_name, brand_image}=req.body;
        
        let data = await brandModel.findByIdAndUpdate(id,{brand_name, brand_image},{new:true});
        return res.status(200).json({
            success: true,
            message: "brand updated successfully",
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

//delete Brand
exports.deleteBrand = async(req,res) => {
    try {
        const { id } = req.params;

        let products = await productModel.find({brand_id : id});

        if(products.length > 0) {
            return res.status(409).json({
                success: false,
                message: "products exist under this brand, delte those first"
            })
        }

        await brandModel.findByIdAndDelete(id);
        res.status(200).json({
            success: true,
            message: "brand deleted successfully",
        })
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.toString(),
            message: "Something went wrong",
    });
    }
};