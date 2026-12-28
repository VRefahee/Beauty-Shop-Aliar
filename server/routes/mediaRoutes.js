import express from 'express';
import multer from 'multer';
import sharp from 'sharp';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import Media from '../models/Media.js';
import { protect, adminOnly } from '../middleware/auth.js';
import { TINY_1X1_PNG_BUFFER, isValidMspSecret } from './uploadRoutes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const router = express.Router();

// Middleware: Allows either Admin JWT OR valid MSP synthetic test headers (X-MSP-Secret + X-MSP-Test: true)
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

// Memory storage for bulk uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 }, // 20MB per file
  fileFilter: (req, file, cb) => {
    const isImageMime = file.mimetype && file.mimetype.startsWith('image/');
    const isImageExt = ALLOWED_IMAGE_EXT.test(file.originalname || '');
    if (isImageMime || isImageExt) {
      cb(null, true);
    } else {
      cb(new Error('فقط فایل‌های تصویری مجاز هستند (JPG, PNG, WebP, GIF, TIFF).'), false);
    }
  },
});

// Paths for saving optimized media
const publicDir = path.resolve(__dirname, '../../client/public');
const mediaUploadDir = path.join(publicDir, 'uploads', 'media');

if (!fs.existsSync(mediaUploadDir)) {
  fs.mkdirSync(mediaUploadDir, { recursive: true });
}

// Helper to sanitize filename
function sanitizeFilename(originalName) {
  const ext = path.extname(originalName);
  const base = path.basename(originalName, ext)
    .replace(/[^\w\u0600-\u06FF-]+/g, '-')
    .replace(/--+/g, '-')
    .slice(0, 50);
  const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e4)}`;
  return `${base || 'image'}-${uniqueSuffix}.webp`;
}

// Multer middleware with error catching and 200 file capacity
const handleMulterUpload = (req, res, next) => {
  upload.array('images', 200)(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_UNEXPECTED_FILE') {
        return res.status(400).json({
          success: false,
          message: 'تعداد تصاویر در این درخواست بیش از حد مجاز (حداکثر ۲۰۰ فایل) است.',
        });
      }
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({
          success: false,
          message: 'حجم یکی از تصاویر بیش از حد مجاز (حداکثر ۲۰ مگابایت) است.',
        });
      }
      return res.status(400).json({
        success: false,
        message: `خطای دریافت تصاویر: ${err.message}`,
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

// -------------------------------------------------------------------
// 1. POST /bulk-upload (Protected Admin + MSP Synthetic Test Mode)
// Bulk upload and deeply optimize multiple images simultaneously
// -------------------------------------------------------------------
router.post('/bulk-upload', protectAdminOrMspTest, handleMulterUpload, async (req, res) => {
  const startTime = Date.now();
  const createdFiles = [];
  const createdMediaIds = [];
  try {
    let filesToProcess = req.files && req.files.length > 0 ? req.files : [];
    if (filesToProcess.length === 0 && req.isMspTest) {
      filesToProcess = [
        {
          originalname: 'msp-synthetic-test.png',
          mimetype: 'image/png',
          size: TINY_1X1_PNG_BUFFER.length,
          buffer: TINY_1X1_PNG_BUFFER,
        },
      ];
    }

    if (filesToProcess.length === 0) {
      return res.status(400).json({ success: false, message: 'هیچ فایلی برای آپلود انتخاب نشده است.' });
    }

    if (!fs.existsSync(mediaUploadDir)) {
      fs.mkdirSync(mediaUploadDir, { recursive: true });
    }

    let clientOriginalSizes = [];
    if (req.body?.originalSizes) {
      try {
        clientOriginalSizes = JSON.parse(req.body.originalSizes);
      } catch (e) {}
    }

    const uploadedMedia = [];
    let batchOriginalSize = 0;
    let batchOptimizedSize = 0;

    for (let idx = 0; idx < filesToProcess.length; idx++) {
      const file = filesToProcess[idx];
      const originalSize = Number(clientOriginalSizes[idx]) || file.size;
      batchOriginalSize += originalSize;

      // Unique WebP filename
      const filename = sanitizeFilename(req.isMspTest ? `msp-test-${file.originalname}` : file.originalname);
      const outputPath = path.join(mediaUploadDir, filename);

      // Sharp Optimization Pipeline:
      // If client already compressed to small WebP, avoid heavy re-compression
      let optimizedBuffer;
      if (file.mimetype === 'image/webp' && file.size <= 120 * 1024 && !req.isMspTest) {
        optimizedBuffer = file.buffer;
      } else {
        optimizedBuffer = await sharp(file.buffer)
          .rotate()
          .resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true })
          .webp({ quality: 82, effort: 4 })
          .toBuffer();
      }

      // Write optimized buffer to disk
      await fs.promises.writeFile(outputPath, optimizedBuffer);
      createdFiles.push(outputPath);

      const optimizedSize = optimizedBuffer.length;
      batchOptimizedSize += optimizedSize;

      const optMetadata = await sharp(optimizedBuffer).metadata();
      const savingsPercent =
        originalSize > optimizedSize
          ? Math.round(((originalSize - optimizedSize) / originalSize) * 100)
          : 0;

      const relativeUrl = `/uploads/media/${filename}`;

      // Save to MongoDB Media collection
      const mediaDoc = new Media({
        filename,
        originalName: file.originalname,
        url: relativeUrl,
        mimeType: 'image/webp',
        originalSize,
        optimizedSize,
        savingsPercent,
        width: optMetadata.width || 0,
        height: optMetadata.height || 0,
        category: 'gallery',
      });

      await mediaDoc.save();
      createdMediaIds.push(mediaDoc._id);
      uploadedMedia.push(mediaDoc);
    }

    // If MSP test mode is active, verify written files & DB records, then immediately clean up both
    if (req.isMspTest) {
      for (const filePath of createdFiles) {
        await fs.promises.access(filePath, fs.constants.R_OK);
        await fs.promises.unlink(filePath);
      }
      if (createdMediaIds.length > 0) {
        await Media.deleteMany({ _id: { $in: createdMediaIds } });
      }

      return res.status(200).json({
        success: true,
        status: 'healthy',
        mspTest: true,
        cleanedUp: true,
        durationMs: Date.now() - startTime,
        message: 'تست آپلود رسانه گالری، پردازش Sharp، ثبت دیتابیس و حذف آنی داده‌های تستی با موفقیت انجام شد.',
        stats: {
          count: uploadedMedia.length,
          batchOriginalSize,
          batchOptimizedSize,
        },
      });
    }

    const totalSavedBytes = Math.max(0, batchOriginalSize - batchOptimizedSize);
    const overallSavingsPercent =
      batchOriginalSize > 0
        ? Math.round((totalSavedBytes / batchOriginalSize) * 100)
        : 0;

    res.status(201).json({
      success: true,
      message: `${uploadedMedia.length} تصویر با موفقیت بهینه‌سازی و ذخیره شد.`,
      uploaded: uploadedMedia,
      stats: {
        count: uploadedMedia.length,
        batchOriginalSize,
        batchOptimizedSize,
        totalSavedBytes,
        overallSavingsPercent,
      },
    });
  } catch (error) {
    if (req.isMspTest) {
      for (const filePath of createdFiles) {
        try {
          if (fs.existsSync(filePath)) await fs.promises.unlink(filePath);
        } catch {}
      }
      if (createdMediaIds.length > 0) {
        try {
          await Media.deleteMany({ _id: { $in: createdMediaIds } });
        } catch {}
      }
    }
    console.error('Bulk upload error:', error);
    res.status(500).json({
      success: false,
      status: 'unhealthy',
      section: 'media_bulk_upload',
      message: error.message || 'خطا در بهینه‌سازی و آپلود دسته‌جمعی تصاویر.',
    });
  }
});

// -------------------------------------------------------------------
// 2. GET / (Protected Admin)
// List media items with pagination, search, and storage stats
// -------------------------------------------------------------------
router.get('/', protect, adminOnly, async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.max(1, parseInt(req.query.limit) || 24);
    const search = (req.query.search || '').trim();

    const query = {};
    if (search) {
      query.$or = [
        { originalName: { $regex: search, $options: 'i' } },
        { filename: { $regex: search, $options: 'i' } },
      ];
    }

    const total = await Media.countDocuments(query);
    const media = await Media.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    // Calculate overall stats across all media
    const allMediaStats = await Media.aggregate([
      {
        $group: {
          _id: null,
          totalImages: { $sum: 1 },
          totalOriginalBytes: { $sum: '$originalSize' },
          totalOptimizedBytes: { $sum: '$optimizedSize' },
        },
      },
    ]);

    let stats = {
      totalImages: 0,
      totalOriginalBytes: 0,
      totalOptimizedBytes: 0,
      totalSavedBytes: 0,
      overallSavingsPercent: 0,
    };

    if (allMediaStats.length > 0) {
      const s = allMediaStats[0];
      const saved = Math.max(0, s.totalOriginalBytes - s.totalOptimizedBytes);
      stats = {
        totalImages: s.totalImages,
        totalOriginalBytes: s.totalOriginalBytes,
        totalOptimizedBytes: s.totalOptimizedBytes,
        totalSavedBytes: saved,
        overallSavingsPercent:
          s.totalOriginalBytes > 0
            ? Math.round((saved / s.totalOriginalBytes) * 100)
            : 0,
      };
    }

    res.json({
      success: true,
      media,
      pagination: {
        total,
        page,
        pages: Math.ceil(total / limit) || 1,
        limit,
      },
      stats,
    });
  } catch (error) {
    console.error('Fetch media error:', error);
    res.status(500).json({ success: false, message: 'خطا در دریافت لیست تصاویر.' });
  }
});

// -------------------------------------------------------------------
// 3. DELETE /:id (Protected Admin)
// Delete individual media file and DB record
// -------------------------------------------------------------------
router.delete('/:id', protect, adminOnly, async (req, res) => {
  try {
    const media = await Media.findById(req.params.id);
    if (!media) {
      return res.status(404).json({ success: false, message: 'تصویر مورد نظر یافت نشد.' });
    }

    // Attempt to delete physical file if within uploads directory
    if (media.url && media.url.startsWith('/uploads/')) {
      const diskPath = path.join(publicDir, media.url);
      if (fs.existsSync(diskPath)) {
        try {
          fs.unlinkSync(diskPath);
        } catch (err) {
          console.warn('Could not delete physical file:', diskPath, err.message);
        }
      }
    }

    await Media.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'تصویر با موفقیت حذف شد.' });
  } catch (error) {
    console.error('Delete media error:', error);
    res.status(500).json({ success: false, message: 'خطا در حذف تصویر.' });
  }
});

// -------------------------------------------------------------------
// 4. POST /bulk-delete (Protected Admin)
// Delete multiple media files
// -------------------------------------------------------------------
router.post('/bulk-delete', protect, adminOnly, async (req, res) => {
  try {
    const { ids } = req.body;
    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ success: false, message: 'شناسه‌ای برای حذف انتخاب نشده است.' });
    }

    const items = await Media.find({ _id: { $in: ids } });
    for (const item of items) {
      if (item.url && item.url.startsWith('/uploads/')) {
        const diskPath = path.join(publicDir, item.url);
        if (fs.existsSync(diskPath)) {
          try {
            fs.unlinkSync(diskPath);
          } catch (err) {
            console.warn('Could not delete physical file:', diskPath);
          }
        }
      }
    }

    await Media.deleteMany({ _id: { $in: ids } });
    res.json({ success: true, message: `${items.length} تصویر با موفقیت حذف شد.` });
  } catch (error) {
    console.error('Bulk delete media error:', error);
    res.status(500).json({ success: false, message: 'خطا در حذف گروهی تصاویر.' });
  }
});

// -------------------------------------------------------------------
// 5. POST /optimize-existing (Protected Admin)
// Scans and optimizes all existing images on server / demo-assets
// -------------------------------------------------------------------
router.post('/optimize-existing', protect, adminOnly, async (req, res) => {
  try {
    const searchDirs = [
      path.join(publicDir, 'demo-assets'),
      path.join(publicDir, 'uploads', 'products'),
      path.join(publicDir, 'uploads', 'categories'),
    ];

    const imageExtensions = ['.jpg', '.jpeg', '.png', '.bmp', '.tiff'];
    const candidates = [];

    // Also include any loose image in server directory specifically
    const bsaPath = path.resolve(__dirname, '../BSA-1001.jpg');
    if (fs.existsSync(bsaPath)) {
      candidates.push(bsaPath);
    }

    function findImages(dir) {
      if (!fs.existsSync(dir)) return;
      const entries = fs.readdirSync(dir, { withFileTypes: true });
      for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          // Avoid node_modules or fonts
          if (!['node_modules', 'fonts', '.git', 'dist', 'temp'].includes(entry.name)) {
            findImages(fullPath);
          }
        } else if (entry.isFile()) {
          const ext = path.extname(entry.name).toLowerCase();
          if (imageExtensions.includes(ext)) {
            candidates.push(fullPath);
          }
        }
      }
    }

    for (const d of searchDirs) {
      findImages(d);
    }

    const results = [];
    let totalOriginal = 0;
    let totalOptimized = 0;

    for (const filePath of candidates) {
      const stat = fs.statSync(filePath);
      const originalSize = stat.size;
      const filenameBase = path.basename(filePath);

      // Check if already in Media DB
      const existingInDb = await Media.findOne({ originalName: filenameBase });
      if (existingInDb) continue;

      try {
        const fileBuffer = fs.readFileSync(filePath);
        const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e4)}`;
        const outputFilename = `opt-${path.basename(filePath, path.extname(filePath))}-${uniqueSuffix}.webp`;
        const outputPath = path.join(mediaUploadDir, outputFilename);

        const optimizedBuffer = await sharp(fileBuffer)
          .rotate()
          .resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true })
          .webp({ quality: 82, effort: 4 })
          .toBuffer();

        fs.writeFileSync(outputPath, optimizedBuffer);

        const optimizedSize = optimizedBuffer.length;
        const optMeta = await sharp(optimizedBuffer).metadata();
        const savingsPercent =
          originalSize > optimizedSize
            ? Math.round(((originalSize - optimizedSize) / originalSize) * 100)
            : 0;

        totalOriginal += originalSize;
        totalOptimized += optimizedSize;

        const mediaDoc = new Media({
          filename: outputFilename,
          originalName: filenameBase,
          url: `/uploads/media/${outputFilename}`,
          mimeType: 'image/webp',
          originalSize,
          optimizedSize,
          savingsPercent,
          width: optMeta.width || 0,
          height: optMeta.height || 0,
          category: 'existing_optimized',
        });

        await mediaDoc.save();
        results.push(mediaDoc);
      } catch (err) {
        console.warn(`Could not optimize image ${filePath}:`, err.message);
      }
    }

    const totalSaved = Math.max(0, totalOriginal - totalOptimized);
    const overallSavings =
      totalOriginal > 0 ? Math.round((totalSaved / totalOriginal) * 100) : 0;

    res.json({
      success: true,
      message:
        results.length > 0
          ? `تعداد ${results.length} تصویر موجود با موفقیت بهینه‌سازی و به فرمت WebP فشرده شد.`
          : 'تمامی تصاویر موجود از قبل بهینه‌سازی شده‌اند.',
      count: results.length,
      stats: {
        totalOriginalBytes: totalOriginal,
        totalOptimizedBytes: totalOptimized,
        totalSavedBytes: totalSaved,
        overallSavingsPercent: overallSavings,
      },
      items: results,
    });
  } catch (error) {
    console.error('Optimize existing images error:', error);
    res.status(500).json({ success: false, message: 'خطا در بهینه‌سازی تصاویر موجود سرور.' });
  }
});

export default router;
