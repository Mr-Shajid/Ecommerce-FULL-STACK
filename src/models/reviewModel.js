const mongoose = require('mongoose');

const DataSchema = new mongoose.Schema( {
    user_id: { type: mongoose.Schema.Types.ObjectId, required: true, ref: 'users' },
    product_id: { type: mongoose.Schema.Types.ObjectId, required: true, ref: 'products' },
    invoice_id: { type: mongoose.Schema.Types.ObjectId, required: true, ref: 'invoices' },

    des: { type: String, required: true },
    rating: { type: Number, required: true },
}, {
    timestamps: true,
    versionKey: false,
} );

const reviewModel = mongoose.model('reviews', DataSchema);
module.exports = reviewModel;