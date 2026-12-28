import express from 'express';
import multer from 'multer';
import sharp from 'sharp';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { protect, adminOnly } from '../middleware/auth.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const router = express.Router();

// Tiny 1x1 transparent PNG buffer (68 bytes) for MSP synthetic upload tests
export const TINY_1X1_PNG_BUFFER = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64'
);

export const DEFAULT_MSP_SECRET = 'msp_selura_beauty_secret_2026_x9k2m7p4q8w1';

// Helper to verify MSP secret header using timing-safe comparison
export const isValidMspSecret = (providedSecret) => {
  const expectedSecret = (process.env.MSP_SECRET || DEFAULT_MSP_SECRET).trim();
  if (!expectedSecret || !providedSecret) return false;
  const providedBuf = Buffer.from(String(providedSecret).trim());
  const expectedBuf = Buffer.from(expectedSecret);
  if (providedBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(providedBuf, expectedBuf);
};

// Middleware: Allows either normal Admin JWT auth OR valid MSP synthetic test headers (X-MSP-Secret + X-MSP-Test: true)
const protectAdminOrMspTest = (req, res, next) => {
  const mspSecret = req.headers['x-msp-secret'];
  const mspTest = String(req.headers['x-msp-test'] || '').toLowerCase() === 'true';

  if (mspTest && mspSecret) {
    if (!isValidMspSecret(mspSecret)) {
      return res.status(401).json({
        success: false,
        status: 'unhealthy',
        message: 'هدر امنیتی X-MSP-Secret نامعتبر است.',
      });
    }
    req.isMspTest = true;
    return next();
  }

  return protect(req, res, (err) => {
    if (err) return next(err);
    return adminOnly(req, res, next);
  });
};

const ALLOWED_IMAGE_EXT = /\.(jpe?g|png|webp|gif|avif|bmp|svg|tiff?|heic|heif|jfif)$/i;

// Configure Multer storage in memory
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 }, // 20MB limit
  fileFilter: (req, file, cb) => {
    const isImageMime = file.mimetype && file.mimetype.startsWith('image/');
    const isImageExt = ALLOWED_IMAGE_EXT.test(file.originalname || '');
    if (isImageMime || isImageExt) {
      cb(null, true);
    } else {
      cb(new Error('فقط فایل‌های تصویری مجاز هستند (JPG, PNG, WEBP, AVIF).'), false);
    }
  },
});

const handleSingleUpload = (req, res, next) => {
  upload.single('image')(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({
          success: false,
          message: 'حجم تصویر بیش از حد مجاز (حداکثر ۲۰ مگابایت) است.',
        });
      }
      return res.status(400).json({
        success: false,
        message: `خطای بارگذاری فایل: ${err.message}`,
      });
    } else if (err) {
      return res.status(400).json({
        success: false,
        message: err.message || 'فقط فایل‌های تصویری مجاز هستند.',
      });
    }
    next();
  });
};

// Paths for saving optimized images
const publicDir = path.resolve(__dirname, '../../client/public');
const productUploadDir = path.join(publicDir, 'uploads', 'products');
const categoryUploadDir = path.join(publicDir, 'uploads', 'categories');

const ensureUploadDirs = () => {
  [productUploadDir, categoryUploadDir].forEach((dir) => {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  });
};
ensureUploadDirs();

// 1. Upload & Optimize Product Image (Supports Admin JWT + MSP Synthetic Test Mode via X-MSP-Secret & X-MSP-Test: true)
router.post('/product', protectAdminOrMspTest, handleSingleUpload, async (req, res) => {
  const startTime = Date.now();
  let outputPath = null;
  try {
    // In MSP test mode, if no multipart file is attached, synthesize a 1x1 PNG buffer automatically
    const fileBuffer = req.file ? req.file.buffer : req.isMspTest ? TINY_1X1_PNG_BUFFER : null;
    const fileMime = req.file ? req.file.mimetype : 'image/png';
    const fileSize = req.file ? req.file.size : fileBuffer ? fileBuffer.length : 0;

    if (!fileBuffer) {
      return res.status(400).json({ success: false, message: 'هیچ تصویری بارگذاری نشده است.' });
    }

    ensureUploadDirs();

    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e6)}`;
    const prefix = req.isMspTest ? 'msp-test-prod' : 'prod';
    const filename = `${prefix}-${uniqueSuffix}.webp`;
    outputPath = path.join(productUploadDir, filename);

    // If client already compressed to small WebP, write directly or pass through sharp safely
    if (fileMime === 'image/webp' && fileSize <= 120 * 1024 && !req.isMspTest) {
      await fs.promises.writeFile(outputPath, fileBuffer);
    } else {
      await sharp(fileBuffer)
        .rotate()
        .resize({ width: 1000, height: 1000, fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 82 })
        .toFile(outputPath);
    }

    // If MSP test mode is active, verify file existence/readability and immediately delete it
    if (req.isMspTest) {
      const stat = await fs.promises.stat(outputPath);
      const readBack = await fs.promises.readFile(outputPath);
      const meta = await sharp(readBack).metadata();
      await fs.promises.unlink(outputPath);
      const cleanedUp = !fs.existsSync(outputPath);

      return res.status(200).json({
        success: true,
        status: 'healthy',
        mspTest: true,
        cleanedUp,
        durationMs: Date.now() - startTime,
        message: 'تست آپلود، بهینه‌سازی Sharp و حذف آنی فایل تستی محصول با موفقیت انجام شد.',
        details: {
          directory: '/uploads/products',
          filename,
          bytesWritten: stat.size,
          format: meta.format,
          width: meta.width,
          height: meta.height,
        },
      });
    }

    const relativeUrl = `/uploads/products/${filename}`;
    res.json({
      success: true,
      message: 'تصویر محصول با موفقیت بهینه‌سازی و آپلود شد.',
      url: relativeUrl,
      filename,
    });
  } catch (error) {
    if (req.isMspTest && outputPath && fs.existsSync(outputPath)) {
      try {
        await fs.promises.unlink(outputPath);
      } catch {}
    }
    console.error('Product image upload error:', error);
    res.status(500).json({
      success: false,
      status: 'unhealthy',
      section: 'upload_product',
      message: error.message || 'خطا در بهینه‌سازی و آپلود تصویر محصول',
    });
  }
});

// 2. Upload & Optimize Category Image (Supports Admin JWT + MSP Synthetic Test Mode via X-MSP-Secret & X-MSP-Test: true)
router.post('/category', protectAdminOrMspTest, handleSingleUpload, async (req, res) => {
  const startTime = Date.now();
  let outputPath = null;
  try {
    const fileBuffer = req.file ? req.file.buffer : req.isMspTest ? TINY_1X1_PNG_BUFFER : null;
    const fileMime = req.file ? req.file.mimetype : 'image/png';
    const fileSize = req.file ? req.file.size : fileBuffer ? fileBuffer.length : 0;

    if (!fileBuffer) {
      return res.status(400).json({ success: false, message: 'هیچ تصویری بارگذاری نشده است.' });
    }

    ensureUploadDirs();

    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e6)}`;
    const prefix = req.isMspTest ? 'msp-test-cat' : 'cat';
    const filename = `${prefix}-${uniqueSuffix}.webp`;
    outputPath = path.join(categoryUploadDir, filename);

    if (fileMime === 'image/webp' && fileSize <= 100 * 1024 && !req.isMspTest) {
      await fs.promises.writeFile(outputPath, fileBuffer);
    } else {
      await sharp(fileBuffer)
        .rotate()
        .resize({ width: 400, height: 400, fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 82 })
        .toFile(outputPath);
    }

    if (req.isMspTest) {
      const stat = await fs.promises.stat(outputPath);
      const readBack = await fs.promises.readFile(outputPath);
      const meta = await sharp(readBack).metadata();
      await fs.promises.unlink(outputPath);
      const cleanedUp = !fs.existsSync(outputPath);

      return res.status(200).json({
        success: true,
        status: 'healthy',
        mspTest: true,
        cleanedUp,
        durationMs: Date.now() - startTime,
        message: 'تست آپلود، بهینه‌سازی Sharp و حذف آنی فایل تستی دسته‌بندی با موفقیت انجام شد.',
        details: {
          directory: '/uploads/categories',
          filename,
          bytesWritten: stat.size,
          format: meta.format,
          width: meta.width,
          height: meta.height,
        },
      });
    }

    const relativeUrl = `/uploads/categories/${filename}`;
    res.json({
      success: true,
      message: 'تصویر دسته‌بندی با موفقیت بهینه‌سازی و آپلود شد.',
      url: relativeUrl,
      filename,
    });
  } catch (error) {
    if (req.isMspTest && outputPath && fs.existsSync(outputPath)) {
      try {
        await fs.promises.unlink(outputPath);
      } catch {}
    }
    console.error('Category image upload error:', error);
    res.status(500).json({
      success: false,
      status: 'unhealthy',
      section: 'upload_category',
      message: error.message || 'خطا در بهینه‌سازی و آپلود تصویر دسته‌بندی',
    });
  }
});

export default router;
