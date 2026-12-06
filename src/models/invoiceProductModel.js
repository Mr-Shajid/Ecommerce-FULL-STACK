const mongoose = require('mongoose');

const DataSchema = new mongoose.Schema({
    user_id: { type: mongoose.Schema.Types.ObjectId, required: true, ref: 'users' },
    product_id: { type: mongoose.Schema.Types.ObjectId, required: true, ref: 'products' },
    invoice_id: { type: mongoose.Schema.Types.ObjectId, required: true, ref: 'invoices' },
    product_name: { type: String, required: true },
    qty: { type: Number, required: true },
    price: { type: Number, required: true },
    color: { type: String, required: true },
    size: { type: String, required: true },
}, {
    timestamps: true,
    versionKey: false,
});


const invoiceProductModel = mongoose.model('invoicesproducts', DataSchema);
module.exports = invoiceProductModel;