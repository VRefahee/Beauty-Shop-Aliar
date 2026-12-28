import mongoose from 'mongoose';

const productSchema = new mongoose.Schema(
  {
    nameFa: { type: String, required: true, trim: true },
    nameEn: { type: String, trim: true, default: '' },
    slug: { type: String, required: true, unique: true, index: true },
    category: { type: String, required: true, index: true },
    categorySlug: { type: String, required: true },
    subcategory: { type: String },
    brand: { type: String, required: true, index: true },
    brandSlug: { type: String, required: true },
    price: { type: Number, required: true },
    salePrice: { type: Number },
    discountPercent: { type: Number, default: 0 },
    images: [{ type: String, required: true }],
    rating: { type: Number, default: 5 },
    reviewCount: { type: Number, default: 0 },
    inStock: { type: Boolean, default: true },
    stock: { type: Number, default: 10 },
    stockCount: { type: Number, default: 10 },
    sku: { type: String },
    isAmazingOffer: { type: Boolean, default: false },
    isInstantOffer: { type: Boolean, default: false },
    isFeatured: { type: Boolean, default: false },
    isBestSeller: { type: Boolean, default: false },
    offerExpireHours: { type: Number, default: 24 },
    volume: { type: String },
    attributes: [
      {
        name: { type: String },
        value: { type: String },
      },
    ],
    description: { type: String },
    usageGuide: { type: String },
  },
  { timestamps: true }
);

export default mongoose.model('Product', productSchema);
