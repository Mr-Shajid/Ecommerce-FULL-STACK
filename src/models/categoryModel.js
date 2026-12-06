const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const DataSchema = new mongoose.Schema({
    category_name: { type: String, unique: true, required: true },
    category_image: { type: String, required: true },
}, {
    timestamps: true,
    versionKey: false,
});


const categoryModel = mongoose.model('categories', DataSchema);
module.exports = categoryModel;