import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Product from './models/Product.js';
import Category from './models/Category.js';
import Brand from './models/Brand.js';
import Order from './models/Order.js';

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/beauty-shop';

const sampleCategories = [
  {
    nameFa: 'محصولات آرایشی',
    nameEn: 'Makeup Products',
    slug: 'arayesh',
    icon: 'Sparkles',
    image: '/demo-assets/ca1-300x300.png',
    itemCount: 48,
    subcategories: [
      {
        nameFa: 'آرایش صورت',
        slug: 'face-makeup',
        items: ['کرم پودر', 'پنکیک', 'کانسیلر', 'پرایمر', 'رژگونه', 'فیکساتور'],
      },
      {
        nameFa: 'آرایش چشم',
        slug: 'eye-makeup',
        items: ['ریمل', 'سایه چشم', 'خط چشم', 'تقویت مژه'],
      },
      {
        nameFa: 'آرایش لب',
        slug: 'lip-makeup',
        items: ['رژ لب جامد', 'رژ لب مایع', 'تینت لب', 'خط لب', 'بالم لب'],
      },
      {
        nameFa: 'ابزار آرایشی',
        slug: 'makeup-tools',
        items: ['براش و پد', 'فر مژه', 'آینه', 'کیف آرایشی'],
      },
    ],
  },
  {
    nameFa: 'مراقبت از پوست',
    nameEn: 'Skin Care',
    slug: 'skin-care',
    icon: 'Droplets',
    image: '/demo-assets/skin-care.png',
    itemCount: 36,
    subcategories: [
      {
        nameFa: 'مرطوب‌کننده و آبرسان',
        slug: 'moisturizers',
        items: ['کرم آبرسان', 'سرم هیالورونیک', 'لوسیون صورت'],
      },
      {
        nameFa: 'ضد آفتاب',
        slug: 'sunscreen',
        items: ['ضد آفتاب رنگی', 'ضد آفتاب بی‌رنگ', 'فلوئید ضد آفتاب'],
      },
      {
        nameFa: 'ضد لک و روشن‌کننده',
        slug: 'serums',
        items: ['سرم ویتامین سی', 'سرم رتینول', 'سرم نیاسینامید'],
      },
    ],
  },
  {
    nameFa: 'مراقبت از مو',
    nameEn: 'Hair Care',
    slug: 'hair-care',
    icon: 'Scissors',
    image: '/demo-assets/hair-care.png',
    itemCount: 24,
    subcategories: [
      {
        nameFa: 'شامپو و تمیزکننده',
        slug: 'shampoos',
        items: ['شامپو بدون سولفات', 'شامپو ضد ریزش', 'شامپو کراتینه'],
      },
      {
        nameFa: 'تثبیت‌کننده و حالت‌دهنده',
        slug: 'styling',
        items: ['ماسک مو', 'روغن آرگان', 'اسپری وکس'],
      },
    ],
  },
  {
    nameFa: 'عطر و ادکلن',
    nameEn: 'Perfume & Fragrance',
    slug: 'perfume',
    icon: 'Flower2',
    image: '/demo-assets/perfum.png',
    itemCount: 20,
    subcategories: [
      {
        nameFa: 'عطر زنانه',
        slug: 'women-perfume',
        items: ['ادو پرفیوم', 'ادو تویلت', 'بادی اسپلش'],
      },
      {
        nameFa: 'عطر مردانه',
        slug: 'men-perfume',
        items: ['ادو پرفیوم بوگاتی', 'ساواج دیور', 'کرید اونتوس'],
      },
    ],
  },
  {
    nameFa: 'بهداشت شخصی',
    nameEn: 'Personal Hygiene',
    slug: 'hygiene',
    icon: 'HeartHandshake',
    image: '/demo-assets/p-1-150x150.png',
    itemCount: 18,
    subcategories: [
      {
        nameFa: 'بهداشت بدن',
        slug: 'body-hygiene',
        items: ['ژل بهداشتی بانوان', 'مام رول', 'اسپری دئودورانت'],
      },
    ],
  },
];

const sampleBrands = [
  {
    nameFa: 'ریر بیوتی',
    nameEn: 'Rare Beauty',
    slug: 'rare-beauty',
    logo: '/demo-assets/ca1-300x300.png',
    productCount: 12,
  },
  {
    nameFa: 'مک',
    nameEn: 'MAC',
    slug: 'mac',
    logo: '/demo-assets/mac.png',
    productCount: 15,
  },
  {
    nameFa: 'نارس',
    nameEn: 'NARS',
    slug: 'nars',
    logo: '/demo-assets/nars.png',
    productCount: 9,
  },
  {
    nameFa: 'بنفیت',
    nameEn: 'Benefit',
    slug: 'benefit',
    logo: '/demo-assets/benefit.png',
    productCount: 8,
  },
  {
    nameFa: 'دِ بالم',
    nameEn: 'The Balm',
    slug: 'the-balm',
    logo: '/demo-assets/balm.png',
    productCount: 7,
  },
  {
    nameFa: 'پرایم',
    nameEn: 'Prime',
    slug: 'prime',
    logo: '/demo-assets/c2.png',
    productCount: 6,
  },
  {
    nameFa: 'لایسل',
    nameEn: 'Liesel',
    slug: 'liesel',
    logo: '/demo-assets/c3.png',
    productCount: 5,
  },
];

const sampleProducts = [
  {
    nameFa: 'Blush Bloom مدل Rare Beauty رژ لب',
    nameEn: 'Blush Bloom Rare Beauty',
    slug: 'rare-beauty-blush-bloom-lipstick',
    category: 'محصولات آرایشی',
    categorySlug: 'arayesh',
    subcategory: 'رژ لب',
    brand: 'ریر بیوتی',
    brandSlug: 'rare-beauty',
    price: 1850000,
    salePrice: 1480000,
    discountPercent: 20,
    images: [
      '/demo-assets/product-2.png',
      '/demo-assets/ca1-300x300.png',
    ],
    rating: 4.9,
    reviewCount: 38,
    inStock: true,
    stockCount: 14,
    sku: 'RB-BLUSH-01',
    isAmazingOffer: true,
    isInstantOffer: true,
    isFeatured: true,
    isBestSeller: true,
    volume: '3.8g',
    attributes: [
      { name: 'جلوه نهایی', value: 'مات و مخملی' },
      { name: 'ماندگاری', value: '۱۲ ساعته ضد آب' },
      { name: 'کشور مبدا', value: 'آمریکا' },
    ],
    description: 'رژ لب مخملی ریر بیوتی مدل Blush Bloom با بافتی سبک و رنگ‌دانه‌های غنی، به لب‌ها طراوت و ظاهری برجسته بدون احساس خشکی می‌بخشد.',
    usageGuide: 'به طور یکنواخت از مرکز لب بالا به سمت گوشه‌ها کشیده شود.',
  },
  {
    nameFa: 'ژل کرم ضد آفتاب ساین اسکین',
    nameEn: 'Free sun screen cream gel for oily skin',
    slug: 'synskin-sunscreen-gel',
    category: 'مراقبت از پوست',
    categorySlug: 'skin-care',
    subcategory: 'ضد آفتاب ها',
    brand: 'پرایم',
    brandSlug: 'prime',
    price: 320000,
    salePrice: 288000,
    discountPercent: 10,
    images: [
      '/demo-assets/product-4.png',
    ],
    rating: 4.7,
    reviewCount: 24,
    inStock: true,
    stockCount: 35,
    sku: 'SYN-SUN-50',
    isAmazingOffer: true,
    isInstantOffer: false,
    isFeatured: true,
    isBestSeller: true,
    volume: '50ml',
    attributes: [
      { name: 'نوع پوست', value: 'چرب و مستعد آکنه' },
      { name: 'SPF', value: '50+' },
    ],
    description: 'ژل کرم ضد آفتاب ساین اسکین با فاکتور محافظتی بسیار بالا و بافت بر پایه آب و فاقد چربی.',
  },
  {
    nameFa: 'کرم آبرسان لایسل پوست خشک و نرمال',
    nameEn: 'Centella Hydrasel Rich Moisturizing Cream',
    slug: 'liesel-centella-hydrasel-cream',
    category: 'مراقبت از پوست',
    categorySlug: 'skin-care',
    subcategory: 'مرطوب کننده',
    brand: 'لایسل',
    brandSlug: 'liesel',
    price: 490000,
    salePrice: 395000,
    discountPercent: 19,
    images: [
      '/demo-assets/product-5-300x274.png',
    ],
    rating: 4.8,
    reviewCount: 19,
    inStock: true,
    stockCount: 30,
    sku: 'LSL-502',
    isAmazingOffer: true,
    isInstantOffer: true,
    isFeatured: true,
    isBestSeller: false,
    volume: '50ml',
    attributes: [
      { name: 'نوع پوست', value: 'خشک و حساس' },
      { name: 'عصاره', value: 'سنتلا آسیاتیکا' },
    ],
    description: 'کرم مرطوب‌کننده قوی لایسل سرشار از عصاره گیاهی سنتلا جهت التیام‌بخشی، هیدراتاسیون عمقی و رفع خشکی‌های مزمن پوست.',
  },
  {
    nameFa: 'کرم آبرسان پوست چرب ۵۰ میلی لیتر',
    nameEn: 'Racuten Hydrating Cream 50ml',
    slug: 'racuten-hydrating-cream',
    category: 'مراقبت از پوست',
    categorySlug: 'skin-care',
    subcategory: 'مرطوب کننده',
    brand: 'لایسل',
    brandSlug: 'liesel',
    price: 450000,
    salePrice: 360000,
    discountPercent: 20,
    images: [
      '/demo-assets/product-6-2.png',
      '/demo-assets/product-6-2-300x280.png',
    ],
    rating: 4.6,
    reviewCount: 18,
    inStock: true,
    stockCount: 22,
    sku: 'RCT-50',
    isAmazingOffer: true,
    isInstantOffer: false,
    isFeatured: true,
    isBestSeller: true,
    volume: '50ml',
  },
  {
    nameFa: 'ژل بهداشتی بانوان لامینین حجم ۲۰۰ میلی لیتر',
    nameEn: 'LAMININ INTIMATE CLEAN GEL FOR WOMEN',
    slug: 'laminin-intimate-clean-gel',
    category: 'بهداشت شخصی',
    categorySlug: 'hygiene',
    subcategory: 'بهداشت شخصی',
    brand: 'لایسل',
    brandSlug: 'liesel',
    price: 250000,
    salePrice: 200000,
    discountPercent: 20,
    images: [
      '/demo-assets/product-7-2.png',
      '/demo-assets/product-7-2-300x280.png',
    ],
    rating: 4.8,
    reviewCount: 31,
    inStock: true,
    stockCount: 50,
    sku: 'LMN-GEL-200',
    isAmazingOffer: false,
    isInstantOffer: true,
    isFeatured: true,
    isBestSeller: true,
    volume: '200ml',
  },
  {
    nameFa: 'سرم ویتامین سی پرایم مدل C-Prime',
    nameEn: 'Prime Vitamin C Serum 30ml',
    slug: 'prime-vitamin-c-serum',
    category: 'مراقبت از پوست',
    categorySlug: 'skin-care',
    subcategory: 'سرم صورت',
    brand: 'پرایم',
    brandSlug: 'prime',
    price: 2600000,
    salePrice: 2100000,
    discountPercent: 20,
    images: [
      '/demo-assets/product-8.png',
      '/demo-assets/product-8-300x300.png',
    ],
    rating: 4.8,
    reviewCount: 42,
    inStock: true,
    stockCount: 25,
    sku: 'PRM-8821',
    isAmazingOffer: true,
    isInstantOffer: false,
    isFeatured: true,
    isBestSeller: true,
    volume: '30ml',
    description: 'سرم ویتامین C پرایم یک آنتی‌اکسیدان بسیار قدرتمند است که تیرگی‌ها و لک‌های ناشی از آفتاب را کاهش داده و موجب درخشندگی چهره می‌گردد.',
  },
  {
    nameFa: 'شامپو بدون سولفات Form',
    nameEn: 'Best Form Cleanse Shampoo Dupes',
    slug: 'form-cleanse-shampoo',
    category: 'مراقبت از مو',
    categorySlug: 'hair-care',
    subcategory: 'شامپو بدون سولفات',
    brand: 'تونی اند گای',
    brandSlug: 'toni-guy',
    price: 780000,
    salePrice: 624000,
    discountPercent: 20,
    images: [
      '/demo-assets/product-9.png',
      '/demo-assets/product-9-300x280.png',
    ],
    rating: 4.6,
    reviewCount: 15,
    inStock: true,
    stockCount: 18,
    sku: 'FORM-SHP-01',
    isAmazingOffer: true,
    isInstantOffer: true,
    isFeatured: true,
    isBestSeller: true,
    volume: '300ml',
  },
  {
    nameFa: 'مرطوب کننده و لیفت کننده فنسل ۱۸ میل',
    nameEn: 'Fancl Moist & Lift Essence 18ml',
    slug: 'fancl-moist-lift-essence',
    category: 'مراقبت از پوست',
    categorySlug: 'skin-care',
    subcategory: 'مرطوب کننده',
    brand: 'شیسیدو',
    brandSlug: 'shiseido',
    price: 3400000,
    salePrice: 2890000,
    discountPercent: 15,
    images: [
      '/demo-assets/product_10-1-300x280.png',
    ],
    rating: 5.0,
    reviewCount: 28,
    inStock: true,
    stockCount: 8,
    sku: 'FNCL-18',
    isAmazingOffer: false,
    isInstantOffer: true,
    isFeatured: true,
    isBestSeller: true,
    volume: '18ml',
  },
  {
    nameFa: 'فوم پاک کننده کرمی پوست SHISEIDO',
    nameEn: 'Shiseido Benefiance Creamy Cleansing Foam',
    slug: 'shiseido-creamy-foam',
    category: 'مراقبت از پوست',
    categorySlug: 'skin-care',
    subcategory: 'شوینده صورت',
    brand: 'شیسیدو',
    brandSlug: 'shiseido',
    price: 2900000,
    salePrice: 2465000,
    discountPercent: 15,
    images: [
      '/demo-assets/product-11-300x300.png',
    ],
    rating: 4.9,
    reviewCount: 20,
    inStock: true,
    stockCount: 10,
    sku: 'SHS-FOAM-125',
    isAmazingOffer: false,
    isInstantOffer: false,
    isFeatured: true,
    isBestSeller: true,
    volume: '125ml',
  },
  {
    nameFa: 'اسپری وکس حالت دهنده تونی اند گای مدل استایل',
    nameEn: 'Toni&Guy Style Spray Wax2',
    slug: 'toni-guy-spray-wax-2',
    category: 'مراقبت از مو',
    categorySlug: 'hair-care',
    subcategory: 'حالت دهنده مو',
    brand: 'تونی اند گای',
    brandSlug: 'toni-guy',
    price: 650000,
    salePrice: 520000,
    discountPercent: 20,
    images: [
      '/demo-assets/product-12-300x300.png',
    ],
    rating: 4.8,
    reviewCount: 22,
    inStock: true,
    stockCount: 15,
    sku: 'TG-WAX-150',
    isAmazingOffer: false,
    isInstantOffer: true,
    isFeatured: true,
    isBestSeller: true,
    volume: '150ml',
  },
  {
    nameFa: 'کانسیلر SPF15 بژ روشن ورونیک',
    nameEn: 'CONCEALER SPF15 VERONIQUE',
    slug: 'veronique-concealer-spf15',
    category: 'محصولات آرایشی',
    categorySlug: 'arayesh',
    subcategory: 'آرایش صورت',
    brand: 'نارس',
    brandSlug: 'nars',
    price: 890000,
    salePrice: 712000,
    discountPercent: 20,
    images: [
      '/demo-assets/product-13-1-300x280.png',
    ],
    rating: 4.7,
    reviewCount: 16,
    inStock: true,
    stockCount: 12,
    sku: 'VRN-CNC-02',
    isAmazingOffer: false,
    isInstantOffer: false,
    isFeatured: true,
    isBestSeller: false,
    volume: '8ml',
  },
  {
    nameFa: 'لوسیون نرم کننده کلاسیک تونی اند گای',
    nameEn: 'Toni&Guy Classic Smoothing Lotion',
    slug: 'toni-guy-smoothing-lotion',
    category: 'مراقبت از مو',
    categorySlug: 'hair-care',
    subcategory: 'مراقبت از مو',
    brand: 'تونی اند گای',
    brandSlug: 'toni-guy',
    price: 720000,
    salePrice: 576000,
    discountPercent: 20,
    images: [
      '/demo-assets/product-14-300x300.png',
    ],
    rating: 4.7,
    reviewCount: 14,
    inStock: true,
    stockCount: 19,
    sku: 'TG-SMT-200',
    isAmazingOffer: false,
    isInstantOffer: false,
    isFeatured: true,
    isBestSeller: true,
    volume: '200ml',
  },
];

const sampleOrders = [
  {
    trackingCode: 'BTY-849102',
    customer: {
      name: 'سارا رضایی',
      phone: '09123456789',
      email: 'sara.rezaei@example.com',
      address: 'تهران، نیاوران، خیابان مژده، پلاک ۱۲، زنگ ۴',
      postalCode: '1975812345',
    },
    items: [
      {
        nameFa: 'Blush Bloom مدل Rare Beauty رژ لب',
        nameEn: 'Blush Bloom Rare Beauty',
        image: '/demo-assets/product-2.png',
        price: 1480000,
        quantity: 1,
      },
      {
        nameFa: 'سرم ویتامین سی پرایم مدل C-Prime',
        nameEn: 'Prime Vitamin C Serum 30ml',
        image: '/demo-assets/product-8.png',
        price: 2100000,
        quantity: 1,
      },
    ],
    totalPrice: 3580000,
    discountAmount: 0,
    shippingFee: 0,
    finalAmount: 3580000,
    paymentStatus: 'paid',
    status: 'shipped',
    postTrackingNumber: '312450912389100124',
    timeline: [
      {
        status: 'pending',
        title: 'ثبت و پرداخت سفارش',
        description: 'سفارش با موفقیت ثبت و فاکتور تسویه شد.',
        date: new Date(Date.now() - 48 * 3600 * 1000),
      },
      {
        status: 'processing',
        title: 'تأیید انبار و بسته‌بندی',
        description: 'اقلام سفارش کنترل کیفیت شده و در جعبه ایمن بسته‌بندی گردید.',
        date: new Date(Date.now() - 24 * 3600 * 1000),
      },
      {
        status: 'shipped',
        title: 'تحویل به شرکت پست جمهوری اسلامی',
        description: 'بسته به مامور پست تحویل داده شد. کد مرسوله پستی فعال است.',
        date: new Date(Date.now() - 6 * 3600 * 1000),
      },
    ],
  },
];

async function seedDatabase() {
  try {
    console.log('Connecting to MongoDB at:', MONGODB_URI);
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB successfully!');

    // Clear existing
    await Promise.all([
      Product.deleteMany({}),
      Category.deleteMany({}),
      Brand.deleteMany({}),
      Order.deleteMany({}),
    ]);
    console.log('Cleared existing collections.');

    // Insert categories
    const categories = await Category.insertMany(sampleCategories);
    console.log(`Seeded ${categories.length} categories with demo assets.`);

    // Insert brands
    const brands = await Brand.insertMany(sampleBrands);
    console.log(`Seeded ${brands.length} brands with demo logos.`);

    // Insert products
    const products = await Product.insertMany(sampleProducts);
    console.log(`Seeded ${products.length} products with demo assets.`);

    // Insert orders
    const orders = await Order.insertMany(sampleOrders);
    console.log(`Seeded ${orders.length} sample order with tracking code BTY-849102.`);

    console.log('--- DATABASE SEEDING WITH REAL ASSETS COMPLETED! ---');
    process.exit(0);
  } catch (err) {
    console.error('Error seeding database:', err);
    process.exit(1);
  }
}

seedDatabase();
