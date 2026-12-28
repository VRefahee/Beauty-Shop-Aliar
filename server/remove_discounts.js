import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Product from './models/Product.js';

dotenv.config();
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/beauty-shop';

async function updateProducts() {
  await mongoose.connect(MONGODB_URI);
  console.log('Connected to MongoDB');

  // 1. Update rare-beauty product to match its actual image (Youbeilo Cleansing Oil)
  await Product.updateOne(
    { slug: 'rare-beauty-blush-bloom-lipstick' },
    {
      $set: {
        nameFa: 'روغن پاک‌کننده منافذ پوست یوپلو',
        nameEn: 'Youbeilo Pore Cleansing Oil 200ml',
        category: 'مراقبت از پوست',
        categorySlug: 'skin-care',
        subcategory: 'پاک‌کننده',
        brand: 'یوپلو',
        brandSlug: 'youbeilo',
        price: 1480000,
        salePrice: 1480000,
        discountPercent: 0,
        description: 'روغن پاک‌کننده و پاکسازی عمیق منافذ پوست با عصاره چای سبز و فرمولاسیون گیاهی تسکین‌بخش.',
      }
    }
  );

  // 2. Set discountPercent to 0 and salePrice to price for ALL products
  const products = await Product.find({});
  for (const p of products) {
    const finalPrice = p.salePrice && p.salePrice < p.price ? p.salePrice : p.price;
    p.price = finalPrice;
    p.salePrice = finalPrice;
    p.discountPercent = 0;
    await p.save();
  }

  console.log(`Updated ${products.length} products to have ZERO discount!`);
  await mongoose.disconnect();
}

updateProducts().catch(console.error);
