import mongoose from 'mongoose';

const brandSchema = new mongoose.Schema(
  {
    nameFa: { type: String, required: true },
    nameEn: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    logo: { type: String },
    productCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export default mongoose.model('Brand', brandSchema);
