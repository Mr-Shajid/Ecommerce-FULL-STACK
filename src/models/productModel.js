const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const DataSchema = new mongoose.Schema({
    title: { type: String },
    images: [String],
    short_description: { type: String },
    price: { type: Number },
    is_discunt: { type: Boolean, default: false },
    discount_price: { type: Number },
    remark: { type: String },
    stock: { type: Number },
    color: [String],
    size: [String],
    description: { type: String },

    category_id: { type: mongoose.Schema.Types.ObjectId, required: true, ref: 'categories' },
    brand_id: { type: mongoose.Schema.Types.ObjectId, required: true, ref: 'brands' },
}, {
    timestamps: true,
    versionKey: false,
});


const productModel = mongoose.model('products', DataSchema);
module.exports = productModel;