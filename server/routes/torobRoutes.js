import express from 'express';
import mongoose from 'mongoose';
import Product from '../models/Product.js';
import Setting from '../models/Setting.js';

const router = express.Router();

const PER_PAGE = 100;

async function resolveSiteUrl(req) {
  if (process.env.SITE_URL) {
    return process.env.SITE_URL.replace(/\/+$/, '');
  }
  try {
    const setting = await Setting.findOne().lean();
    if (setting?.siteUrl && setting.siteUrl.startsWith('http')) {
      return setting.siteUrl.replace(/\/+$/, '');
    }
  } catch {
    // fallback
  }
  const protocol = req.headers['x-forwarded-proto'] || req.protocol || 'https';
  const host = req.get('host') || 'selurabeauty.ir';
  return `${protocol}://${host}`;
}

function toAbsoluteUrl(baseUrl, url) {
  if (!url) return '';
  if (/^https?:\/\//i.test(url)) return url;
  return `${baseUrl}${url.startsWith('/') ? '' : '/'}${url}`;
}

function formatTorobProduct(product, baseUrl) {
  const stockQty =
    product.stock !== undefined
      ? Number(product.stock)
      : product.stockCount !== undefined
        ? Number(product.stockCount)
        : 10;
  const isInStock = product.inStock !== false && stockQty > 0;

  const basePrice = Math.max(0, Math.round(Number(product.price || 0)));
  const salePrice =
    product.salePrice !== undefined && product.salePrice !== null && Number(product.salePrice) > 0
      ? Math.round(Number(product.salePrice))
      : 0;

  const hasDiscount = salePrice > 0 && salePrice < basePrice;
  const currentPrice = hasDiscount ? salePrice : basePrice;
  const oldPrice = hasDiscount ? basePrice : 0;

  const imageLinks = Array.isArray(product.images)
    ? product.images.filter(Boolean).map((img) => toAbsoluteUrl(baseUrl, img))
    : [];

  const spec = {};
  if (product.brand) spec['برند'] = product.brand;
  if (product.volume) spec['حجم'] = product.volume;
  if (product.sku) spec['کد کالا'] = product.sku;
  if (Array.isArray(product.attributes)) {
    for (const attr of product.attributes) {
      if (attr?.name && attr?.value) {
        spec[String(attr.name).trim()] = String(attr.value).trim();
      }
    }
  }

  const cleanDesc = (product.description || '')
    .replace(/<[^>]*>?/gm, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 300);

  return {
    title: product.nameFa || '',
    subtitle: product.nameEn || '',
    page_unique: String(product._id),
    current_price: currentPrice,
    old_price: oldPrice,
    availability: isInStock ? 'instock' : 'outofstock',
    category_name: product.category || 'لوازم آرایشی و بهداشتی',
    image_link: imageLinks[0] || `${baseUrl}/demo-assets/logo.png`,
    image_links: imageLinks,
    page_url: `${baseUrl}/product/${encodeURIComponent(product.slug)}`,
    short_desc: cleanDesc,
    spec,
    date_added: product.createdAt ? new Date(product.createdAt).toISOString() : undefined,
    date_updated: product.updatedAt ? new Date(product.updatedAt).toISOString() : undefined,
  };
}

/**
 * Official Torob Products API (Supports both GET and POST)
 * Endpoints:
 *   GET/POST /api/torob/products
 *   GET/POST /torob/products
 *
 * Query / Body params:
 *   - page (1-based, 100 items per page)
 *   - sort ('date_added_desc' | 'date_updated_desc')
 *   - page_unique (optional: single product lookup by _id or slug)
 *   - page_url (optional: single product lookup by URL)
 */
async function handleTorobProducts(req, res) {
  try {
    const baseUrl = await resolveSiteUrl(req);
    const params = { ...(req.query || {}), ...(req.body || {}) };

    const pageUnique = params.page_unique ? String(params.page_unique).trim() : '';
    const pageUrl = params.page_url ? String(params.page_url).trim() : '';

    // 1. Single-product lookup by page_unique or page_url (Torob quick sync)
    if (pageUnique || pageUrl) {
      const orConditions = [];

      if (pageUnique) {
        if (mongoose.Types.ObjectId.isValid(pageUnique)) {
          orConditions.push({ _id: pageUnique });
        }
        orConditions.push({ slug: pageUnique });
      }

      if (pageUrl) {
        const match = pageUrl.match(/\/product\/([^/?#]+)/i);
        if (match && match[1]) {
          orConditions.push({ slug: decodeURIComponent(match[1]) });
        }
      }

      const found = orConditions.length
        ? await Product.find({ $or: orConditions }).lean()
        : [];

      const products = found.map((p) => formatTorobProduct(p, baseUrl));

      return res.json({
        count: products.length,
        max_pages: products.length > 0 ? 1 : 0,
        products,
      });
    }

    // 2. Paginated full catalog response
    const page = Math.max(1, parseInt(params.page, 10) || 1);
    const sortParam = String(params.sort || 'date_updated_desc').toLowerCase();
    const sortObj =
      sortParam === 'date_added_desc'
        ? { createdAt: -1, _id: -1 }
        : { updatedAt: -1, _id: -1 };

    const [totalCount, items] = await Promise.all([
      Product.countDocuments({}),
      Product.find({})
        .sort(sortObj)
        .skip((page - 1) * PER_PAGE)
        .limit(PER_PAGE)
        .lean(),
    ]);

    const maxPages = Math.max(1, Math.ceil(totalCount / PER_PAGE));
    const products = items.map((p) => formatTorobProduct(p, baseUrl));

    res.setHeader('Cache-Control', 'public, max-age=120');
    return res.json({
      count: totalCount,
      max_pages: maxPages,
      products,
    });
  } catch (error) {
    console.error('Torob Products API error:', error);
    return res.status(500).json({
      count: 0,
      max_pages: 0,
      products: [],
      error: 'Internal server error',
    });
  }
}

router.get('/products', handleTorobProducts);
router.post('/products', handleTorobProducts);

export default router;
