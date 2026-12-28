import express from 'express';
import multer from 'multer';
import ExcelJS from 'exceljs';
import Product from '../models/Product.js';
import Category from '../models/Category.js';
import Brand from '../models/Brand.js';
import { protect, adminOnly } from '../middleware/auth.js';

const router = express.Router();

// Memory storage for Excel file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024 }, // 15MB
  fileFilter: (req, file, cb) => {
    const allowedTypes = [
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-excel',
      'text/csv',
      'application/csv',
      'application/octet-stream',
    ];
    const isExtensionValid = /\.(xlsx|xls|csv)$/i.test(file.originalname);
    if (allowedTypes.includes(file.mimetype) || isExtensionValid) {
      cb(null, true);
    } else {
      cb(new Error('فقط فایل‌های اکسل (.xlsx, .xls) یا CSV مجاز هستند.'), false);
    }
  },
});

// Helper: Convert Persian/Arabic digits to English digits and clean currency
function parseFaNumber(val) {
  if (val === undefined || val === null || val === '') return null;
  if (typeof val === 'number') return isNaN(val) ? null : val;

  let str = String(val).trim();
  // Persian digits
  str = str.replace(/[۰-۹]/g, (d) => String.fromCharCode(d.charCodeAt(0) - 1728));
  // Arabic digits
  str = str.replace(/[٠-٩]/g, (d) => String.fromCharCode(d.charCodeAt(0) - 1584));
  // Remove commas, currency text, spaces
  str = str.replace(/[,\u060C\s_]/g, '');
  str = str.replace(/(تومان|ریال|toman|rial)/gi, '');

  const num = Number(str);
  return isNaN(num) ? null : num;
}

// Helper: Parse boolean values
function parseFaBoolean(val) {
  if (val === undefined || val === null || val === '') return false;
  if (typeof val === 'boolean') return val;
  const str = String(val).trim().toLowerCase();
  return ['بله', 'دارد', 'هست', 'true', '1', 'yes', 'ok'].includes(str);
}

// Helper: Flexible key lookup for multi-language or different column labels
function getRowValue(row, keys) {
  const normalize = (s) => String(s || '').toLowerCase().replace(/[\s\(\)\*_\-:\u200c]+/g, '');
  
  for (const k of keys) {
    if (row[k] !== undefined && row[k] !== null && String(row[k]).trim() !== '') {
      return String(row[k]).trim();
    }
    // Try normalized match (ignoring spaces, parentheses, asterisks, half-spaces)
    const cleanKey = normalize(k);
    for (const actualKey of Object.keys(row)) {
      if (normalize(actualKey) === cleanKey) {
        if (row[actualKey] !== undefined && row[actualKey] !== null && String(row[actualKey]).trim() !== '') {
          return String(row[actualKey]).trim();
        }
      }
    }
  }
  return '';
}

// Helper: Slugify Persian/English strings
function generateSlug(text) {
  if (!text) return `p-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  const clean = text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\w\u0600-\u06FF-]+/g, '')
    .replace(/--+/g, '-')
    .replace(/^-+/, '')
    .replace(/-+$/, '');
  return clean || `p-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
}

// Helper: Normalize Persian characters, invisible spaces, and diacritics
export function normalizePersianText(str) {
  if (!str) return '';
  return String(str)
    .trim()
    .replace(/[\u200c\u200b\u200e\u200f]/g, ' ')
    .replace(/[ي]/g, 'ی')
    .replace(/[ك]/g, 'ک')
    .replace(/[ة]/g, 'ه')
    .replace(/[آأإ]/g, 'ا')
    .replace(/\s+/g, ' ')
    .trim();
}

// Canonical category definitions for beauty store
export const CANONICAL_CATEGORIES = [
  {
    patterns: [/محصولات\s*[آا]رایشی/i, /^[آا]رایشی?$/i, /^[آا]رایش$/i, /makeup/i],
    nameFa: 'محصولات آرایشی',
    nameEn: 'Makeup Products',
    slug: 'arayesh',
    icon: 'Sparkles',
    image: '/demo-assets/ca1-300x300.png',
  },
  {
    patterns: [/مراقبت\s*(از\s*)?پوست/i, /^پوست$/i, /skin\s*care/i],
    nameFa: 'مراقبت از پوست',
    nameEn: 'Skin Care',
    slug: 'skin-care',
    icon: 'Droplets',
    image: '/demo-assets/skin-care.png',
  },
  {
    patterns: [/مراقبت\s*(از\s*)?مو/i, /[آا]بزار\s*و\s*مراقبت\s*مو/i, /^مو$/i, /hair\s*care/i],
    nameFa: 'مراقبت از مو',
    nameEn: 'Hair Care',
    slug: 'hair-care',
    icon: 'Scissors',
    image: '/demo-assets/hair-care.png',
  },
  {
    patterns: [/عطر(\s*و\s*[آا]دکلن)?/i, /^[آا]دکلن$/i, /perfume/i, /fragrance/i],
    nameFa: 'عطر و ادکلن',
    nameEn: 'Perfume & Fragrance',
    slug: 'perfume',
    icon: 'Flower2',
    image: '/demo-assets/perfum.png',
  },
  {
    patterns: [/بهداشت\s*فردی/i, /^بهداشت$/i, /personal\s*care/i],
    nameFa: 'بهداشت فردی',
    nameEn: 'Personal Care',
    slug: 'personal-care',
    icon: 'ShieldCheck',
    image: '/demo-assets/cream.png',
  },
  {
    patterns: [/بهداشت\s*و\s*مراقبت\s*بدن/i, /مراقبت\s*(از\s*)?بدن/i, /^بدن$/i, /body\s*care/i],
    nameFa: 'بهداشت و مراقبت بدن',
    nameEn: 'Body Care',
    slug: 'body-care',
    icon: 'Heart',
    image: '/demo-assets/balm.png',
  },
  {
    patterns: [/[آا]بزار\s*[آا]رایشی?/i, /makeup\s*tools/i],
    nameFa: 'ابزار آرایشی',
    nameEn: 'Makeup Tools',
    slug: 'makeup-tools',
    icon: 'Brush',
    image: '/demo-assets/Blender.png',
  },
];

// Helper: Resolve category to canonical or DB existing category with clean slug
export function resolveCategory(rawCategoryName, rawCategorySlug, existingCategories = []) {
  const normName = normalizePersianText(rawCategoryName);
  const cleanSlug = rawCategorySlug ? String(rawCategorySlug).trim().toLowerCase() : '';

  // 1. Match existing in DB by slug
  if (cleanSlug) {
    const bySlug = existingCategories.find((c) => c.slug && c.slug.toLowerCase() === cleanSlug);
    if (bySlug) {
      return {
        nameFa: rawCategoryName || bySlug.nameFa,
        nameEn: bySlug.nameEn || '',
        slug: bySlug.slug,
        icon: bySlug.icon || 'Sparkles',
        image: bySlug.image || '/demo-assets/ca1-300x300.png',
      };
    }
  }

  // 2. Match existing in DB by normalized Persian name
  if (normName) {
    const byName = existingCategories.find(
      (c) => normalizePersianText(c.nameFa) === normName
    );
    if (byName) {
      return {
        nameFa: byName.nameFa,
        nameEn: byName.nameEn || '',
        slug: cleanSlug || byName.slug,
        icon: byName.icon || 'Sparkles',
        image: byName.image || '/demo-assets/ca1-300x300.png',
      };
    }
  }

  // 3. Match canonical list
  for (const canon of CANONICAL_CATEGORIES) {
    const nameMatch = normName && canon.patterns.some((p) => p.test(normName));
    const slugMatch = cleanSlug && (canon.slug === cleanSlug || canon.patterns.some((p) => p.test(cleanSlug)));
    if (nameMatch || slugMatch) {
      return {
        nameFa: rawCategoryName || canon.nameFa,
        nameEn: canon.nameEn,
        slug: cleanSlug || canon.slug,
        icon: canon.icon,
        image: canon.image,
      };
    }
  }

  // 4. Fallback for custom category
  const finalNameFa = rawCategoryName || 'محصولات آرایشی';
  const finalSlug = cleanSlug || generateSlug(finalNameFa);
  return {
    nameFa: finalNameFa,
    nameEn: '',
    slug: finalSlug,
    icon: 'Sparkles',
    image: '/demo-assets/ca1-300x300.png',
  };
}

// Master Helper: Build comprehensive search and filter conditions for a requested category
export async function getCategorySearchConditions(categoryInput, CategoryModel = Category) {
  if (!categoryInput) return null;
  const decoded = decodeURIComponent(String(categoryInput)).trim();
  const escaped = decoded.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const normInput = normalizePersianText(decoded);

  const matchingSlugs = new Set([decoded.toLowerCase()]);
  const matchingNames = new Set([decoded]);
  const regexConditions = [];

  // Query Category collection in DB
  try {
    const matchedCategoryDocs = await CategoryModel.find({
      $or: [
        { slug: decoded },
        { slug: new RegExp(`^${escaped}$`, 'i') },
        { nameFa: decoded },
        { nameFa: new RegExp(`^${escaped}$`, 'i') },
        { nameEn: new RegExp(`^${escaped}$`, 'i') },
      ],
    }).lean();

    for (const doc of matchedCategoryDocs) {
      if (doc.slug) matchingSlugs.add(doc.slug.toLowerCase());
      if (doc.nameFa) matchingNames.add(doc.nameFa);
      if (doc.nameEn) matchingNames.add(doc.nameEn);
      if (Array.isArray(doc.subcategories)) {
        for (const sub of doc.subcategories) {
          if (typeof sub === 'string') {
            matchingNames.add(sub);
          } else if (sub && typeof sub === 'object') {
            if (sub.nameFa) matchingNames.add(sub.nameFa);
            if (sub.slug) matchingSlugs.add(sub.slug.toLowerCase());
            if (Array.isArray(sub.items)) {
              for (const it of sub.items) matchingNames.add(it);
            }
          }
        }
      }
    }
  } catch (err) {
    console.error('Error querying category docs in getCategorySearchConditions:', err);
  }

  // Match CANONICAL_CATEGORIES
  for (const canon of CANONICAL_CATEGORIES) {
    const isCanonSlugMatch = decoded.toLowerCase() === canon.slug.toLowerCase();
    const isCanonPatternMatch =
      canon.patterns && canon.patterns.some((p) => p.test(decoded) || p.test(normInput));
    const isCanonNameMatch = canon.nameFa === decoded || normalizePersianText(canon.nameFa) === normInput;

    if (isCanonSlugMatch || isCanonPatternMatch || isCanonNameMatch) {
      matchingSlugs.add(canon.slug.toLowerCase());
      matchingNames.add(canon.nameFa);
      if (canon.nameEn) matchingNames.add(canon.nameEn);

      if (canon.slug === 'arayesh') {
        ['makeup', 'makeup-tools', 'آرایش', 'آرایشی', 'محصولات-آرایشی', 'لوازم-آرایشی', 'ارایش', 'ارایشی'].forEach((s) => matchingSlugs.add(s));
        ['محصولات آرایشی', 'آرایشی', 'آرایش', 'لوازم آرایشی', 'ابزار آرایشی', 'آرایش صورت', 'آرایش چشم', 'آرایش لب', 'رژ لب', 'ریمل', 'کرم پودر', 'کانسیلر', 'پنکیک', 'خط چشم'].forEach((n) => matchingNames.add(n));
        regexConditions.push(/[آا]رایش/i);
      } else if (canon.slug === 'skin-care') {
        ['skincare', 'skin', 'پوست', 'مراقبت-پوست', 'مراقبت-از-پوست'].forEach((s) => matchingSlugs.add(s));
        ['مراقبت از پوست', 'مراقبت پوست', 'پوست', 'Skin Care', 'ضد آفتاب', 'ضدآفتاب', 'آبرسان', 'کرم آبرسان', 'سرم صورت'].forEach((n) => matchingNames.add(n));
        regexConditions.push(/پوست|skin|ضد\s*[آا]فتاب|[آا]برسان/i);
      } else if (canon.slug === 'hair-care') {
        ['haircare', 'hair', 'مو', 'مراقبت-مو', 'مراقبت-از-مو'].forEach((s) => matchingSlugs.add(s));
        ['مراقبت از مو', 'مراقبت مو', 'مو', 'Hair Care', 'شامپو', 'ماسک مو', 'روغن آرگان'].forEach((n) => matchingNames.add(n));
        regexConditions.push(/مو(\s|$)|hair|شامپو/i);
      } else if (canon.slug === 'perfume') {
        ['fragrance', 'عطر', 'ادکلن', 'عطر-و-ادکلن'].forEach((s) => matchingSlugs.add(s));
        ['عطر و ادکلن', 'عطر', 'ادکلن', 'Perfume & Fragrance', 'Fragrance', 'Perfume', 'بادی اسپلش'].forEach((n) => matchingNames.add(n));
        regexConditions.push(/عطر|[آا]دکلن|perfume|fragrance/i);
      } else if (canon.slug === 'personal-care' || canon.slug === 'body-care') {
        ['personal-care', 'body-care', 'body', 'بهداشت-فردی', 'بهداشت-و-مراقبت-بدن', 'بهداشت', 'بدن'].forEach((s) => matchingSlugs.add(s));
        ['بهداشت فردی', 'بهداشت و مراقبت بدن', 'مراقبت از بدن', 'بدن', 'بهداشت', 'Personal Care', 'Body Care'].forEach((n) => matchingNames.add(n));
        regexConditions.push(/بهداشت|بدن|personal|body/i);
      } else if (canon.slug === 'makeup-tools') {
        ['makeup-tools', 'ابزار-آرایشی', 'ابزار'].forEach((s) => matchingSlugs.add(s));
        ['ابزار آرایشی', 'Makeup Tools', 'براش و پد', 'براش', 'پد'].forEach((n) => matchingNames.add(n));
        regexConditions.push(/ابزار|tools|براش|پد/i);
      }
    }
  }

  const orConditions = [
    { categorySlug: decoded },
    { categorySlug: new RegExp(`^${escaped}$`, 'i') },
    { category: decoded },
    { category: new RegExp(escaped, 'i') },
  ];

  if (matchingSlugs.size > 0) {
    orConditions.push({ categorySlug: { $in: Array.from(matchingSlugs) } });
  }

  if (matchingNames.size > 0) {
    orConditions.push({ category: { $in: Array.from(matchingNames) } });
    orConditions.push({ subcategory: { $in: Array.from(matchingNames) } });
  }

  for (const regex of regexConditions) {
    orConditions.push({ category: { $regex: regex } });
    orConditions.push({ categorySlug: { $regex: regex } });
    orConditions.push({ subcategory: { $regex: regex } });
  }

  return { $or: orConditions };
}

// Master Category and Brand Synchronizer from Product collection
export async function syncCategoriesAndBrandsFromProducts(trackedCategories = new Map(), trackedBrands = new Map()) {
  let categoriesCreated = 0;
  let categoriesUpdated = 0;

  try {
    const distinctProductsCats = await Product.aggregate([
      {
        $match: {
          category: { $exists: true, $nin: ['', null] },
        },
      },
      {
        $group: {
          _id: {
            category: { $trim: { input: '$category' } },
            categorySlug: { $trim: { input: '$categorySlug' } },
          },
          subcategories: { $addToSet: '$subcategory' },
          sampleImage: { $first: { $arrayElemAt: ['$images', 0] } },
          count: { $sum: 1 },
        },
      },
    ]);

    const existingCategoriesList = await Category.find();
    const categoryWorkMap = new Map();

    for (const item of distinctProductsCats) {
      const rawCat = item._id.category;
      const rawSlug = item._id.categorySlug;
      if (!rawCat && !rawSlug) continue;

      const resolved = resolveCategory(rawCat, rawSlug, existingCategoriesList);
      const key = resolved.slug.toLowerCase();

      const validSubcats = new Set(
        (item.subcategories || []).filter((s) => s && typeof s === 'string' && s.trim() !== '')
      );

      const preferredImage =
        resolved.image && !resolved.image.includes('cat-1.png')
          ? resolved.image
          : (item.sampleImage || resolved.image || '/demo-assets/ca1-300x300.png');

      categoryWorkMap.set(key, {
        nameFa: resolved.nameFa,
        nameEn: resolved.nameEn || '',
        slug: resolved.slug,
        icon: resolved.icon || 'Sparkles',
        image: preferredImage,
        subcategories: validSubcats,
        count: item.count || 0,
      });
    }

    // Merge any from current Excel batch
    for (const [key, data] of trackedCategories.entries()) {
      const lowerKey = key.toLowerCase();
      if (categoryWorkMap.has(lowerKey)) {
        const existing = categoryWorkMap.get(lowerKey);
        if (data.subcategories) {
          for (const sub of data.subcategories) {
            if (sub && sub.trim()) existing.subcategories.add(sub.trim());
          }
        }
        if (data.image && (!existing.image || existing.image.includes('cat-1.png'))) {
          existing.image = data.image;
        }
      } else {
        categoryWorkMap.set(lowerKey, {
          nameFa: data.nameFa,
          nameEn: data.nameEn || '',
          slug: data.slug,
          icon: data.icon || 'Sparkles',
          image: data.image || '/demo-assets/ca1-300x300.png',
          subcategories: new Set(data.subcategories || []),
          count: 0,
        });
      }
    }

    // Upsert categories in Category collection
    for (const [key, data] of categoryWorkMap.entries()) {
      const catSearchCond = await getCategorySearchConditions(data.slug || data.nameFa, Category);
      const accurateCount = await Product.countDocuments(
        catSearchCond || {
          $or: [
            { categorySlug: data.slug },
            { categorySlug: new RegExp(`^${data.slug}$`, 'i') },
            { category: data.nameFa },
          ],
        }
      );

      let catDoc = await Category.findOne({
        $or: [
          { slug: data.slug },
          { slug: new RegExp(`^${data.slug}$`, 'i') },
          { nameFa: data.nameFa },
        ],
      });

      if (catDoc) {
        catDoc.itemCount = accurateCount;
        if (!catDoc.slug) catDoc.slug = data.slug;
        if (data.nameEn && !catDoc.nameEn) catDoc.nameEn = data.nameEn;
        if ((!catDoc.image || catDoc.image.includes('cat-1.png')) && data.image) {
          catDoc.image = data.image;
        }

        // Merge subcategories
        if (data.subcategories && data.subcategories.size > 0) {
          const existingSubNames = new Set(
            (catDoc.subcategories || []).map((s) => normalizePersianText(s.nameFa))
          );
          for (const subName of data.subcategories) {
            if (!existingSubNames.has(normalizePersianText(subName))) {
              catDoc.subcategories.push({
                nameFa: subName,
                slug: generateSlug(subName),
                items: [],
              });
            }
          }
        }

        await catDoc.save();
        categoriesUpdated++;
      } else {
        const subcats = Array.from(data.subcategories).map((subName) => ({
          nameFa: subName,
          slug: generateSlug(subName),
          items: [],
        }));

        catDoc = new Category({
          nameFa: data.nameFa,
          nameEn: data.nameEn || '',
          slug: data.slug,
          icon: data.icon || 'Sparkles',
          image: data.image || '/demo-assets/ca1-300x300.png',
          itemCount: accurateCount,
          subcategories: subcats,
        });
        await catDoc.save();
        categoriesCreated++;
      }
    }

    // Sync remaining existing categories itemCount
    const allDbCats = await Category.find();
    for (const cat of allDbCats) {
      if (!categoryWorkMap.has((cat.slug || '').toLowerCase())) {
        const catCond = await getCategorySearchConditions(cat.slug || cat.nameFa, Category);
        const count = await Product.countDocuments(
          catCond || {
            $or: [
              { categorySlug: cat.slug },
              { category: cat.nameFa },
            ],
          }
        );
        if (cat.itemCount !== count) {
          cat.itemCount = count;
          await cat.save();
        }
      }
    }

    // Also sync Brands
    const distinctProductBrands = await Product.aggregate([
      {
        $match: {
          brand: { $exists: true, $nin: ['', null] },
        },
      },
      {
        $group: {
          _id: {
            brand: { $trim: { input: '$brand' } },
            brandSlug: { $trim: { input: '$brandSlug' } },
          },
          count: { $sum: 1 },
        },
      },
    ]);

    for (const item of distinctProductBrands) {
      const brandName = item._id.brand;
      let brandSlug = item._id.brandSlug || generateSlug(brandName);
      const count = item.count || 0;

      let brandDoc = await Brand.findOne({
        $or: [
          { slug: brandSlug },
          { nameFa: brandName },
        ],
      });

      if (brandDoc) {
        brandDoc.productCount = count;
        await brandDoc.save();
      } else {
        brandDoc = new Brand({
          nameFa: brandName,
          nameEn: brandName,
          slug: brandSlug,
          productCount: count,
        });
        await brandDoc.save();
      }
    }
  } catch (syncErr) {
    console.error('Error in syncCategoriesAndBrandsFromProducts:', syncErr);
  }

  return {
    categoriesCreated,
    categoriesUpdated,
    totalCategories: await Category.countDocuments(),
  };
}

// -------------------------------------------------------------
// 1. GET /excel-template
// Download formatted Excel sample template for products
// -------------------------------------------------------------
router.get('/excel-template', protect, adminOnly, async (req, res) => {
  try {
    const templateData = [
      {
        'نام محصول (فارسی)*': 'رژ لب مات و مخملی سلورا بیوتی',
        'نام انگلیسی': 'Selura Velvet Matte Lipstick',
        'شناسه یکتا (اسلاگ)': 'selura-velvet-matte-lipstick',
        'دسته‌بندی': 'آرایشی',
        'اسلاگ دسته‌بندی': 'arayesh',
        'زیردسته': 'آرایش لب',
        'برند': 'سلورا بیوتی',
        'قیمت اصلی (تومان)*': 185000,
        'قیمت حراج (تومان)': 149000,
        'موجودی انبار': 25,
        'کد کالا (SKU)': 'SLR-LIP-01',
        'آدرس تصویر': '/demo-assets/p-1.png',
        'توضیحات': 'دارای بافت سبک و مخملی با ماندگاری ۲۴ ساعته و ویتامین E بدون ایجاد خشکی لب.',
        'شگفت‌انگیز (بله/خیر)': 'بله',
        'پرفروش (بله/خیر)': 'بله',
        'ویژه (بله/خیر)': 'خیر',
      },
      {
        'نام محصول (فارسی)*': 'کرم پودر مات با پوشانندگی بالا',
        'نام انگلیسی': 'High Coverage Matte Foundation',
        'شناسه یکتا (اسلاگ)': 'high-coverage-matte-foundation',
        'دسته‌بندی': 'آرایشی',
        'اسلاگ دسته‌بندی': 'arayesh',
        'زیردسته': 'آرایش صورت',
        'برند': 'سلورا بیوتی',
        'قیمت اصلی (تومان)*': 340000,
        'قیمت حراج (تومان)': 290000,
        'موجودی انبار': 15,
        'کد کالا (SKU)': 'SLR-FND-02',
        'آدرس تصویر': '/demo-assets/p-2.png',
        'توضیحات': 'مناسب برای انواع پوست به ویژه چرب و مختلط با فینیش کاملاً مات و کنترل کننده چربی.',
        'شگفت‌انگیز (بله/خیر)': 'خیر',
        'پرفروش (بله/خیر)': 'بله',
        'ویژه (بله/خیر)': 'بله',
      },
      {
        'نام محصول (فارسی)*': 'سرم آبرسان عمیق هیالورونیک اسید',
        'نام انگلیسی': 'Hyaluronic Acid Deep Hydrating Serum',
        'شناسه یکتا (اسلاگ)': 'hyaluronic-acid-hydrating-serum',
        'دسته‌بندی': 'مراقبت پوست',
        'اسلاگ دسته‌بندی': 'skin-care',
        'زیردسته': 'مرطوب‌کننده و آبرسان',
        'برند': 'سلورا بیوتی',
        'قیمت اصلی (تومان)*': 220000,
        'قیمت حراج (تومان)': 0,
        'موجودی انبار': 40,
        'کد کالا (SKU)': 'SLR-SRM-03',
        'آدرس تصویر': '/demo-assets/p-3.png',
        'توضیحات': 'آبرسانی عمیق لایه‌های پوستی همراه با بازسازی الاستیسیته و شفافیت پوست.',
        'شگفت‌انگیز (بله/خیر)': 'خیر',
        'پرفروش (بله/خیر)': 'خیر',
        'ویژه (بله/خیر)': 'خیر',
      },
    ];

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('محصولات', { views: [{ rightToLeft: true }] });

    worksheet.columns = [
      { header: 'نام محصول (فارسی)*', key: 'نام محصول (فارسی)*', width: 35 },
      { header: 'نام انگلیسی', key: 'نام انگلیسی', width: 32 },
      { header: 'شناسه یکتا (اسلاگ)', key: 'شناسه یکتا (اسلاگ)', width: 30 },
      { header: 'دسته‌بندی', key: 'دسته‌بندی', width: 16 },
      { header: 'اسلاگ دسته‌بندی', key: 'اسلاگ دسته‌بندی', width: 18 },
      { header: 'زیردسته', key: 'زیردسته', width: 18 },
      { header: 'برند', key: 'برند', width: 18 },
      { header: 'قیمت اصلی (تومان)*', key: 'قیمت اصلی (تومان)*', width: 18 },
      { header: 'قیمت حراج (تومان)', key: 'قیمت حراج (تومان)', width: 18 },
      { header: 'موجودی انبار', key: 'موجودی انبار', width: 14 },
      { header: 'کد کالا (SKU)', key: 'کد کالا (SKU)', width: 16 },
      { header: 'آدرس تصویر', key: 'آدرس تصویر', width: 25 },
      { header: 'توضیحات', key: 'توضیحات', width: 50 },
      { header: 'شگفت‌انگیز (بله/خیر)', key: 'شگفت‌انگیز (بله/خیر)', width: 20 },
      { header: 'پرفروش (بله/خیر)', key: 'پرفروش (بله/خیر)', width: 18 },
      { header: 'ویژه (بله/خیر)', key: 'ویژه (بله/خیر)', width: 16 },
    ];

    templateData.forEach((row) => {
      worksheet.addRow(row);
    });

    const buffer = await workbook.xlsx.writeBuffer();

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename="products_template.xlsx"');
    return res.send(Buffer.from(buffer));
  } catch (error) {
    console.error('Error generating Excel template:', error);
    res.status(500).json({ success: false, message: 'خطا در ایجاد قالب اکسل.' });
  }
});

// -------------------------------------------------------------
// 2. GET /export-excel
// Export all current store products to an Excel file
// -------------------------------------------------------------
router.get('/export-excel', protect, adminOnly, async (req, res) => {
  try {
    const products = await Product.find().sort({ createdAt: -1 });

    const exportRows = products.map((p) => ({
      'نام محصول (فارسی)*': p.nameFa || '',
      'نام انگلیسی': p.nameEn || '',
      'شناسه یکتا (اسلاگ)': p.slug || '',
      'دسته‌بندی': p.category || 'آرایشی',
      'اسلاگ دسته‌بندی': p.categorySlug || 'arayesh',
      'زیردسته': p.subcategory || '',
      'برند': p.brand || 'سلورا بیوتی',
      'قیمت اصلی (تومان)*': p.price || 0,
      'قیمت حراج (تومان)': p.salePrice || 0,
      'موجودی انبار': p.stock ?? 10,
      'کد کالا (SKU)': p.sku || '',
      'آدرس تصویر': (p.images && p.images.length > 0) ? p.images.join(' , ') : '/demo-assets/p-1.png',
      'توضیحات': p.description || '',
      'شگفت‌انگیز (بله/خیر)': p.isAmazingOffer ? 'بله' : 'خیر',
      'پرفروش (بله/خیر)': p.isBestSeller ? 'بله' : 'خیر',
      'ویژه (بله/خیر)': p.isFeatured ? 'بله' : 'خیر',
    }));

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('محصولات', { views: [{ rightToLeft: true }] });

    worksheet.columns = [
      { header: 'نام محصول (فارسی)*', key: 'نام محصول (فارسی)*', width: 35 },
      { header: 'نام انگلیسی', key: 'نام انگلیسی', width: 32 },
      { header: 'شناسه یکتا (اسلاگ)', key: 'شناسه یکتا (اسلاگ)', width: 30 },
      { header: 'دسته‌بندی', key: 'دسته‌بندی', width: 16 },
      { header: 'اسلاگ دسته‌بندی', key: 'اسلاگ دسته‌بندی', width: 18 },
      { header: 'زیردسته', key: 'زیردسته', width: 18 },
      { header: 'برند', key: 'برند', width: 18 },
      { header: 'قیمت اصلی (تومان)*', key: 'قیمت اصلی (تومان)*', width: 18 },
      { header: 'قیمت حراج (تومان)', key: 'قیمت حراج (تومان)', width: 18 },
      { header: 'موجودی انبار', key: 'موجودی انبار', width: 14 },
      { header: 'کد کالا (SKU)', key: 'کد کالا (SKU)', width: 16 },
      { header: 'آدرس تصویر', key: 'آدرس تصویر', width: 35 },
      { header: 'توضیحات', key: 'توضیحات', width: 50 },
      { header: 'شگفت‌انگیز (بله/خیر)', key: 'شگفت‌انگیز (بله/خیر)', width: 20 },
      { header: 'پرفروش (بله/خیر)', key: 'پرفروش (بله/خیر)', width: 18 },
      { header: 'ویژه (بله/خیر)', key: 'ویژه (بله/خیر)', width: 16 },
    ];

    exportRows.forEach((row) => {
      worksheet.addRow(row);
    });

    const buffer = await workbook.xlsx.writeBuffer();

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="products_export_${Date.now()}.xlsx"`);
    return res.send(Buffer.from(buffer));
  } catch (error) {
    console.error('Error exporting products to Excel:', error);
    res.status(500).json({ success: false, message: 'خطا در خروجی اکسل محصولات.' });
  }
});

// -------------------------------------------------------------
// 3. POST /import-excel
// Bulk import/upsert products from an uploaded Excel / CSV file
// -------------------------------------------------------------
router.post('/import-excel', protect, adminOnly, upload.single('file'), async (req, res) => {
  try {
    if (!req.file || !req.file.buffer) {
      return res.status(400).json({ success: false, message: 'لطفاً فایل اکسل معتبر انتخاب کنید.' });
    }

    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(req.file.buffer);
    const worksheet = workbook.worksheets[0];
    if (!worksheet) {
      return res.status(400).json({ success: false, message: 'فایل اکسل خالی است یا هیچ شیت فعالی ندارد.' });
    }

    const headers = [];
    const headerRow = worksheet.getRow(1);
    headerRow.eachCell({ includeEmpty: true }, (cell, colNumber) => {
      let val = cell.value;
      if (val && typeof val === 'object') {
        if (val.text !== undefined) val = val.text;
        else if (val.result !== undefined) val = val.result;
        else if (Array.isArray(val.richText)) val = val.richText.map((t) => t.text).join('');
      }
      headers[colNumber] = val ? String(val).trim() : `Col_${colNumber}`;
    });

    const rawRows = [];
    worksheet.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return; // Skip header row
      const rowObj = {};
      let hasData = false;
      row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
        const header = headers[colNumber];
        if (header) {
          let val = cell.value;
          if (val && typeof val === 'object') {
            if (val.text !== undefined) val = val.text;
            else if (val.result !== undefined) val = val.result;
            else if (Array.isArray(val.richText)) val = val.richText.map((t) => t.text).join('');
          }
          const strVal = val !== undefined && val !== null ? String(val).trim() : '';
          rowObj[header] = strVal;
          if (strVal !== '') hasData = true;
        }
      });
      if (hasData) {
        rawRows.push(rowObj);
      }
    });

    if (!rawRows || rawRows.length === 0) {
      return res.status(400).json({ success: false, message: 'هیچ ردیفی در فایل اکسل یافت نشد.' });
    }

    const existingCategoriesList = await Category.find();
    const trackedCategories = new Map();
    const trackedBrands = new Map();

    const stats = {
      totalRows: rawRows.length,
      created: 0,
      updated: 0,
      failed: 0,
      categoriesCreated: 0,
      categoriesUpdated: 0,
      errors: [],
    };

    for (let i = 0; i < rawRows.length; i++) {
      const row = rawRows[i];
      const rowNum = i + 2; // Row 1 is header

      // Extract and normalize fields
      const nameFa = getRowValue(row, [
        'نام محصول (فارسی)*',
        'نام محصول (فارسی)',
        'نام محصول',
        'نام فارسی',
        'نام',
        'nameFa',
        'name',
        'title',
      ]);

      const nameEn = getRowValue(row, ['نام انگلیسی', 'نام محصول (انگلیسی)', 'nameEn', 'englishName']);
      const rawSlug = getRowValue(row, ['شناسه یکتا (اسلاگ)', 'اسلاگ', 'شناسه یکتا', 'slug']);
      const rawCategory = getRowValue(row, [
        'دسته‌بندی*',
        'دسته‌بندی',
        'دسته بندی',
        'دسته‌بندی اصلی',
        'دسته اصلی',
        'دسته',
        'گروه کالا',
        'گروه محصول',
        'category',
        'categoryName',
      ]);
      const rawCategorySlug = getRowValue(row, [
        'اسلاگ دسته‌بندی',
        'اسلاگ دسته',
        'شناسه دسته‌بندی',
        'شناسه دسته',
        'categorySlug',
        'catSlug',
      ]);
      const rawSubcategory = getRowValue(row, [
        'زیردسته',
        'زیر دسته‌بندی',
        'زیردسته بندی',
        'زیر دسته',
        'زیرگروه',
        'subcategory',
        'subCategory',
      ]);

      const resolvedCat = resolveCategory(rawCategory, rawCategorySlug, existingCategoriesList);
      const category = resolvedCat.nameFa;
      const categorySlug = resolvedCat.slug;
      const subcategory = rawSubcategory ? rawSubcategory.trim() : '';

      const brand = getRowValue(row, ['برند', 'مارک', 'brand']) || 'سلورا بیوتی';
      const brandSlug =
        getRowValue(row, ['اسلاگ برند', 'brandSlug']) || generateSlug(brand) || 'selura-beauty';

      const rawPrice = getRowValue(row, [
        'قیمت اصلی (تومان)*',
        'قیمت اصلی (تومان)',
        'قیمت اصلی',
        'قیمت (تومان)*',
        'قیمت (تومان)',
        'قیمت',
        'price',
        'قیمت فروش',
        'قیمت نهایی',
      ]);
      const rawSalePrice = getRowValue(row, [
        'قیمت حراج (تومان)',
        'قیمت حراج',
        'قیمت تخفیف (تومان)',
        'قیمت تخفیف',
        'قیمت با تخفیف',
        'قیمت تخفیف‌خورده (تومان)',
        'قیمت تخفیف خورده',
        'قیمت شگفت‌انگیز',
        'salePrice',
      ]);
      const rawStock = getRowValue(row, [
        'موجودی انبار',
        'موجودی (عدد)',
        'موجودی انبار (تعداد)',
        'موجودی',
        'تعداد',
        'انبار',
        'stock',
        'stockCount',
      ]);
      const sku = getRowValue(row, [
        'کد کالا (SKU)',
        'شناسه کالا (SKU)',
        'کد کالا',
        'شناسه کالا',
        'شناسه محصول',
        'شناسه',
        'sku',
      ]);
      const descMain = getRowValue(row, [
        'توضیحات کامل محصول',
        'توضیحات محصول',
        'توضیحات',
        'توضیح محصول',
        'description',
        'desc',
      ]);
      const features = getRowValue(row, ['ویژگی‌های کلیدی', 'ویژگی ها', 'ویژگی‌ها', 'features']);
      const description = descMain && features ? `${descMain}\n\nویژگی‌ها:\n${features}` : (descMain || features || '');

      const rawImages = getRowValue(row, ['آدرس تصویر', 'تصویر', 'عکس', 'تصاویر', 'images', 'image', 'imageUrl']);

      const isAmazingOffer = parseFaBoolean(
        getRowValue(row, ['شگفت‌انگیز (بله/خیر)', 'شگفت‌انگیز', 'پیشنهاد شگفت‌انگیز', 'isAmazingOffer'])
      );
      const isBestSeller = parseFaBoolean(
        getRowValue(row, ['پرفروش (بله/خیر)', 'پرفروش', 'isBestSeller'])
      );
      const isFeatured = parseFaBoolean(
        getRowValue(row, ['ویژه (بله/خیر)', 'ویژه', 'محصول ویژه', 'isFeatured'])
      );

      // Validation
      if (!nameFa) {
        stats.failed++;
        stats.errors.push({ row: rowNum, name: 'نامشخص', reason: 'نام محصول الزامی است.' });
        continue;
      }

      const price = parseFaNumber(rawPrice);
      if (price === null || price <= 0) {
        stats.failed++;
        stats.errors.push({ row: rowNum, name: nameFa, reason: 'قیمت اصلی محصول نامعتبر است.' });
        continue;
      }

      const salePrice = parseFaNumber(rawSalePrice);
      const validSalePrice = salePrice && salePrice > 0 && salePrice < price ? salePrice : null;
      const discountPercent = validSalePrice ? Math.round(((price - validSalePrice) / price) * 100) : 0;

      const parsedStock = parseFaNumber(rawStock);
      const stock = parsedStock !== null && parsedStock >= 0 ? parsedStock : 10;
      const inStock = stock > 0;

      // Parse images (Main Image + Gallery 1-10 + rawImages)
      const collectedImages = [];
      const mainImg = getRowValue(row, [
        'عکس اصلی (Main Image)',
        'عکس اصلی',
        'تصویر اصلی',
        'عکس اصلی (آدرس یا نام فایل)',
        'mainImage',
      ]);
      if (mainImg) collectedImages.push(mainImg);

      for (let g = 1; g <= 10; g++) {
        const galImg = getRowValue(row, [
          `عکس گالری ${g}`,
          `عکس گالری${g}`,
          `تصویر گالری ${g}`,
          `گالری ${g}`,
          `gallery${g}`,
          `image${g}`,
        ]);
        if (galImg) collectedImages.push(galImg);
      }

      if (rawImages) {
        const splitUrls = rawImages
          .split(/[,;\n]+/)
          .map((u) => u.trim())
          .filter(Boolean);
        collectedImages.push(...splitUrls);
      }

      const normalizedImages = collectedImages
        .map((img) => {
          img = String(img || '').trim();
          if (!img) return '';
          if (img.startsWith('http://') || img.startsWith('https://') || img.startsWith('/')) {
            return img;
          }
          return `/uploads/products/${img}`;
        })
        .filter(Boolean);

      let images = Array.from(new Set(normalizedImages));

      if (images.length === 0) {
        images = ['/demo-assets/p-1.png'];
      }

      // Track categories and subcategories for post-import creation/sync
      if (!trackedCategories.has(categorySlug)) {
        trackedCategories.set(categorySlug, {
          nameFa: category,
          nameEn: resolvedCat.nameEn || '',
          slug: categorySlug,
          icon: resolvedCat.icon || 'Sparkles',
          image: resolvedCat.image && !resolvedCat.image.includes('cat-1.png') ? resolvedCat.image : (images[0] || '/demo-assets/ca1-300x300.png'),
          subcategories: new Set(),
        });
      }
      if (subcategory) {
        trackedCategories.get(categorySlug).subcategories.add(subcategory);
      }

      // Track brand
      if (!trackedBrands.has(brandSlug)) {
        trackedBrands.set(brandSlug, {
          nameFa: brand,
          slug: brandSlug,
        });
      }

      // Determine slug & Search for existing product (by slug or exact nameFa)
      const targetSlug = rawSlug ? generateSlug(rawSlug) : generateSlug(nameEn || nameFa);

      try {
        let existingProduct = null;
        if (rawSlug) {
          existingProduct = await Product.findOne({ slug: targetSlug });
        }
        if (!existingProduct) {
          existingProduct = await Product.findOne({ nameFa: nameFa.trim() });
        }

        if (existingProduct) {
          // Update existing
          existingProduct.nameFa = nameFa;
          if (nameEn) existingProduct.nameEn = nameEn;
          existingProduct.category = category;
          existingProduct.categorySlug = categorySlug;
          if (subcategory) existingProduct.subcategory = subcategory;
          existingProduct.brand = brand;
          existingProduct.brandSlug = brandSlug;
          existingProduct.price = price;
          existingProduct.salePrice = validSalePrice;
          existingProduct.discountPercent = discountPercent;
          existingProduct.stock = stock;
          existingProduct.stockCount = stock;
          existingProduct.inStock = inStock;
          if (sku) existingProduct.sku = sku;
          if (description) existingProduct.description = description;
          if (rawImages) existingProduct.images = images;
          existingProduct.isAmazingOffer = isAmazingOffer;
          existingProduct.isBestSeller = isBestSeller;
          existingProduct.isFeatured = isFeatured;

          await existingProduct.save();
          stats.updated++;
        } else {
          // Unique slug verification
          let finalSlug = targetSlug;
          const slugExists = await Product.findOne({ slug: finalSlug });
          if (slugExists) {
            finalSlug = `${finalSlug}-${Date.now().toString().slice(-4)}`;
          }

          const newProduct = new Product({
            nameFa,
            nameEn: nameEn || '',
            slug: finalSlug,
            category,
            categorySlug,
            subcategory: subcategory || undefined,
            brand,
            brandSlug,
            price,
            salePrice: validSalePrice,
            discountPercent,
            stock,
            stockCount: stock,
            inStock,
            sku: sku || `SKU-${Date.now().toString().slice(-6)}`,
            images,
            description: description || '',
            isAmazingOffer,
            isBestSeller,
            isFeatured,
          });

          await newProduct.save();
          stats.created++;
        }
      } catch (rowError) {
        console.error(`Error processing row ${rowNum}:`, rowError);
        stats.failed++;
        stats.errors.push({ row: rowNum, name: nameFa, reason: rowError.message || 'خطای پایگاه داده' });
      }
    }

    // Post-import: Synchronize and create categories & brands in database
    const syncResult = await syncCategoriesAndBrandsFromProducts(trackedCategories, trackedBrands);
    stats.categoriesCreated = syncResult.categoriesCreated;
    stats.categoriesUpdated = syncResult.categoriesUpdated;
    stats.totalCategories = syncResult.totalCategories;

    const message = `عملیات بارگذاری اکسل پایان یافت. ${stats.created} محصول جدید افزوده شد، ${stats.updated} محصول به‌روزرسانی شد و ${syncResult.categoriesCreated} دسته‌بندی جدید ثبت گردید.${
      stats.failed > 0 ? ` (${stats.failed} ردیف با خطا مواجه شد)` : ''
    }`;

    return res.json({
      success: true,
      message,
      stats,
    });
  } catch (error) {
    console.error('Error importing Excel:', error);
    return res.status(500).json({ success: false, message: error.message || 'خطا در پردازش فایل اکسل.' });
  }
});

// -------------------------------------------------------------
// 4. POST /delete-all & DELETE /delete-all
// Bulk Delete All Products with security code
// -------------------------------------------------------------
router.post('/delete-all', protect, adminOnly, async (req, res) => {
  try {
    const { securityCode, password } = req.body;
    const providedCode = String(securityCode || password || '').trim();
    const expectedCode = String(process.env.DELETE_ALL_SECRET || '662607015').trim();

    if (providedCode !== expectedCode) {
      return res.status(403).json({
        success: false,
        message: 'رمز عبور امنیتی اشتباه است. عملیات لغو شد.',
      });
    }

    const result = await Product.deleteMany({});
    await Category.updateMany({}, { itemCount: 0 });
    await Brand.updateMany({}, { productCount: 0 });
    return res.json({
      success: true,
      message: `تمامی محصولات با موفقیت حذف شدند (تعداد: ${result.deletedCount || 0} محصول).`,
      deletedCount: result.deletedCount || 0,
    });
  } catch (error) {
    console.error('Error deleting all products:', error);
    return res.status(500).json({ success: false, message: error.message || 'خطا در حذف همگانی محصولات.' });
  }
});

router.delete('/delete-all', protect, adminOnly, async (req, res) => {
  try {
    const { securityCode, password } = req.body;
    const providedCode = String(securityCode || password || req.headers['x-security-code'] || '').trim();
    const expectedCode = String(process.env.DELETE_ALL_SECRET || '662607015').trim();

    if (providedCode !== expectedCode) {
      return res.status(403).json({
        success: false,
        message: 'رمز عبور امنیتی اشتباه است. عملیات لغو شد.',
      });
    }

    const result = await Product.deleteMany({});
    await Category.updateMany({}, { itemCount: 0 });
    await Brand.updateMany({}, { productCount: 0 });
    return res.json({
      success: true,
      message: `تمامی محصولات با موفقیت حذف شدند (تعداد: ${result.deletedCount || 0} محصول).`,
      deletedCount: result.deletedCount || 0,
    });
  } catch (error) {
    console.error('Error deleting all products:', error);
    return res.status(500).json({ success: false, message: error.message || 'خطا در حذف همگانی محصولات.' });
  }
});

// -------------------------------------------------------------
// 5. POST /sync-categories
// Manually rebuild and synchronize categories & brands from all existing products
// -------------------------------------------------------------
router.post('/sync-categories', protect, adminOnly, async (req, res) => {
  try {
    const result = await syncCategoriesAndBrandsFromProducts();
    return res.json({
      success: true,
      message: `همگام‌سازی دسته‌بندی‌ها با موفقیت انجام شد (${result.categoriesCreated} دسته جدید ایجاد شد، ${result.categoriesUpdated} دسته به‌روزرسانی شد).`,
      ...result,
    });
  } catch (error) {
    console.error('Error syncing categories:', error);
    return res.status(500).json({ success: false, message: error.message || 'خطا در همگام‌سازی دسته‌بندی‌ها.' });
  }
});

export default router;
