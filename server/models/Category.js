import mongoose from 'mongoose';

const categorySchema = new mongoose.Schema(
  {
    nameFa: { type: String, required: true },
    nameEn: { type: String, default: '' },
    slug: { type: String, required: true, unique: true },
    icon: { type: String },
    image: { type: String },
    itemCount: { type: Number, default: 0 },
    subcategories: [
      {
        nameFa: { type: String, required: true },
        slug: { type: String, required: true },
        items: [{ type: String }],
      },
    ],
  },
  { timestamps: true }
);

export default mongoose.model('Category', categorySchema);
