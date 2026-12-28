import mongoose from 'mongoose';

const mediaSchema = new mongoose.Schema(
  {
    filename: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    originalName: {
      type: String,
      required: true,
      trim: true,
    },
    url: {
      type: String,
      required: true,
      trim: true,
    },
    mimeType: {
      type: String,
      default: 'image/webp',
    },
    originalSize: {
      type: Number,
      required: true,
    },
    optimizedSize: {
      type: Number,
      required: true,
    },
    savingsPercent: {
      type: Number,
      default: 0,
    },
    width: {
      type: Number,
      default: 0,
    },
    height: {
      type: Number,
      default: 0,
    },
    category: {
      type: String,
      default: 'gallery',
      enum: ['gallery', 'product', 'category', 'banner', 'existing_optimized', 'general'],
    },
  },
  { timestamps: true }
);

export default mongoose.model('Media', mediaSchema);
