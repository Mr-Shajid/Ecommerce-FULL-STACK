const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const DataSchema = new mongoose.Schema({
    brand_name: { type: String, unique: true, required: true },
    brand_image: { type: String, required: true },
}, {
    timestamps: true,
    versionKey: false,
});


const brandModel = mongoose.model('brands', DataSchema);
module.exports = brandModel;