const mongoose = require('mongoose');
const categoryModel = require('../models/categoryModel');
const productModel = require('../models/productModel');
const ObjectId = mongoose.Types.ObjectId ;


// create category
exports.createCategory = async (req,res) => {
    try {
        const {category_name, category_image} = req.body;

        let data = await categoryModel.create({category_name, category_image});
        res.status(200).json({
            success: true,
            message: "category created successfully",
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

// get all category
exports.allCategory = async (req,res) => {
    try {
        let page_no = Number(req.params.page_no);
        let per_page = Number(req.params.per_page);
        
        let skipRow = (page_no - 1) * per_page;
        let sortStage = { createdAt: -1 };

        let joinWithProduct = {
            $lookup: {
                from: "products",
                localField: "_id",
                foreignField: "_category_id",
                as: "products",
            }
        };

        const addProductCount = {
            $addFields: {
                totalProduct: {$size: "$products"},
            },
        };

        let facetStage = {
            $facet: {
                totalCount: [{ $count: "count"}],
                categories: [
                    { $sort: sortStage },
                    { $skip: skipRow },
                    { $limit: per_page },
                    joinWithProduct,
                    addProductCount,
                    {
                        $project: {
                            upadetedAt: 0,
                            products: 0,
                        }
                    }
                ],
            }
        }

        let categories = await categoryModel.aggregate([facetStage])
        res.status(200).json({
            success: true,
            message: "category created successfully",
            data : categories[0],
        })
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.toString(),
            message: "Something went wrong",
    });
    }
};

//get single categoroy
exports.singleCategory = async(req,res) => {
    try {
        const { id } = req.params;

        let data = await categoryModel.findById(id);
        res.status(200).json({
            success: true,
            message: "single category fetched successfully",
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

//update category
exports.updateCategory = async(req,res) => {
    try {
        const { id } = req.params;
        let {category_name, category_image}=req.body;
        
        let data = await categoryModel.findByIdAndUpdate(id,{category_name, category_image},{new:true});
        res.status(200).json({
            success: true,
            message: "category updated successfully",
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

//delete category
exports.deleteCategory = async(req,res) => {
    try {
        const { id } = req.params;

        let products = await productModel.find({category_id : id});

        if(products.length > 0) {
            return res.status(409).json({
                success: false,
                message: "products exist under this category, delte those first"
            })
        }

        await categoryModel.findByIdAndDelete(id);
        res.status(200).json({
            success: true,
            message: "category deleted successfully",
        })
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.toString(),
            message: "Something went wrong",
    });
    }
};