import mongoose from 'mongoose';

const orderSchema = new mongoose.Schema(
  {
    trackingCode: { type: String, required: true, unique: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    paymentMethod: { type: String, default: 'درگاه آنلاین بیت‌پی (شاپرک)' },
    customer: {
      name: { type: String, required: true },
      phone: { type: String, required: true, index: true },
      registrationPhone: { type: String },
      email: { type: String },
      province: { type: String, default: 'تهران' },
      city: { type: String, default: 'تهران' },
      address: { type: String, required: true },
      postalCode: { type: String, default: '' },
    },
    items: [
      {
        product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
        nameFa: { type: String, required: true },
        nameEn: { type: String },
        category: { type: String, default: 'لوازم آرایشی و بهداشتی' },
        image: { type: String },
        price: { type: Number, required: true },
        quantity: { type: Number, required: true, min: 1 },
      },
    ],
    totalPrice: { type: Number, required: true },
    discountAmount: { type: Number, default: 0 },
    shippingFee: { type: Number, default: 160000 },
    finalAmount: { type: Number, required: true },
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid', 'failed', 'refunded', 'cancelled'],
      default: 'paid',
    },
    status: {
      type: String,
      enum: ['pending', 'processing', 'packed', 'shipped', 'delivered', 'cancelled'],
      default: 'processing',
    },
    timeline: [
      {
        status: { type: String, required: true },
        title: { type: String, required: true },
        description: { type: String },
        date: { type: Date, default: Date.now },
      },
    ],
    postTrackingNumber: { type: String },
    authority: { type: String, index: true },
    refId: { type: String },
    cardPan: { type: String },
    transId: { type: String },
    idGet: { type: String, index: true },
    paymentGateway: { type: String, default: 'bitpay' },
    // TorobPay CPG Specific Fields
    paymentToken: { type: String, index: true },
    transactionId: { type: String, index: true },
    torobpayStatus: {
      type: String,
      default: '',
    },
    torobpayPaidAt: { type: Date },
  },
  { timestamps: true }
);

export default mongoose.model('Order', orderSchema);
