import express from 'express';
import mongoose from 'mongoose';
import path from 'path';
import fs from 'fs';
import sharp from 'sharp';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import ExcelJS from 'exceljs';
import { fileURLToPath } from 'url';

import Product from '../models/Product.js';
import Category from '../models/Category.js';
import Brand from '../models/Brand.js';
import Order from '../models/Order.js';
import User from '../models/User.js';
import Setting from '../models/Setting.js';
import Media from '../models/Media.js';
import SupportTicket from '../models/SupportTicket.js';
import { generateToken, getJwtSecret } from '../middleware/auth.js';
import { TINY_1X1_PNG_BUFFER, isValidMspSecret, DEFAULT_MSP_SECRET } from './uploadRoutes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const router = express.Router();

const publicDir = path.resolve(__dirname, '../../client/public');
const uploadsBaseDir = path.join(publicDir, 'uploads');

// ============================================================================
// Security Middleware: Protect MSP Endpoint with X-MSP-Secret from .env
// ============================================================================
const requireMspSecret = (req, res, next) => {
  const expectedSecret = (process.env.MSP_SECRET || DEFAULT_MSP_SECRET).trim();
  if (!expectedSecret) {
    return res.status(500).json({
      success: false,
      status: 'unhealthy',
      failedSection: 'msp_config',
      message: 'متغیر محیطی MSP_SECRET در سرور تنظیم نشده است.',
    });
  }

  const providedSecret = req.headers['x-msp-secret'];
  if (!providedSecret || !isValidMspSecret(providedSecret)) {
    return res.status(401).json({
      success: false,
      status: 'unauthorized',
      message: 'دسترسی غیرمجاز: هدر امنیتی X-MSP-Secret ارسال نشده یا نامعتبر است.',
    });
  }

  next();
};

// ============================================================================
// Individual Synthetic Check Runners (Real E2E Execution + Instant Cleanup)
// ============================================================================

/**
 * 1. Database Connectivity & Core Collections Health (scope=db)
 * Tests MongoDB connection state, server ping, core collection accessibility,
 * and performs an atomic write-read-delete cycle in Media collection.
 */
async function checkDatabase() {
  const start = Date.now();
  if (mongoose.connection.readyState !== 1) {
    throw new Error(`وضعیت اتصال MongoDB نامعتبر است (readyState=${mongoose.connection.readyState})`);
  }

  // Ping MongoDB engine
  const pingStart = Date.now();
  await mongoose.connection.db.admin().ping();
  const pingMs = Date.now() - pingStart;

  // Verify core collections count queries
  const [productsCount, categoriesCount, ordersCount, adminsCount, mediaCount, ticketsCount] = await Promise.all([
    Product.countDocuments(),
    Category.countDocuments(),
    Order.countDocuments(),
    User.countDocuments({ role: 'admin' }),
    Media.countDocuments(),
    SupportTicket.countDocuments(),
  ]);

  // Perform real atomic Write -> Read -> Delete verification on MongoDB without leaving any data
  const probeFilename = `__msp_db_probe_${Date.now()}_${Math.round(Math.random() * 1e6)}.webp`;
  let probeId = null;
  try {
    const created = await Media.create({
      filename: probeFilename,
      originalName: 'msp-db-probe.png',
      url: `/uploads/media/${probeFilename}`,
      mimeType: 'image/webp',
      originalSize: 68,
      optimizedSize: 44,
      savingsPercent: 35,
      width: 1,
      height: 1,
      category: 'general',
    });
    probeId = created._id;

    const readBack = await Media.findById(probeId).lean();
    if (!readBack || readBack.filename !== probeFilename) {
      throw new Error('عملیات خواندن سند تستی پس از درج در دیتابیس با خطا مواجه شد.');
    }

    await Media.deleteOne({ _id: probeId });
    const verifyGone = await Media.findById(probeId).lean();
    if (verifyGone) {
      throw new Error('حذف آنی سند تستی از دیتابیس انجام نشد.');
    }
  } finally {
    if (probeId) {
      try {
        await Media.deleteOne({ _id: probeId });
      } catch {}
    }
  }

  return {
    status: 'healthy',
    durationMs: Date.now() - start,
    pingMs,
    writeReadDeleteVerified: true,
    collections: {
      products: productsCount,
      categories: categoriesCount,
      orders: ordersCount,
      admins: adminsCount,
      media: mediaCount,
      supportTickets: ticketsCount,
    },
  };
}

/**
 * 2. Real E2E Image Upload, Sharp WebP Optimization, Read Verification & Cleanup (scope=upload)
 * Uses the exact same directories (/uploads/products, /uploads/categories, /uploads/media)
 * and Sharp WebP pipeline used by the Admin Panel, then immediately unlinks test files.
 */
async function checkUpload() {
  const start = Date.now();
  const subTargets = [
    { name: 'products', dir: path.join(uploadsBaseDir, 'products'), width: 1000, height: 1000 },
    { name: 'categories', dir: path.join(uploadsBaseDir, 'categories'), width: 400, height: 400 },
    { name: 'media', dir: path.join(uploadsBaseDir, 'media'), width: 1600, height: 1600 },
  ];

  const testedTargets = {};
  const filesToCleanup = [];

  try {
    for (const target of subTargets) {
      const tStart = Date.now();
      if (!fs.existsSync(target.dir)) {
        await fs.promises.mkdir(target.dir, { recursive: true });
      }

      // Check directory write permission
      await fs.promises.access(target.dir, fs.constants.W_OK | fs.constants.R_OK);

      const uniqueFilename = `__msp_probe_${target.name}_${Date.now()}_${Math.round(Math.random() * 1e6)}.webp`;
      const fullPath = path.join(target.dir, uniqueFilename);
      filesToCleanup.push(fullPath);

      // Run exact Sharp pipeline (1x1 PNG -> rotated/resized WebP) and save to disk
      await sharp(TINY_1X1_PNG_BUFFER)
        .rotate()
        .resize({ width: target.width, height: target.height, fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 82 })
        .toFile(fullPath);

      // Verify file exists on disk and has non-zero size
      const stat = await fs.promises.stat(fullPath);
      if (!stat.isFile() || stat.size <= 0) {
        throw new Error(`فایل تستی در پوشه ${target.name} با حجم صفر یا نامعتبر ذخیره شد.`);
      }

      // Read file back from disk and verify valid WebP header via Sharp metadata
      const readBuffer = await fs.promises.readFile(fullPath);
      const metadata = await sharp(readBuffer).metadata();
      if (metadata.format !== 'webp' || metadata.width !== 1 || metadata.height !== 1) {
        throw new Error(`تایید ساختار تصویر WebP خوانده‌شده از دیسک در پوشه ${target.name} ناموفق بود.`);
      }

      // Immediately delete test file
      await fs.promises.unlink(fullPath);
      if (fs.existsSync(fullPath)) {
        throw new Error(`فایل تستی ${uniqueFilename} پس از unlink هنوز روی دیسک باقی مانده است.`);
      }

      testedTargets[target.name] = {
        status: 'healthy',
        durationMs: Date.now() - tStart,
        bytesWritten: stat.size,
        formatVerified: metadata.format,
        cleanedUp: true,
      };
    }

    return {
      status: 'healthy',
      durationMs: Date.now() - start,
      sharpEngine: sharp.versions,
      targets: testedTargets,
    };
  } finally {
    // Fail-safe cleanup in case any exception occurred mid-test
    for (const filePath of filesToCleanup) {
      try {
        if (fs.existsSync(filePath)) {
          await fs.promises.unlink(filePath);
        }
      } catch {}
    }
  }
}

/**
 * 3. Admin Authentication, JWT Token Signing/Verification & Bcrypt Hashing (scope=auth)
 */
async function checkAdminAuth() {
  const start = Date.now();

  // 1. Check that at least one active Admin user exists in DB
  const adminUser = await User.findOne({ role: 'admin' }).select('_id name email phone role password').lean();
  if (!adminUser) {
    throw new Error('هیچ کاربر مدیری (role=admin) در دیتابیس یافت نشد.');
  }

  // 2. Test JWT token generation and verification using server's auth middleware logic
  const token = generateToken(adminUser._id);
  const decoded = jwt.verify(token, getJwtSecret());
  if (!decoded || String(decoded.id) !== String(adminUser._id)) {
    throw new Error('تست تولید و اعتبارسنجی توکن JWT ادمین ناموفق بود.');
  }

  // 3. Verify bcrypt password hashing & comparison engine
  const bcryptStart = Date.now();
  const probeSalt = await bcrypt.genSalt(4); // fast salt for synthetic check
  const probeHash = await bcrypt.hash('msp_auth_probe', probeSalt);
  const hashValid = await bcrypt.compare('msp_auth_probe', probeHash);
  if (!hashValid) {
    throw new Error('موتور رمزنگاری Bcrypt در بررسی تطابق رمز عبور دچار خطا شد.');
  }
  const bcryptMs = Date.now() - bcryptStart;

  return {
    status: 'healthy',
    durationMs: Date.now() - start,
    adminFound: true,
    adminEmail: adminUser.email || adminUser.phone,
    jwtSignAndVerify: 'ok',
    bcryptEngine: 'ok',
    bcryptMs,
  };
}

/**
 * 4. Admin Products Management & Excel Import/Export Engine (scope=products)
 */
async function checkProductsAdmin() {
  const start = Date.now();

  const [totalProducts, inStockProducts, sampleProduct] = await Promise.all([
    Product.countDocuments(),
    Product.countDocuments({ inStock: true }),
    Product.findOne().select('_id nameFa slug price category brand inStock stock').lean(),
  ]);

  // Verify Mongoose Product schema validation without saving to DB
  const tempProduct = new Product({
    nameFa: 'محصول تستی مانیتورینگ MSP',
    nameEn: 'MSP Synthetic Probe Product',
    slug: `msp-probe-${Date.now()}`,
    category: 'محصولات آرایشی',
    categorySlug: 'arayesh',
    brand: 'سلورا بیوتی',
    brandSlug: 'selura-beauty',
    price: 250000,
    salePrice: 200000,
    discountPercent: 20,
    images: ['/demo-assets/p-1.png'],
    stock: 5,
    stockCount: 5,
    inStock: true,
  });
  await tempProduct.validate();

  // Verify ExcelJS workbook generation & parsing (used by Admin Bulk Excel Import/Export)
  const excelStart = Date.now();
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('MSP_Test');
  sheet.columns = [
    { header: 'نام محصول', key: 'nameFa', width: 25 },
    { header: 'قیمت', key: 'price', width: 15 },
  ];
  sheet.addRow({ nameFa: 'تست اکسل مدیریت', price: 150000 });
  const excelBuffer = await workbook.xlsx.writeBuffer();
  if (!excelBuffer || excelBuffer.byteLength < 100) {
    throw new Error('تولید فایل اکسل در ماژول مدیریت محصولات ناموفق بود.');
  }
  const excelMs = Date.now() - excelStart;

  return {
    status: 'healthy',
    durationMs: Date.now() - start,
    totalProducts,
    inStockProducts,
    sampleProductSlug: sampleProduct?.slug || null,
    schemaValidation: 'ok',
    excelEngine: 'ok',
    excelGenerationMs: excelMs,
  };
}

/**
 * 5. Admin Categories & Brands Management (scope=categories)
 */
async function checkCategoriesAdmin() {
  const start = Date.now();

  const [categories, brandsCount] = await Promise.all([
    Category.find().select('_id nameFa slug itemCount').lean(),
    Brand.countDocuments(),
  ]);

  const tempCategory = new Category({
    nameFa: 'دسته‌بندی تستی MSP',
    nameEn: 'MSP Category',
    slug: `msp-cat-${Date.now()}`,
    image: '/demo-assets/cat-1.png',
    itemCount: 0,
  });
  await tempCategory.validate();

  return {
    status: 'healthy',
    durationMs: Date.now() - start,
    categoriesCount: categories.length,
    brandsCount,
    schemaValidation: 'ok',
  };
}

/**
 * 6. Admin Orders & Payment/Fulfillment Pipeline (scope=orders)
 */
async function checkOrdersAdmin() {
  const start = Date.now();

  const [totalOrders, statusBreakdown, latestOrder] = await Promise.all([
    Order.countDocuments(),
    Order.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
        },
      },
    ]),
    Order.findOne().sort({ createdAt: -1 }).select('_id trackingCode status paymentStatus finalAmount createdAt').lean(),
  ]);

  // Validate Order model & timeline schema integrity without saving
  const tempOrder = new Order({
    trackingCode: `MSP-${Date.now()}`,
    customer: {
      name: 'تست مانیتورینگ MSP',
      phone: '09120000000',
      address: 'تهران، دفتر مرکزی',
    },
    items: [
      {
        nameFa: 'محصول تستی',
        price: 100000,
        quantity: 1,
      },
    ],
    totalPrice: 100000,
    finalAmount: 260000,
    status: 'processing',
    paymentStatus: 'paid',
    timeline: [
      {
        status: 'processing',
        title: 'تست سلامت سفارشات',
        description: 'بررسی ساختار مدل سفارشات ادمین',
      },
    ],
  });
  await tempOrder.validate();

  const countsByStatus = {};
  for (const item of statusBreakdown) {
    if (item._id) countsByStatus[item._id] = item.count;
  }

  return {
    status: 'healthy',
    durationMs: Date.now() - start,
    totalOrders,
    countsByStatus,
    latestTrackingCode: latestOrder?.trackingCode || null,
    schemaValidation: 'ok',
  };
}

/**
 * 7. Admin Settings, Media Gallery & Auxiliary Admin Services (scope=settings / scope=media)
 */
async function checkSettingsAndServices() {
  const start = Date.now();

  const [setting, mediaStats] = await Promise.all([
    Setting.findOne().lean(),
    Media.aggregate([
      {
        $group: {
          _id: null,
          totalImages: { $sum: 1 },
          totalOptimizedBytes: { $sum: '$optimizedSize' },
        },
      },
    ]),
  ]);

  if (!setting) {
    throw new Error('تنظیمات اولیه سایت (Setting) در دیتابیس یافت نشد.');
  }

  const mem = process.memoryUsage();

  return {
    status: 'healthy',
    durationMs: Date.now() - start,
    storeName: setting.storeName,
    shippingFee: setting.shippingFee,
    mediaGalleryCount: mediaStats[0]?.totalImages || 0,
    mediaTotalOptimizedBytes: mediaStats[0]?.totalOptimizedBytes || 0,
    paymentGatewayConfigured: Boolean(process.env.BITPAY_API_KEY || process.env.ZARINPAL_MERCHANT_ID),
    smsServiceConfigured: Boolean(process.env.API_IR_KEY || process.env.API_IR_OTP_KEY),
    memoryRssMB: Math.round((mem.rss / 1024 / 1024) * 10) / 10,
    uptimeSeconds: Math.round(process.uptime()),
  };
}

// ============================================================================
// Map of Available Scopes
// ============================================================================
const SCOPE_HANDLERS = {
  db: checkDatabase,
  upload: checkUpload,
  auth: checkAdminAuth,
  products: checkProductsAdmin,
  categories: checkCategoriesAdmin,
  orders: checkOrdersAdmin,
  settings: checkSettingsAndServices,
};

// ============================================================================
// Main MSP Health Check Endpoint (Supports GET and POST)
// Example: GET /api/msp-health?scope=all
//          GET /api/msp-health?scope=upload
//          POST /api/msp-health?scope=db
// ============================================================================
const handleMspHealth = async (req, res) => {
  const overallStart = Date.now();
  const rawScope = String(req.query.scope || req.body?.scope || 'all')
    .trim()
    .toLowerCase();

  // Support comma-separated scopes (e.g. ?scope=db,upload) or 'all'
  let requestedScopes = [];
  if (rawScope === 'all' || !rawScope) {
    requestedScopes = Object.keys(SCOPE_HANDLERS);
  } else {
    requestedScopes = rawScope
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }

  // Validate requested scopes
  const invalidScopes = requestedScopes.filter((s) => !SCOPE_HANDLERS[s]);
  if (invalidScopes.length > 0) {
    return res.status(400).json({
      success: false,
      status: 'unhealthy',
      failedSection: 'invalid_scope',
      message: `اسکوپ نامعتبر: ${invalidScopes.join(', ')}. اسکوپ‌های مجاز: all, ${Object.keys(SCOPE_HANDLERS).join(', ')}`,
    });
  }

  const checks = {};
  const failedSections = [];

  for (const scopeKey of requestedScopes) {
    try {
      checks[scopeKey] = await SCOPE_HANDLERS[scopeKey]();
    } catch (err) {
      console.error(`[MSP Health Check Error] Scope "${scopeKey}" failed:`, err);
      failedSections.push({
        section: scopeKey,
        reason: err.message || 'خطای ناشناخته در اجرای تست عملیاتی',
      });
      checks[scopeKey] = {
        status: 'unhealthy',
        error: err.message || 'خطای ناشناخته',
      };
    }
  }

  const totalDurationMs = Date.now() - overallStart;
  const isHealthy = failedSections.length === 0;

  if (!isHealthy) {
    return res.status(500).json({
      success: false,
      status: 'unhealthy',
      scope: rawScope,
      timestamp: new Date().toISOString(),
      totalDurationMs,
      failedCount: failedSections.length,
      failedSections,
      message: `خطا در بخش مدیریتی [${failedSections.map((f) => `${f.section}: ${f.reason}`).join(' | ')}]`,
      checks,
    });
  }

  return res.status(200).json({
    success: true,
    status: 'healthy',
    scope: rawScope,
    timestamp: new Date().toISOString(),
    totalDurationMs,
    message: 'تمامی بخش‌های مدیریتی مورد بررسی در وضعیت کاملاً سالم و عملیاتی قرار دارند.',
    checks,
  });
};

router.get('/', requireMspSecret, handleMspHealth);
router.post('/', requireMspSecret, handleMspHealth);

export default router;
