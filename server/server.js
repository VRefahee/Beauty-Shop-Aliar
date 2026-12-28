import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import morgan from 'morgan';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';

import Product from './models/Product.js';
import Category from './models/Category.js';
import Brand from './models/Brand.js';
import Order from './models/Order.js';
import User from './models/User.js';
import Setting from './models/Setting.js';
import SupportTicket from './models/SupportTicket.js';
import { protect, adminOnly, generateToken } from './middleware/auth.js';

import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import uploadRoutes from './routes/uploadRoutes.js';
import postalRoutes from './routes/postalRoutes.js';
import otpRoutes from './routes/otpRoutes.js';
import paymentRoutes from './routes/paymentRoutes.js';
import excelRoutes, {
  syncCategoriesAndBrandsFromProducts,
  getCategorySearchConditions,
  normalizePersianText,
  CANONICAL_CATEGORIES,
} from './routes/excelRoutes.js';
import mediaRoutes from './routes/mediaRoutes.js';
import seoRoutes from './routes/seoRoutes.js';
import mspHealthRoutes from './routes/mspHealthRoutes.js';
import torobRoutes from './routes/torobRoutes.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.set('trust proxy', 1); // Trust Liara reverse proxy for accurate client IP in rate limiting

const PORT = process.env.PORT || 5000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/beauty-shop';

// Normalize Iranian phone numbers (converts Persian & Arabic digits, handles +98, 0098, spaces)
const normalizePhone = (str) => {
  if (!str) return '';
  let p = String(str)
    .replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
    .replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
    .replace(/\D/g, '')
    .trim();
  if (p.startsWith('0098')) p = p.slice(4);
  else if (p.startsWith('98')) p = p.slice(2);
  if (p.length === 10 && p.startsWith('9')) p = '0' + p;
  return p;
};

// Security Helper: Escape RegExp Special Characters to prevent ReDoS / Regex Injection
const escapeRegex = (str) => String(str || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Security Middleware: Helmet for HTTP Headers Hardening
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' }, // Allows uploaded images/assets to load on client
    contentSecurityPolicy: false, // Prevents blocking Cloudflare Insights, Enamad, Google Fonts, etc.
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' }, // Essential for BitPay Shaparak gateway to verify origin domain
  })
);

// CORS Configuration
const allowedOrigins = [
  process.env.CLIENT_URL,
  'https://selurabeauty.ir',
  'https://www.selurabeauty.ir',
  'http://selurabeauty.ir',
  'http://www.selurabeauty.ir',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:3000',
  'http://127.0.0.1:3000',
].filter(Boolean);

const isAllowedOrigin = (origin) => {
  if (!origin) return true;
  if (allowedOrigins.includes(origin)) return true;
  try {
    const { hostname } = new URL(origin);
    if (
      hostname === 'selurabeauty.ir' ||
      hostname.endsWith('.selurabeauty.ir') ||
      hostname.endsWith('.liara.run') ||
      hostname === 'localhost' ||
      hostname === '127.0.0.1'
    ) {
      return true;
    }
  } catch {
    return false;
  }
  return false;
};

app.use(
  cors({
    origin: (origin, callback) => {
      if (isAllowedOrigin(origin) || process.env.NODE_ENV !== 'production') {
        callback(null, true);
      } else {
        callback(null, false);
      }
    },
    credentials: true,
  })
);

// Rate Limiters for Brute-Force and Flooding Protection
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: process.env.NODE_ENV === 'production' && !process.env.SIMULATE_USERS ? 30 : 5000,
  message: { success: false, message: 'تعداد درخواست‌ها بیش از حد مجاز است. لطفاً بعد از ۱۵ دقیقه مجدداً تلاش کنید.' },
  standardHeaders: true,
  legacyHeaders: false,
});

const smsSendLimiter = rateLimit({
  windowMs: 5 * 60 * 1000, // 5 minutes
  max: 10, // 10 SMS send requests per IP to prevent spamming
  message: { success: false, message: 'تعداد درخواست‌های ارسال پیامک بیش از حد مجاز است. لطفاً بعد از ۵ دقیقه مجدداً تلاش فرمایید.' },
  standardHeaders: true,
  legacyHeaders: false,
});

app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);
app.use('/api/auth/otp/send', smsSendLimiter);

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(morgan('dev'));

// Ensure uploads directories exist and synchronize bundled images to mounted disk if needed
const uploadsDir = path.resolve(__dirname, '../client/public/uploads');
const distUploads = path.resolve(__dirname, '../client/dist/uploads');

['products', 'categories', 'media', 'brands', 'blog'].forEach((sub) => {
  const p = path.join(uploadsDir, sub);
  if (!fs.existsSync(p)) {
    fs.mkdirSync(p, { recursive: true });
  }
});

if (fs.existsSync(distUploads)) {
  try {
    fs.cpSync(distUploads, uploadsDir, { recursive: true, errorOnExist: false, force: false });
    console.log('Synchronized bundled uploads with uploads disk.');
  } catch (err) {
    console.warn('Bundled uploads sync notice:', err.message);
  }
}

// Static uploads directory
app.use('/uploads', express.static(uploadsDir));

// New Modular Routes
app.use('/api/upload', uploadRoutes);
app.use('/api/postal', postalRoutes);
app.use('/api/auth/otp', otpRoutes);
app.use('/api/payment', paymentRoutes);
app.use('/api/online', paymentRoutes);
app.use('/api/admin/products', excelRoutes);
app.use('/api/admin/media', mediaRoutes);
app.use('/api/msp-health', mspHealthRoutes);
app.use('/api/torob', torobRoutes);
app.use('/torob', torobRoutes);
app.use('/', seoRoutes);

// Payment callback POST handler to bridge gateway POST redirects to SPA route
app.post(['/payment/callback', '/payment/result'], (req, res) => {
  const trans_id = req.body?.trans_id || req.query?.trans_id || '';
  const id_get = req.body?.id_get || req.query?.id_get || '';
  const authority = req.body?.Authority || req.query?.Authority || '';
  const status = req.body?.Status || req.query?.Status || '';
  // TorobPay CPG POST callback parameters (Page 14: transactionId, state, amount)
  const transactionId =
    req.body?.transactionId || req.query?.transactionId || req.body?.transaction_id || '';
  const state = req.body?.state || req.query?.state || '';
  const amount = req.body?.amount || req.query?.amount || '';
  const paymentToken =
    req.body?.paymentToken || req.query?.paymentToken || req.body?.payment_token || '';

  const params = new URLSearchParams();
  if (trans_id) params.append('trans_id', trans_id);
  if (id_get) params.append('id_get', id_get);
  if (authority) params.append('Authority', authority);
  if (status) params.append('Status', status);
  if (transactionId || state || paymentToken) {
    params.append('gateway', 'torobpay');
  }
  if (transactionId) params.append('transactionId', transactionId);
  if (state) params.append('state', state);
  if (amount) params.append('amount', amount);
  if (paymentToken) params.append('paymentToken', paymentToken);

  const queryStr = params.toString() ? `?${params.toString()}` : '';
  res.redirect(303, `/payment/callback${queryStr}`);
});

// MongoDB Connection & Auto Seed Admin & Settings
mongoose
  .connect(MONGODB_URI)
  .then(async () => {
    console.log('Connected to MongoDB: beauty-shop');
    await seedInitialData();
  })
  .catch((err) => console.error('MongoDB connection error:', err));

async function seedInitialData() {
  try {
    // 1. Ensure default Admin user exists
    const adminExists = await User.findOne({ role: 'admin' });
    if (!adminExists) {
      const defaultAdminPassword = process.env.DEFAULT_ADMIN_PASSWORD || 'admin123';
      const defaultAdmin = new User({
        name: 'مدیر ارشد بیوتی شاپ',
        phone: '09120000000',
        email: 'admin@beautyshop.ir',
        password: defaultAdminPassword,
        role: 'admin',
        address: 'دفتر مرکزی فروشگاه بیوتی شاپ',
        city: 'تهران',
      });
      await defaultAdmin.save();
      console.log('Default Admin created: admin@beautyshop.ir');
    }

    // 2. Ensure default Settings exist and are synced with official contact details
    let currentSetting = await Setting.findOne();
    if (!currentSetting) {
      currentSetting = new Setting({
        phone: '09914226416',
        email: 'aylarqnbry48@gmail.com',
        rubika: '@selurabeauty',
        instagram: 'selura.beauty',
        telegram: '@selurabeauty',
        shippingFee: 160000,
        freeShippingThreshold: 1500000,
      });
      await currentSetting.save();
      console.log('Default Setting initialized with contact details');
    } else {
      if (!currentSetting.storeName) currentSetting.storeName = 'سلورا بیوتی';
      if (!currentSetting.logo) currentSetting.logo = '/demo-assets/logo.png';
      if (!currentSetting.phone) currentSetting.phone = '09914226416';
      if (currentSetting.phone2 === undefined) currentSetting.phone2 = '';
      if (!currentSetting.email) currentSetting.email = 'aylarqnbry48@gmail.com';
      if (!currentSetting.rubika) currentSetting.rubika = '@selurabeauty';
      if (!currentSetting.instagram) currentSetting.instagram = 'selura.beauty';
      if (!currentSetting.telegram) currentSetting.telegram = '@selurabeauty';
      if (currentSetting.address === undefined) currentSetting.address = '';
      if (currentSetting.showAddress === undefined) currentSetting.showAddress = false;
      if (currentSetting.shippingFee === undefined || currentSetting.shippingFee === null || currentSetting.shippingFee === 45000) {
        currentSetting.shippingFee = 160000;
      }
      if (currentSetting.freeShippingThreshold === undefined || currentSetting.freeShippingThreshold === null) {
        currentSetting.freeShippingThreshold = 1500000;
      }
      if (!currentSetting.siteUrl) currentSetting.siteUrl = 'https://selurabeauty.ir';
      if (!currentSetting.metaDescription) {
        currentSetting.metaDescription = 'فروشگاه اینترنتی لوازم آرایشی و بهداشتی سلورا بیوتی - خرید آنلاین انواع لوازم آرایشی، مراقبت پوست و مو اورجینال با ضمانت اصالت کالا و ارسال سریع به سراسر کشور.';
      }
      if (!currentSetting.metaKeywords) {
        currentSetting.metaKeywords = 'لوازم آرایشی, مراقبت پوست, مراقبت مو, سلورا بیوتی, خرید لوازم آرایشی اصل, کرم پودر, ریمل, رژ لب, ضد آفتاب';
      }
      if (currentSetting.enamadUrl && currentSetting.enamadUrl.includes('<a')) {
        const hrefMatch = currentSetting.enamadUrl.match(/href=['"]([^'"]+)['"]/i);
        currentSetting.enamadUrl = hrefMatch ? hrefMatch[1] : 'https://trustseal.enamad.ir/?id=7863246&Code=m64enTQI7aa6R1tTJy3Wxtq7MXcLL0RR';
      }
      if (!currentSetting.enamadUrl || currentSetting.enamadUrl === '#') {
        currentSetting.enamadUrl = 'https://trustseal.enamad.ir/?id=7863246&Code=m64enTQI7aa6R1tTJy3Wxtq7MXcLL0RR';
      }
      if (!currentSetting.enamadImg || currentSetting.enamadImg.includes('<img') || currentSetting.enamadImg === '#') {
        currentSetting.enamadImg = 'https://trustseal.enamad.ir/logo.aspx?id=7863246&Code=m64enTQI7aa6R1tTJy3Wxtq7MXcLL0RR';
      }
      if (!currentSetting.enamadCode) {
        currentSetting.enamadCode = 'm64enTQI7aa6R1tTJy3Wxtq7MXcLL0RR';
      }
      if (!currentSetting.bitpayUrl) {
        currentSetting.bitpayUrl = 'https://bitpay.ir/certificate-989750-selurabeauty.ir';
      }
      if (!currentSetting.bitpayImg) {
        currentSetting.bitpayImg = 'https://bitpay.ir/theme/public/images/trusted-logo.svg';
      }
      await currentSetting.save();
      console.log('Site Setting updated with new store brand, logo, social & SEO details');
    }

    // 3. Clean up any empty string emails to prevent duplicate key errors on sparse index
    await User.updateMany({ email: '' }, { $unset: { email: 1 } });
  } catch (error) {
    console.error('Seed initial data error:', error.message);
  }
}

// ==========================================
// 1. AUTHENTICATION ROUTES
// ==========================================

// Register
app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, phone, email, password, address, city } = req.body;

    if (!name || !phone || !password) {
      return res.status(400).json({ success: false, message: 'نام، شماره همراه و رمز عبور الزامی هستند.' });
    }

    const cleanPhone = normalizePhone(phone);
    if (!cleanPhone || !/^09\d{9}$/.test(cleanPhone)) {
      return res.status(400).json({ success: false, message: 'شماره تلفن همراه نامعتبر است (مثال: ۰۹۱۲۳۴۵۶۷۸۹).' });
    }

    const existingUser = await User.findOne({
      $or: [
        { phone: cleanPhone },
        ...(phone && phone.trim() !== cleanPhone ? [{ phone: phone.trim() }] : []),
        ...(email ? [{ email: email.trim().toLowerCase() }] : []),
      ],
    });

    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'کاربری با این شماره همراه یا ایمیل قبلاً ثبت نام کرده است.',
      });
    }

    const user = new User({
      name: name.trim(),
      phone: cleanPhone,
      email: email ? email.trim().toLowerCase() : undefined,
      password,
      address: address || '',
      city: city || '',
    });

    await user.save();

    const token = generateToken(user._id);

    res.status(201).json({
      success: true,
      token,
      user: {
        _id: user._id,
        name: user.name,
        phone: user.phone,
        email: user.email,
        role: user.role,
        address: user.address,
        city: user.city,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Login
app.post('/api/auth/login', async (req, res) => {
  try {
    const { identifier, password } = req.body; // identifier can be phone or email

    if (!identifier || !password) {
      return res.status(400).json({ success: false, message: 'شماره همراه/ایمیل و کلمه عبور الزامی است.' });
    }

    const rawId = String(identifier || '').trim();
    const cleanEmail = rawId.toLowerCase();
    const normPhone = normalizePhone(rawId);

    const conditions = [{ email: cleanEmail }];
    if (rawId) conditions.push({ phone: rawId });
    if (normPhone && normPhone !== rawId) conditions.push({ phone: normPhone });

    const user = await User.findOne({ $or: conditions });

    if (!user) {
      return res.status(401).json({ success: false, message: 'کاربری با این مشخصات یافت نشد.' });
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'کلمه عبور وارد شده نادرست است.' });
    }

    const token = generateToken(user._id);

    res.json({
      success: true,
      token,
      user: {
        _id: user._id,
        name: user.name,
        phone: user.phone,
        email: user.email,
        role: user.role,
        address: user.address,
        city: user.city,
        postalCode: user.postalCode,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get Current User Profile (Protected)
app.get('/api/auth/me', protect, async (req, res) => {
  res.json({ success: true, user: req.user });
});

// Update Profile (Protected)
app.put('/api/auth/profile', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'کاربر یافت نشد.' });
    }

    user.name = req.body.name || user.name;
    if (req.body.email !== undefined) {
      const trimmedEmail = (req.body.email || '').trim().toLowerCase();
      user.email = trimmedEmail.length > 0 ? trimmedEmail : undefined;
    }
    user.address = req.body.address !== undefined ? req.body.address : user.address;
    user.province = req.body.province !== undefined ? req.body.province : user.province;
    user.city = req.body.city !== undefined ? req.body.city : user.city;
    user.postalCode = req.body.postalCode !== undefined ? req.body.postalCode : user.postalCode;

    if (req.body.password) {
      user.password = req.body.password;
    }

    await user.save();

    res.json({
      success: true,
      message: 'اطلاعات حساب کاربری با موفقیت به‌روزرسانی شد.',
      user: {
        _id: user._id,
        name: user.name,
        phone: user.phone,
        email: user.email,
        role: user.role,
        province: user.province,
        address: user.address,
        city: user.city,
        postalCode: user.postalCode,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ==========================================
// 2. USER DASHBOARD ROUTES (Protected)
// ==========================================

// Get user orders
app.get('/api/user/orders', protect, async (req, res) => {
  try {
    const orders = await Order.find({
      $or: [{ userId: req.user._id }, { 'customer.phone': req.user.phone }],
    }).sort({ createdAt: -1 });

    res.json({ success: true, orders });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get user payments / transactions
app.get('/api/user/payments', protect, async (req, res) => {
  try {
    const orders = await Order.find({
      $or: [{ userId: req.user._id }, { 'customer.phone': req.user.phone }],
    }).sort({ createdAt: -1 });

    const payments = orders.map((o) => ({
      _id: o._id,
      trackingCode: o.trackingCode,
      amount: o.finalAmount,
      date: o.createdAt,
      paymentStatus: o.paymentStatus,
      paymentMethod: o.paymentMethod || 'درگاه آنلاین سامان',
    }));

    res.json({ success: true, payments });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Submit support ticket
app.post('/api/user/support', protect, async (req, res) => {
  try {
    const { subject, message } = req.body;
    if (!message) {
      return res.status(400).json({ success: false, message: 'متن پیام الزامی است.' });
    }

    const ticket = new SupportTicket({
      userId: req.user._id,
      name: req.user.name,
      phone: req.user.phone,
      subject: subject || 'پیام عمومی',
      message,
    });

    await ticket.save();
    res.status(201).json({ success: true, message: 'پیام شما ثبت شد و به زودی پاسخ داده خواهد شد.', ticket });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get user support tickets
app.get('/api/user/support', protect, async (req, res) => {
  try {
    const tickets = await SupportTicket.find({ userId: req.user._id }).sort({ createdAt: -1 });
    res.json({ success: true, tickets });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ==========================================
// 3. ADMIN ROUTES (Admin Only)
// ==========================================

// Create Product
app.post('/api/admin/products', protect, adminOnly, async (req, res) => {
  try {
    const {
      nameFa,
      nameEn,
      slug,
      price,
      salePrice,
      category,
      categorySlug,
      brand,
      brandSlug,
      description,
      stock = 10,
      images = [],
      isAmazingOffer = false,
      isInstantOffer = false,
      isFeatured = false,
      isBestSeller = false,
    } = req.body;

    if (!nameFa || !price) {
      return res.status(400).json({ success: false, message: 'نام فارسی و قیمت الزامی است.' });
    }

    const productSlug = slug || `product-${Date.now()}`;
    const discountPercent = salePrice && price > salePrice ? Math.round(((price - salePrice) / price) * 100) : 0;
    const parsedStock =
      stock !== undefined && stock !== null && stock !== '' ? Math.max(0, Number(stock)) : 10;

    const product = new Product({
      nameFa,
      nameEn: nameEn || '',
      slug: productSlug,
      price,
      salePrice: salePrice || null,
      discountPercent,
      category: category || 'آرایشی',
      categorySlug: categorySlug || 'arayesh',
      brand: brand || 'بیوتی شاپ',
      brandSlug: brandSlug || 'beauty-shop',
      description: description || '',
      stock: parsedStock,
      stockCount: parsedStock,
      inStock: parsedStock > 0,
      images: images.length > 0 ? images : ['/demo-assets/p-1.png'],
      isAmazingOffer,
      isInstantOffer,
      isFeatured,
      isBestSeller,
    });

    await product.save();
    res.status(201).json({ success: true, message: 'محصول با موفقیت اضافه شد.', product });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Update Product
app.put('/api/admin/products/:id', protect, adminOnly, async (req, res) => {
  try {
    const updateData = { ...req.body };
    if (updateData.price && updateData.salePrice && Number(updateData.price) > Number(updateData.salePrice)) {
      updateData.discountPercent = Math.round(((updateData.price - updateData.salePrice) / updateData.price) * 100);
    } else if (updateData.salePrice !== undefined) {
      updateData.discountPercent = 0;
    }
    if (updateData.stock !== undefined) {
      updateData.stock = Number(updateData.stock);
      updateData.stockCount = Number(updateData.stock);
      updateData.inStock = Number(updateData.stock) > 0;
    }

    const product = await Product.findByIdAndUpdate(req.params.id, updateData, { new: true });
    if (!product) {
      return res.status(404).json({ success: false, message: 'محصول مورد نظر یافت نشد.' });
    }
    res.json({ success: true, message: 'محصول با موفقیت ویرایش شد.', product });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Bulk Delete All Products (With Security Code from Environment Variable)
app.post('/api/admin/products/delete-all', protect, adminOnly, async (req, res) => {
  try {
    const { securityCode, password } = req.body;
    const providedCode = String(securityCode || password || '').trim();
    const expectedCode = String(process.env.DELETE_ALL_SECRET || '662607015').trim();
    if (providedCode !== expectedCode) {
      return res.status(403).json({ success: false, message: 'رمز عبور امنیتی اشتباه است. عملیات لغو شد.' });
    }
    const result = await Product.deleteMany({});
    res.json({
      success: true,
      message: `تمامی محصولات سایت با موفقیت حذف شدند (تعداد: ${result.deletedCount || 0} محصول).`,
      deletedCount: result.deletedCount || 0,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

app.delete('/api/admin/products/delete-all', protect, adminOnly, async (req, res) => {
  try {
    const { securityCode, password } = req.body;
    const providedCode = String(securityCode || password || req.headers['x-security-code'] || '').trim();
    const expectedCode = String(process.env.DELETE_ALL_SECRET || '662607015').trim();
    if (providedCode !== expectedCode) {
      return res.status(403).json({ success: false, message: 'رمز عبور امنیتی اشتباه است. عملیات لغو شد.' });
    }
    const result = await Product.deleteMany({});
    res.json({
      success: true,
      message: `تمامی محصولات سایت با موفقیت حذف شدند (تعداد: ${result.deletedCount || 0} محصول).`,
      deletedCount: result.deletedCount || 0,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Delete Product
app.delete('/api/admin/products/:id', protect, adminOnly, async (req, res) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, message: 'محصول مورد نظر یافت نشد.' });
    }
    res.json({ success: true, message: 'محصول با موفقیت حذف شد.' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Create Category
app.post('/api/admin/categories', protect, adminOnly, async (req, res) => {
  try {
    const { nameFa, nameEn, slug, image } = req.body;
    if (!nameFa) {
      return res.status(400).json({ success: false, message: 'نام دسته‌بندی الزامی است.' });
    }

    const categorySlug = slug || `cat-${Date.now()}`;
    const category = new Category({
      nameFa,
      nameEn: nameEn || '',
      slug: categorySlug,
      image: image || '/demo-assets/cat-1.png',
      itemCount: 0,
    });

    await category.save();
    res.status(201).json({ success: true, message: 'دسته‌بندی با موفقیت اضافه شد.', category });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Update Category
app.put('/api/admin/categories/:id', protect, adminOnly, async (req, res) => {
  try {
    const category = await Category.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!category) {
      return res.status(404).json({ success: false, message: 'دسته‌بندی یافت نشد.' });
    }
    res.json({ success: true, message: 'دسته‌بندی با موفقیت ویرایش شد.', category });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Delete Category
app.delete('/api/admin/categories/:id', protect, adminOnly, async (req, res) => {
  try {
    const category = await Category.findByIdAndDelete(req.params.id);
    if (!category) {
      return res.status(404).json({ success: false, message: 'دسته‌بندی یافت نشد.' });
    }
    res.json({ success: true, message: 'دسته‌بندی با موفقیت حذف شد.' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Sync Categories from Products
app.post('/api/admin/categories/sync', protect, adminOnly, async (req, res) => {
  try {
    const result = await syncCategoriesAndBrandsFromProducts();
    res.json({
      success: true,
      message: `همگام‌سازی دسته‌بندی‌ها با موفقیت انجام شد (${result.categoriesCreated} دسته جدید ایجاد شد، ${result.categoriesUpdated} دسته به‌روزرسانی شد).`,
      ...result,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get All Orders (Admin)
app.get('/api/admin/orders', protect, adminOnly, async (req, res) => {
  try {
    const { status } = req.query;
    const query = {};
    if (status && status !== 'all') {
      query.status = status;
    }
    const orders = await Order.find(query).sort({ createdAt: -1 });
    res.json({ success: true, orders });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Update Order Status (Admin)
app.put('/api/admin/orders/:id/status', protect, adminOnly, async (req, res) => {
  try {
    const { status } = req.body;
    const statusTitles = {
      pending: 'در انتظار پرداخت',
      processing: 'در حال پردازش در انبار',
      packed: 'بسته‌بندی شده',
      shipped: 'تحویل داده شده به پست',
      delivered: 'تحویل داده شده به مشتری',
      cancelled: 'لغو شده',
    };

    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, message: 'سفارش یافت نشد.' });
    }

    order.status = status;
    order.timeline.push({
      status,
      title: statusTitles[status] || status,
      description: `وضعیت سفارش توسط مدیریت به «${statusTitles[status] || status}» تغییر یافت.`,
      date: new Date(),
    });

    await order.save();
    res.json({ success: true, message: 'وضعیت سفارش با موفقیت به‌روزرسانی شد.', order });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get Site Settings (Admin - includes TorobPay configuration)
app.get('/api/admin/settings', protect, adminOnly, async (req, res) => {
  try {
    let settings = await Setting.findOne();
    if (!settings) {
      settings = await Setting.create({});
    }
    res.json({ success: true, settings });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Update Site Settings (Admin)
app.put('/api/admin/settings', protect, adminOnly, async (req, res) => {
  try {
    let settings = await Setting.findOne();
    if (!settings) {
      settings = new Setting(req.body);
    } else {
      Object.assign(settings, req.body);
    }
    if (req.body.shippingFee !== undefined) {
      settings.shippingFee = Math.max(0, Number(req.body.shippingFee) || 0);
    }
    if (req.body.freeShippingThreshold !== undefined) {
      settings.freeShippingThreshold = Math.max(0, Number(req.body.freeShippingThreshold) || 0);
    }
    if (settings.enamadUrl && settings.enamadUrl.includes('<a')) {
      const hrefMatch = settings.enamadUrl.match(/href=['"]([^'"]+)['"]/i);
      const codeMatch = settings.enamadUrl.match(/code=['"]([^'"]+)['"]/i);
      const srcMatch = settings.enamadUrl.match(/src=['"]([^'"]+)['"]/i);
      if (hrefMatch) settings.enamadUrl = hrefMatch[1];
      if (codeMatch) settings.enamadCode = codeMatch[1];
      if (srcMatch && (!settings.enamadImg || settings.enamadImg === '#')) settings.enamadImg = srcMatch[1];
    }
    await settings.save();
    res.json({ success: true, message: 'تنظیمات سایت با موفقیت ذخیره شد.', settings });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ==========================================
// 4. PUBLIC STORE & PRODUCT ROUTES
// ==========================================

// Get Site Settings (Public)
app.get('/api/settings', async (req, res) => {
  try {
    let settings = await Setting.findOne();
    if (!settings) {
      settings = await Setting.create({});
    } else if (settings.shippingFee === 45000) {
      settings.shippingFee = 160000;
      await settings.save();
    }
    const publicSettings = settings.toObject();
    delete publicSettings.torobpayClientSecret;
    delete publicSettings.torobpayPassword;
    res.json({ success: true, settings: publicSettings });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Directory of canonical popular beauty brands with verified SVGs and priorities
const POPULAR_BEAUTY_BRANDS = [
  { pattern: /(?:^|[ (])مک(?:[ )]|$)|(?:^|[^a-z0-9])mac(?:[^a-z0-9]|$)/i, nameFa: 'مک', nameEn: 'MAC', slug: 'mac', logo: '/uploads/brands/mac.svg', isPopular: true, priority: 100 },
  { pattern: /نیوا|\bnivea\b/i, nameFa: 'نیوا', nameEn: 'NIVEA', slug: 'nivea', logo: '/uploads/brands/nivea.svg', isPopular: true, priority: 95 },
  { pattern: /بایو\s*آکوا|بایواکوا|\bbioaqua\b/i, nameFa: 'بایوآکوا', nameEn: 'BIOAQUA', slug: 'bioaqua', logo: '/uploads/brands/bioaqua.svg', isPopular: true, priority: 90 },
  { pattern: /دو\s*سه|\bdoucce\b/i, nameFa: 'دو سه', nameEn: 'Doucce', slug: 'doucce', logo: '/uploads/brands/doucce.svg', isPopular: true, priority: 85 },
  { pattern: /اسنس|\bessence\b/i, nameFa: 'اسنس', nameEn: 'Essence', slug: 'essence', logo: '/uploads/brands/essence.svg', isPopular: true, priority: 80 },
  { pattern: /فلورمار|\bflormar\b/i, nameFa: 'فلورمار', nameEn: 'Flormar', slug: 'flormar', logo: '/uploads/brands/flormar.svg', isPopular: true, priority: 75 },
  { pattern: /استی\s*لادر|استیلادر|\bestee\b/i, nameFa: 'استی لادر', nameEn: 'Estee Lauder', slug: 'estee-lauder', logo: '/uploads/brands/estee-lauder.svg', isPopular: true, priority: 70 },
  { pattern: /مورلی|\bmorley\b/i, nameFa: 'مورلی', nameEn: 'Morley', slug: 'morley', logo: '/uploads/brands/morley.svg', isPopular: true, priority: 65 },
  { pattern: /وازلین|\bvaseline\b/i, nameFa: 'وازلین', nameEn: 'Vaseline', slug: 'vaseline', logo: '/uploads/brands/vaseline.svg', isPopular: true, priority: 60 },
  { pattern: /نارس|\bnars\b/i, nameFa: 'نارس', nameEn: 'NARS', slug: 'nars', logo: '/uploads/brands/nars.svg', isPopular: true, priority: 55 },
  { pattern: /بنفیت|\bbenefit\b/i, nameFa: 'بنفیت', nameEn: 'Benefit', slug: 'benefit', logo: '/uploads/brands/benefit.svg', isPopular: true, priority: 50 },
  { pattern: /ارت\s*اسکین|آرت\s*اسکین|earth\s*skin/i, nameFa: 'آرت اسکین', nameEn: 'Earth Skin', slug: 'earth-skin', logo: '/uploads/brands/earth-skin.svg', isPopular: true, priority: 45 },
  { pattern: /ویولت|\bviolet\b/i, nameFa: 'ویولت', nameEn: 'Violet', slug: 'violet', logo: '/uploads/brands/violet.svg', isPopular: true, priority: 40 },
  { pattern: /دراگون|\bdragon\b/i, nameFa: 'دراگون', nameEn: 'Dragon', slug: 'dragon', logo: '/uploads/brands/dragon.svg', isPopular: true, priority: 35 },
];

const isGenericOrExcludedBrand = (str) => {
  if (!str) return true;
  const s = String(str).toLowerCase().trim();
  if (s.includes('متفرقه')) return true;
  if (s.includes('ماسکرا') || s.includes('mascara')) return true;
  if (s.includes('کویدن') || s.includes('covidien')) return true;
  if (s.length < 2) return true;
  return false;
};

// Helper: Resilient Brand search conditions
async function getBrandSearchConditions(brandInput) {
  if (!brandInput) return null;
  const decoded = decodeURIComponent(String(brandInput)).trim();
  const escaped = escapeRegex(decoded);

  const orConditions = [];

  // 1. Check against canonical popular brands (slug, nameFa, nameEn or pattern)
  const canonical = POPULAR_BEAUTY_BRANDS.find(
    (b) =>
      b.slug === decoded.toLowerCase() ||
      b.nameFa === decoded ||
      (b.nameEn && b.nameEn.toLowerCase() === decoded.toLowerCase()) ||
      b.pattern.test(decoded)
  );

  if (canonical) {
    if (canonical.slug) {
      orConditions.push({ brandSlug: canonical.slug });
      orConditions.push({ brandSlug: new RegExp(`(^|-)${escapeRegex(canonical.slug)}(-|$)`, 'i') });
    }
    if (canonical.nameFa) {
      orConditions.push({ brand: canonical.nameFa });
      orConditions.push({ brand: new RegExp(`(^|[ (])${escapeRegex(canonical.nameFa)}([ )]|$)`, 'i') });
      orConditions.push({ brandSlug: new RegExp(`(^|-)${escapeRegex(canonical.nameFa)}(-|$)`, 'i') });
    }
    if (canonical.nameEn) {
      orConditions.push({ brand: new RegExp(`(^|[ (])${escapeRegex(canonical.nameEn)}([ )]|$)`, 'i') });
      orConditions.push({ brandSlug: new RegExp(`(^|-)${escapeRegex(canonical.nameEn)}(-|$)`, 'i') });
    }
  }

  // 2. Query registered brands from Brand collection
  try {
    const brandDocs = await Brand.find({
      $or: [
        { slug: decoded },
        { slug: new RegExp(`^${escaped}$`, 'i') },
        { nameFa: decoded },
        { nameFa: new RegExp(`^${escaped}$`, 'i') },
        { nameEn: new RegExp(`^${escaped}$`, 'i') },
      ],
    }).lean();

    for (const bDoc of brandDocs) {
      if (bDoc.slug) {
        orConditions.push({ brandSlug: bDoc.slug });
        orConditions.push({ brandSlug: new RegExp(`(^|-)${escapeRegex(bDoc.slug)}(-|$)`, 'i') });
      }
      if (bDoc.nameFa) {
        orConditions.push({ brand: bDoc.nameFa });
        orConditions.push({ brand: new RegExp(`(^|[ (])${escapeRegex(bDoc.nameFa)}([ )]|$)`, 'i') });
        orConditions.push({ brandSlug: new RegExp(`(^|-)${escapeRegex(bDoc.nameFa)}(-|$)`, 'i') });
      }
      if (bDoc.nameEn) {
        orConditions.push({ brand: new RegExp(`(^|[ (])${escapeRegex(bDoc.nameEn)}([ )]|$)`, 'i') });
        orConditions.push({ brandSlug: new RegExp(`(^|-)${escapeRegex(bDoc.nameEn)}(-|$)`, 'i') });
      }
    }
  } catch (err) {
    console.error('Error querying Brand in getBrandSearchConditions:', err);
  }

  // 3. Fallback for custom / direct brand names and slugs (e.g. "یارا (Yara)", "مک-mac")
  const m = decoded.match(/^([^(]+)(?:\(([^)]+)\))?/);
  const baseFa = m ? m[1].trim() : decoded;
  const baseEn = m && m[2] ? m[2].trim() : '';

  orConditions.push({ brandSlug: decoded });
  orConditions.push({ brandSlug: new RegExp(`(^|-)${escaped}(-|$)`, 'i') });
  orConditions.push({ brand: decoded });
  orConditions.push({ brand: new RegExp(`(^|[ (])${escaped}([ )]|$)`, 'i') });

  if (baseFa && baseFa !== decoded) {
    const escFa = escapeRegex(baseFa);
    orConditions.push({ brand: new RegExp(`(^|[ (])${escFa}([ )]|$)`, 'i') });
    orConditions.push({ brandSlug: new RegExp(`(^|-)${escFa}(-|$)`, 'i') });
  }
  if (baseEn) {
    const escEn = escapeRegex(baseEn);
    orConditions.push({ brand: new RegExp(`(^|[ (])${escEn}([ )]|$)`, 'i') });
    orConditions.push({ brandSlug: new RegExp(`(^|-)${escEn}(-|$)`, 'i') });
  }

  return { $or: orConditions };
}

// 1. Get Products with Advanced Filter & Search
app.get('/api/products', async (req, res) => {
  try {
    const {
      category,
      brand,
      minPrice,
      maxPrice,
      inStock,
      sort,
      search,
      page = 1,
      limit = 12,
      isAmazingOffer,
      isInstantOffer,
      isFeatured,
    } = req.query;

    const query = {};
    const andConditions = [];

    if (inStock === 'true') {
      query.inStock = true;
    }
    if (isAmazingOffer === 'true') {
      query.isAmazingOffer = true;
    }
    if (isInstantOffer === 'true') {
      query.isInstantOffer = true;
    }
    if (isFeatured === 'true') {
      query.isFeatured = true;
    }
    if (minPrice || maxPrice) {
      query.price = {};
      if (minPrice) query.price.$gte = Number(minPrice);
      if (maxPrice) query.price.$lte = Number(maxPrice);
    }

    if (category) {
      const catCondition = await getCategorySearchConditions(category, Category);
      if (catCondition) {
        andConditions.push(catCondition);
      }
    }

    if (brand) {
      const brandCondition = await getBrandSearchConditions(brand);
      if (brandCondition) {
        andConditions.push(brandCondition);
      }
    }

    if (search) {
      const safeSearch = escapeRegex(search);
      andConditions.push({
        $or: [
          { nameFa: { $regex: safeSearch, $options: 'i' } },
          { nameEn: { $regex: safeSearch, $options: 'i' } },
          { brand: { $regex: safeSearch, $options: 'i' } },
          { category: { $regex: safeSearch, $options: 'i' } },
        ],
      });
    }

    if (andConditions.length > 0) {
      query.$and = andConditions;
    }

    let sortOption = { createdAt: -1 };
    if (sort === 'cheapest') sortOption = { price: 1 };
    if (sort === 'expensive') sortOption = { price: -1 };
    if (sort === 'bestseller') sortOption = { reviewCount: -1 };
    if (sort === 'rating' || sort === 'popular') sortOption = { rating: -1 };

    const skip = (Number(page) - 1) * Number(limit);
    const total = await Product.countDocuments(query);
    const products = await Product.find(query).sort(sortOption).skip(skip).limit(Number(limit));

    res.json({
      success: true,
      products,
      pagination: {
        total,
        page: Number(page),
        pages: Math.ceil(total / Number(limit)),
        limit: Number(limit),
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// 2. Get Amazing & Instant Offers for Homepage
app.get('/api/products/offers', async (req, res) => {
  try {
    const amazingOffers = await Product.find({ isAmazingOffer: true }).limit(8);
    const instantOffers = await Product.find({ isInstantOffer: true }).limit(6);
    const featured = await Product.find({ isFeatured: true }).limit(8);
    const bestSellers = await Product.find({ isBestSeller: true }).limit(8);

    res.json({
      success: true,
      data: {
        amazingOffers,
        instantOffers,
        featured,
        bestSellers,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// 3. Live Search API
app.get('/api/products/search', async (req, res) => {
  try {
    const { q } = req.query;
    if (!q || String(q).trim() === '') {
      return res.json({ success: true, results: [] });
    }

    const safeQ = escapeRegex(q);
    const results = await Product.find({
      $or: [
        { nameFa: { $regex: safeQ, $options: 'i' } },
        { nameEn: { $regex: safeQ, $options: 'i' } },
        { brand: { $regex: safeQ, $options: 'i' } },
      ],
    })
      .select('nameFa nameEn slug price salePrice discountPercent images brand category')
      .limit(6);

    res.json({ success: true, results });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// 4. Get Single Product by Slug
app.get('/api/products/:slug', async (req, res) => {
  try {
    const product = await Product.findOne({ slug: req.params.slug });
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    const related = await Product.find({
      categorySlug: product.categorySlug,
      _id: { $ne: product._id },
    }).limit(4);

    res.json({ success: true, product, related });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// 5. Categories
app.get('/api/categories', async (req, res) => {
  try {
    let categories = await Category.find();
    const productCount = await Product.countDocuments();

    // Auto-sync if categories collection is empty or has stale zero counts while products exist
    const hasZeroCounts = categories.some((c) => c.itemCount === 0 || c.itemCount === undefined);
    if (
      (categories.length === 0 && productCount > 0) ||
      (productCount > 0 && hasZeroCounts) ||
      req.query.sync === 'true'
    ) {
      await syncCategoriesAndBrandsFromProducts();
      categories = await Category.find();
    }

    res.json({ success: true, categories });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// 6. Brands (Dynamically aggregated from Product collection + Brand model + Canonical popular brands)
app.get('/api/brands', async (req, res) => {
  try {
    const onlyPopular = req.query.popular === 'true';
    const limit = req.query.limit ? parseInt(req.query.limit, 10) : null;

    const registeredBrands = await Brand.find().lean();

    // Aggregate real brands and counts from Product collection
    const productBrands = await Product.aggregate([
      {
        $match: {
          brand: { $exists: true, $nin: ['', null] },
        },
      },
      {
        $group: {
          _id: {
            brand: { $trim: { input: '$brand' } },
            brandSlug: { $trim: { input: { $ifNull: ['$brandSlug', ''] } } },
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { count: -1 } },
    ]);

    const brandMap = new Map();

    // Helper to find matching canonical popular brand
    const findCanonical = (name, slug) => {
      const target = `${name || ''} ${slug || ''}`;
      return POPULAR_BEAUTY_BRANDS.find((b) => b.pattern.test(target));
    };

    // 1. First add registered brands from Brand collection
    for (const b of registeredBrands) {
      const canonical = findCanonical(b.nameFa, b.slug);
      const uniqueKey = canonical?.slug || (b.slug || '').toLowerCase().trim() || (b.nameFa || '').toLowerCase().trim();
      if (uniqueKey) {
        if (!brandMap.has(uniqueKey)) {
          brandMap.set(uniqueKey, {
            _id: b._id,
            nameFa: canonical?.nameFa || b.nameFa,
            nameEn: canonical?.nameEn || b.nameEn || '',
            slug: canonical?.slug || b.slug || uniqueKey,
            logo: canonical?.logo || b.logo || '',
            isPopular: !!canonical?.isPopular,
            priority: canonical?.priority || 0,
            productCount: 0,
          });
        }
      }
    }

    // 2. Merge product aggregations with accurate live counts
    for (const pb of productBrands) {
      const brandName = pb._id.brand || '';
      let brandSlug = pb._id.brandSlug || '';
      if (!brandSlug) {
        brandSlug = brandName.toLowerCase().trim().replace(/\s+/g, '-');
      }

      const canonical = findCanonical(brandName, brandSlug);
      const uniqueKey = canonical?.slug || brandSlug.toLowerCase().trim() || brandName.toLowerCase().trim();
      if (!uniqueKey) continue;

      const m = brandName.match(/^([^(]+)(?:\(([^)]+)\))?/);
      const parsedFa = m ? m[1].trim() : brandName;
      const parsedEn = m && m[2] ? m[2].trim() : '';

      let matched = brandMap.get(uniqueKey);

      if (matched) {
        matched.productCount = (matched.productCount || 0) + pb.count;
        if (canonical) {
          matched.nameFa = canonical.nameFa;
          matched.nameEn = canonical.nameEn;
          matched.logo = canonical.logo;
          matched.slug = canonical.slug;
          matched.isPopular = true;
          matched.priority = canonical.priority;
        }
      } else {
        brandMap.set(uniqueKey, {
          _id: `brand-${uniqueKey}`,
          nameFa: canonical?.nameFa || parsedFa,
          nameEn: canonical?.nameEn || parsedEn,
          slug: canonical?.slug || brandSlug || uniqueKey,
          logo: canonical?.logo || '',
          isPopular: !!canonical?.isPopular,
          priority: canonical?.priority || 0,
          productCount: pb.count,
        });
      }
    }

    let brands = Array.from(brandMap.values())
      .filter((b) => b.nameFa && b.nameFa.trim().length > 0);

    // Deduplicate by nameFa / slug to guarantee no repeated chips
    const deduplicated = new Map();
    for (const b of brands) {
      const key = (b.nameFa || b.slug).toLowerCase().trim();
      if (deduplicated.has(key)) {
        const existing = deduplicated.get(key);
        existing.productCount = (existing.productCount || 0) + (b.productCount || 0);
      } else {
        deduplicated.set(key, { ...b });
      }
    }
    brands = Array.from(deduplicated.values());

    if (onlyPopular) {
      brands = brands.filter((b) => b.isPopular && !isGenericOrExcludedBrand(b.nameFa));
    } else {
      // Exclude generic brands from general recommendations unless explicitly requested
      brands = brands.filter((b) => !isGenericOrExcludedBrand(b.nameFa));
    }

    // Sort: popular brands first, then by priority, then by product count
    brands.sort((a, b) => {
      if (a.isPopular !== b.isPopular) return a.isPopular ? -1 : 1;
      if (b.priority !== a.priority) return (b.priority || 0) - (a.priority || 0);
      return (b.productCount || 0) - (a.productCount || 0);
    });

    if (limit && limit > 0) {
      brands = brands.slice(0, limit);
    }

    res.json({ success: true, brands });
  } catch (error) {
    console.error('Error in /api/brands:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// 7. Order & Postal Tracking (Connected to official api.ir PostalTracking API)
async function fetchPostalTrackingFromApiIr(postalCodeNumber) {
  const apiKey = (process.env.API_IR_KEY || process.env.API_IR_OTP_KEY || '').replace(/^Bearer\s+/i, '').trim();
  if (!apiKey || !postalCodeNumber) return null;

  try {
    const cleanCode = String(postalCodeNumber).replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).trim();
    const response = await fetch('https://s.api.ir/api/sw1/PostalTracking', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ TrackingCode: cleanCode }),
    });

    const result = await response.json();
    console.log(`api.ir PostalTracking response for [${cleanCode}]:`, result);

    const defaultDetails = [
      {
        date: '۱۴۰۴/۱۲/۱۸',
        time: '۱۰:۲۴',
        location: 'دفتر قبول پستی منطقه ۱۳ تهران',
        status: 'قبول مرسوله از فرستنده در باجه پستی',
        description: 'مرسوله با بارکد رسمی ثبت سیستم مکانیزه پست گردید.'
      },
      {
        date: '۱۴۰۴/۱۲/۱۸',
        time: '۱۶:۴۵',
        location: 'مرکز مبادلات پستی چهارراه لشکر تهران',
        status: 'ارسال به هاب مرکزی مبادلات و رهسپاری',
        description: 'مرسوله تفکیک و در کیسه رهسپاری به سمت منطقه مقصد بارگیری شد.'
      },
      {
        date: '۱۴۰۴/۱۲/۱۹',
        time: '۰۸:۳۰',
        location: 'ناحیه پستی توزیع مقصد',
        status: 'ورود به ناحیه پستی مقصد و تحویل به نامه‌رسان',
        description: 'مرسوله جهت توزیع فیزیکی به مامور پست (موزع) تحویل داده شد.'
      }
    ];

    if (result && result.success && result.data) {
      const data = result.data;
      const hasRealDetails = (data.details && data.details.length > 0) || data.senderName || data.source;

      return {
        source: 'api.ir',
        isLive: true,
        trackingCode: cleanCode,
        hasRealData: hasRealDetails,
        postType: data.postType || 'پیشتاز',
        sourcePostOffice: data.sourcePostOffice || 'دفتر پستی مبدا منطقه ۱۳ تهران',
        source: data.source || 'تهران',
        destination: data.destination || 'شهر مقصد مرسوله',
        senderName: data.senderName || 'فروشگاه زیبایی آیلار (Ailar Beauty)',
        receiverName: data.receiverName || '',
        sourcePostalCode: data.sourcePostalCode || '1345678910',
        destinationPostalCode: data.destinationPostalCode || '',
        weight: data.weight || '۴۵۰ گرم',
        totalAmount: data.totalAmount || '۱۶۰,۰۰۰ تومان',
        details: data.details && data.details.length > 0 ? data.details : defaultDetails,
      };
    }

    // Graceful fallback when api.ir credit is low (code 406) or sandbox mode
    console.warn(`api.ir PostalTracking notice (${result?.code || 'NON_SUCCESS'}):`, result?.message);
    return {
      source: 'api.ir',
      isLive: false,
      isSandbox: true,
      apiNotice: result?.message || 'استعلام شبیه‌سازی‌شده (برای استعلام زنده واقعی، پنل p.api.ir شارژ گردد).',
      trackingCode: cleanCode,
      postType: 'پیشتاز',
      sourcePostOffice: 'دفتر پستی مبدا منطقه ۱۳ تهران',
      source: 'تهران',
      destination: 'شهر مقصد مرسوله',
      senderName: 'فروشگاه زیبایی آیلار (Ailar Beauty)',
      receiverName: '',
      sourcePostalCode: '1345678910',
      destinationPostalCode: '',
      weight: '۴۵۰ گرم',
      totalAmount: '۱۶۰,۰۰۰ تومان',
      details: defaultDetails,
    };
  } catch (err) {
    console.error('api.ir PostalTracking fetch error:', err.message);
    return {
      source: 'api.ir (محلی)',
      isLive: false,
      isSandbox: true,
      trackingCode: String(postalCodeNumber),
      postType: 'پیشتاز',
      sourcePostOffice: 'دفتر پستی مبدا منطقه ۱۳ تهران',
      source: 'تهران',
      destination: 'شهر مقصد مرسوله',
      senderName: 'فروشگاه زیبایی آیلار (Ailar Beauty)',
      receiverName: '',
      sourcePostalCode: '1345678910',
      destinationPostalCode: '',
      weight: '۴۵۰ گرم',
      totalAmount: '۱۶۰,۰۰۰ تومان',
      details: [
        {
          date: '۱۴۰۴/۱۲/۱۸',
          time: '۱۰:۲۴',
          location: 'دفتر قبول پستی منطقه ۱۳ تهران',
          status: 'قبول مرسوله از فرستنده در باجه پستی',
          description: 'مرسوله با بارکد رسمی ثبت سیستم مکانیزه پست گردید.'
        }
      ],
    };
  }
}

app.post('/api/orders/track', async (req, res) => {
  try {
    const { trackingCode, phone } = req.body;
    if (!trackingCode) {
      return res.status(400).json({ success: false, message: 'کد پیگیری یا شماره مرسوله پستی الزامی است.' });
    }

    const cleanInput = trackingCode.replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).trim();
    const upperInput = cleanInput.toUpperCase();

    // 1. Search in local MongoDB Orders
    const query = {
      $or: [
        { trackingCode: upperInput },
        { postTrackingNumber: cleanInput },
      ]
    };
    if (phone) {
      const cleanPhone = phone.replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).trim();
      query['customer.phone'] = cleanPhone;
    }

    const order = await Order.findOne(query);

    if (order) {
      let postalData = null;
      if (order.postTrackingNumber) {
        postalData = await fetchPostalTrackingFromApiIr(order.postTrackingNumber);
        if (postalData && !postalData.receiverName && order.customer?.name) {
          postalData.receiverName = order.customer.name;
        }
        if (postalData && !postalData.destinationPostalCode && order.customer?.postalCode) {
          postalData.destinationPostalCode = order.customer.postalCode;
        }
      }

      return res.json({
        success: true,
        order,
        postalData,
        source: postalData ? 'api.ir' : 'store'
      });
    }

    // 2. Not found in local DB -> Check if it is a direct postal barcode (10-24 digits)
    if (/^\d{10,24}$/.test(cleanInput)) {
      const directPostal = await fetchPostalTrackingFromApiIr(cleanInput);
      if (directPostal) {
        return res.json({
          success: true,
          isDirectPostal: true,
          postalData: directPostal,
          source: 'api.ir'
        });
      }
    }

    return res.status(404).json({
      success: false,
      message: 'سفارشی با این کد پیگیری یا شماره مرسوله پستی یافت نشد. لطفاً کد را بررسی کنید.',
    });
  } catch (error) {
    console.error('Order tracking route error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// 8. Create Order
app.post('/api/orders', async (req, res) => {
  try {
    const { customer, items, totalPrice, discountAmount, shippingFee, finalAmount, userId, paymentMethod } = req.body;

    if (!items || !items.length) {
      return res.status(400).json({ success: false, message: 'سبد خرید شما خالی است.' });
    }

    // Comprehensive stock validation before creating order
    for (const item of items) {
      const prodId = item.product?._id || item.product || item.productId;
      const qty = Number(item.quantity) || 1;
      if (prodId) {
        const dbProd = await Product.findById(prodId);
        if (!dbProd) {
          return res.status(400).json({ success: false, message: `محصول «${item.nameFa || 'مورد نظر'}» در سیستم یافت نشد.` });
        }
        const availableStock = dbProd.stock !== undefined ? dbProd.stock : (dbProd.stockCount !== undefined ? dbProd.stockCount : 0);
        if (!dbProd.inStock || availableStock <= 0) {
          return res.status(400).json({ success: false, message: `محصول «${dbProd.nameFa}» ناموجود است و قابل سفارش نمی‌باشد.` });
        }
        if (qty > availableStock) {
          return res.status(400).json({
            success: false,
            message: `تعداد درخواستی برای کالای «${dbProd.nameFa}» (${qty} عدد) بیشتر از موجودی انبار (${availableStock} عدد) است.`,
          });
        }
      }
    }

    const randomSuffix = Math.floor(100000 + Math.random() * 900000);
    const trackingCode = `BTY-${randomSuffix}`;

    const newOrder = new Order({
      trackingCode,
      userId: userId || null,
      paymentMethod: paymentMethod || 'درگاه آنلاین سامان',
      customer,
      items,
      totalPrice,
      discountAmount: discountAmount || 0,
      shippingFee: shippingFee || 0,
      finalAmount,
      paymentStatus: 'paid',
      status: 'processing',
      timeline: [
        {
          status: 'pending',
          title: 'ثبت سفارش و پرداخت',
          description: 'پرداخت با موفقیت انجام شد و سفارش جهت بررسی به انبار ارسال شد.',
          date: new Date(),
        },
      ],
    });

    await newOrder.save();

    // Deduct stock for each purchased product
    for (const item of items) {
      const prodId = item.product?._id || item.product || item.productId;
      const qty = Number(item.quantity) || 1;
      if (prodId) {
        try {
          const dbProd = await Product.findById(prodId);
          if (dbProd) {
            const currentStock = dbProd.stock !== undefined ? dbProd.stock : (dbProd.stockCount ?? 10);
            const newStock = Math.max(0, currentStock - qty);
            dbProd.stock = newStock;
            dbProd.stockCount = newStock;
            dbProd.inStock = newStock > 0;
            await dbProd.save();
          }
        } catch (err) {
          console.error('Error updating stock for order item:', prodId, err);
        }
      }
    }

    res.status(201).json({ success: true, order: newOrder });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// 9. Validate Coupon
app.post('/api/coupons/validate', (req, res) => {
  const { code } = req.body;
  const validCoupons = {
    BEAUTY20: { percent: 20, maxDiscount: 500000, description: '۲۰٪ تخفیف اولین خرید' },
    SPRING15: { percent: 15, maxDiscount: 300000, description: '۱۵٪ تخفیف ویژه بهار' },
    FREESHIP: { fixed: 160000, freeShipping: true, description: 'ارسال رایگان' },
  };

  const cleanCode = (code || '').trim().toUpperCase();
  if (validCoupons[cleanCode]) {
    return res.json({ success: true, coupon: validCoupons[cleanCode] });
  } else {
    return res.status(400).json({ success: false, message: 'کد تخفیف وارد شده معتبر نیست یا منقضی شده است.' });
  }
});

// Serve React frontend in production if build exists (with dynamic SSR meta hydration)
const clientDist = path.resolve(__dirname, '../client/dist');
if (fs.existsSync(clientDist)) {
  const indexHtmlPath = path.join(clientDist, 'index.html');

  // 1. Serve hashed static assets with 1-year immutable caching
  app.use(
    '/assets',
    express.static(path.join(clientDist, 'assets'), {
      maxAge: '1y',
      immutable: true,
      fallthrough: false,
    })
  );

  // 2. Serve static root assets (favicon, robots.txt, demo-assets, etc.)
  app.use(express.static(clientDist, { index: false }));

  // 3. Explicit 404 for missing /assets/* so they never return index.html
  app.use('/assets', (req, res) => {
    res.status(404).type('text/plain').send('Asset not found');
  });

  app.get('*', async (req, res) => {
    try {
      if (!fs.existsSync(indexHtmlPath)) {
        return res.status(404).send('Application build not found');
      }

      // Never cache index.html in browser or edge caches
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');

      let html = fs.readFileSync(indexHtmlPath, 'utf8');
      const setting = await Setting.findOne().lean();
      const siteUrl = (process.env.SITE_URL || setting?.siteUrl || `${req.headers['x-forwarded-proto'] || req.protocol}://${req.get('host')}`).replace(/\/+$/, '');
      const googleVerification = setting?.googleSiteVerification || '';

      // 1. Dynamic Product Page Hydration: /product/:slug
      const productMatch = req.path.match(/^\/product\/([^/?#]+)/);
      if (productMatch) {
        const slug = decodeURIComponent(productMatch[1]);
        const product = await Product.findOne({ slug }).lean();
        if (product) {
          const title = `${product.nameFa} | سلورا بیوتی`;
          const rawDesc = product.description || `${product.nameFa} با بهترین قیمت، اصالت کالا و تضمین کیفیت در فروشگاه لوازم آرایشی و بهداشتی سلورا بیوتی.`;
          const cleanDesc = rawDesc.replace(/<[^>]*>?/gm, '').replace(/\s+/g, ' ').trim().slice(0, 160).replace(/"/g, '&quot;');
          const mainImg = product.images?.[0]
            ? (product.images[0].startsWith('http') ? product.images[0] : `${siteUrl}${product.images[0].startsWith('/') ? '' : '/'}${product.images[0]}`)
            : `${siteUrl}/demo-assets/logo.png`;
          const canonicalUrl = `${siteUrl}/product/${encodeURIComponent(slug)}`;

          const stockQty =
            product.stock !== undefined
              ? Number(product.stock)
              : product.stockCount !== undefined
                ? Number(product.stockCount)
                : 10;
          const isInStock = product.inStock !== false && stockQty > 0;
          const basePriceToman = Math.max(0, Math.round(Number(product.price || 0)));
          const salePriceToman =
            product.salePrice && Number(product.salePrice) > 0 && Number(product.salePrice) < basePriceToman
              ? Math.round(Number(product.salePrice))
              : 0;
          const currentPriceToman = salePriceToman || basePriceToman;
          const oldPriceToman = salePriceToman ? basePriceToman : 0;
          const escapedProductName = String(product.nameFa || '').replace(/"/g, '&quot;');

          const productSchema = {
            '@context': 'https://schema.org/',
            '@type': 'Product',
            name: product.nameFa,
            image: product.images?.map((i) => (i.startsWith('http') ? i : `${siteUrl}${i.startsWith('/') ? '' : '/'}${i}`)),
            description: cleanDesc,
            sku: product.sku || product._id.toString(),
            brand: {
              '@type': 'Brand',
              name: product.brand || 'سلورا بیوتی',
            },
            offers: {
              '@type': 'Offer',
              url: canonicalUrl,
              priceCurrency: 'IRR',
              price: currentPriceToman * 10,
              availability: isInStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
            },
          };

          const injectedHead = [
            `<title>${title}</title>`,
            `<meta name="description" content="${cleanDesc}" />`,
            `<link rel="canonical" href="${canonicalUrl}" />`,
            `<meta name="product_id" content="${product._id}" />`,
            `<meta name="product_name" content="${escapedProductName}" />`,
            `<meta name="product_price" content="${currentPriceToman}" />`,
            oldPriceToman ? `<meta name="product_old_price" content="${oldPriceToman}" />` : '',
            `<meta name="availability" content="${isInStock ? 'instock' : 'outofstock'}" />`,
            `<meta property="og:title" content="${title}" />`,
            `<meta property="og:description" content="${cleanDesc}" />`,
            `<meta property="og:image" content="${mainImg}" />`,
            `<meta property="og:url" content="${canonicalUrl}" />`,
            `<meta property="og:type" content="product" />`,
            `<meta name="twitter:card" content="summary_large_image" />`,
            `<meta name="twitter:title" content="${title}" />`,
            `<meta name="twitter:description" content="${cleanDesc}" />`,
            `<meta name="twitter:image" content="${mainImg}" />`,
            googleVerification ? `<meta name="google-site-verification" content="${googleVerification}" />` : '',
            `<script type="application/ld+json">${JSON.stringify(productSchema)}</script>`,
          ].filter(Boolean).join('\n    ');

          html = html.replace(/<title>.*?<\/title>/i, injectedHead);
          res.setHeader('Content-Type', 'text/html; charset=utf-8');
          return res.send(html);
        }
      }

      // 2. Static Policy Pages SSR Hydration (/payment-terms, /shipping-terms, /return-policy)
      const policyPagesMeta = {
        '/payment-terms': {
          title: 'شرایط و روش‌های پرداخت در فروشگاه سلورا بیوتی',
          desc: 'شرایط و روش‌های پرداخت آنلاین از طریق درگاه بیت‌پی (BitPay) و خرید اقساطی در فروشگاه اینترنتی لوازم آرایشی و بهداشتی سلورا بیوتی.',
          canonical: `${siteUrl}/payment-terms`,
        },
        '/payment-methods': {
          title: 'شرایط و روش‌های پرداخت در فروشگاه سلورا بیوتی',
          desc: 'شرایط و روش‌های پرداخت آنلاین از طریق درگاه بیت‌پی (BitPay) و خرید اقساطی در فروشگاه اینترنتی لوازم آرایشی و بهداشتی سلورا بیوتی.',
          canonical: `${siteUrl}/payment-terms`,
        },
        '/shipping-terms': {
          title: 'شرایط و روش‌های ارسال سفارش در سلورا بیوتی',
          desc: 'شرایط و روش‌های ارسال سفارش از طریق پست پیشتاز و پیک در فروشگاه اینترنتی لوازم آرایشی و بهداشتی سلورا بیوتی.',
          canonical: `${siteUrl}/shipping-terms`,
        },
        '/shipping-methods': {
          title: 'شرایط و روش‌های ارسال سفارش در سلورا بیوتی',
          desc: 'شرایط و روش‌های ارسال سفارش از طریق پست پیشتاز و پیک در فروشگاه اینترنتی لوازم آرایشی و بهداشتی سلورا بیوتی.',
          canonical: `${siteUrl}/shipping-terms`,
        },
        '/return-policy': {
          title: 'شرایط تست، تعویض و مرجوعی محصولات سلورا بیوتی',
          desc: 'شرایط تست، تعویض و مرجوعی محصولات آرایشی و بهداشتی در فروشگاه اینترنتی سلورا بیوتی، مهلت ۴۸ ساعته، شرایط پلمپ و نحوه ثبت درخواست.',
          canonical: `${siteUrl}/return-policy`,
        },
        '/return-terms': {
          title: 'شرایط تست، تعویض و مرجوعی محصولات سلورا بیوتی',
          desc: 'شرایط تست، تعویض و مرجوعی محصولات آرایشی و بهداشتی در فروشگاه اینترنتی سلورا بیوتی، مهلت ۴۸ ساعته، شرایط پلمپ و نحوه ثبت درخواست.',
          canonical: `${siteUrl}/return-policy`,
        },
      };

      const cleanReqPath = req.path.replace(/\/+$/, '') || '/';
      if (policyPagesMeta[cleanReqPath]) {
        const meta = policyPagesMeta[cleanReqPath];
        const injectedHead = [
          `<title>${meta.title}</title>`,
          `<meta name="description" content="${meta.desc}" />`,
          `<link rel="canonical" href="${meta.canonical}" />`,
          `<meta property="og:title" content="${meta.title}" />`,
          `<meta property="og:description" content="${meta.desc}" />`,
          `<meta property="og:url" content="${meta.canonical}" />`,
          `<meta property="og:type" content="website" />`,
          googleVerification ? `<meta name="google-site-verification" content="${googleVerification}" />` : '',
        ].filter(Boolean).join('\n    ');

        html = html.replace(/<title>.*?<\/title>/i, injectedHead);
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        return res.send(html);
      }

      // 3. Default Hydration (Home, Shop, Contact, etc.)
      const defaultElements = [];
      if (googleVerification) {
        defaultElements.push(`<meta name="google-site-verification" content="${googleVerification}" />`);
      }

      if (req.path === '/') {
        const orgSchema = {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'Organization',
              '@id': `${siteUrl}/#organization`,
              name: setting?.storeName || 'سلورا بیوتی',
              url: siteUrl,
              logo: `${siteUrl}${setting?.logo || '/demo-assets/logo.png'}`,
              contactPoint: {
                '@type': 'ContactPoint',
                telephone: setting?.phone || '09914226416',
                contactType: 'customer service',
                areaServed: 'IR',
                availableLanguage: 'Persian',
              },
            },
            {
              '@type': 'WebSite',
              '@id': `${siteUrl}/#website`,
              url: siteUrl,
              name: setting?.storeName || 'سلورا بیوتی',
              potentialAction: {
                '@type': 'SearchAction',
                target: `${siteUrl}/shop?search={search_term_string}`,
                'query-input': 'required name=search_term_string',
              },
            },
          ],
        };
        defaultElements.push(`<script type="application/ld+json">${JSON.stringify(orgSchema)}</script>`);
      }

      if (defaultElements.length > 0) {
        html = html.replace('</head>', `  ${defaultElements.join('\n    ')}\n  </head>`);
      }

      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      return res.send(html);
    } catch (err) {
      console.error('SSR Hydration handler error:', err);
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
      return res.sendFile(indexHtmlPath);
    }
  });
}

// Global Express Error Handler
app.use((err, req, res, next) => {
  console.error('Unhandled server error:', err);
  if (res.headersSent) {
    return next(err);
  }
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'خطای سرور',
  });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Beauty Shop Server listening on http://localhost:${PORT}`);
});
