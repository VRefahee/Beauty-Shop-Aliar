import express from 'express';
import Product from '../models/Product.js';
import Category from '../models/Category.js';
import Brand from '../models/Brand.js';
import Setting from '../models/Setting.js';

const router = express.Router();

/**
 * Helper to escape special XML characters
 */
function escapeXml(unsafe) {
  if (!unsafe) return '';
  return String(unsafe)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Determine the base site URL
 */
async function getBaseUrl(req) {
  if (process.env.SITE_URL) {
    return process.env.SITE_URL.replace(/\/+$/, '');
  }
  try {
    const setting = await Setting.findOne();
    if (setting?.siteUrl && setting.siteUrl.startsWith('http')) {
      return setting.siteUrl.replace(/\/+$/, '');
    }
  } catch (err) {
    // ignore
  }
  const protocol = req.headers['x-forwarded-proto'] || req.protocol || 'http';
  const host = req.get('host') || 'localhost:5000';
  return `${protocol}://${host}`;
}

/**
 * GET /sitemap.xml
 * Dynamic, high-performance XML sitemap for Google Search Console
 */
router.get('/sitemap.xml', async (req, res) => {
  try {
    const baseUrl = await getBaseUrl(req);
    const today = new Date().toISOString().split('T')[0];

    const [products, categories, brands] = await Promise.all([
      Product.find({}, 'slug nameFa updatedAt images').lean(),
      Category.find({}, 'slug updatedAt').lean(),
      Brand.find({}, 'slug updatedAt').lean(),
    ]);

    let xml = `<?xml version="1.0" encoding="UTF-8"?>\n`;
    xml += `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n`;

    // 1. Homepage
    xml += `  <url>\n`;
    xml += `    <loc>${escapeXml(baseUrl)}/</loc>\n`;
    xml += `    <lastmod>${today}</lastmod>\n`;
    xml += `    <changefreq>daily</changefreq>\n`;
    xml += `    <priority>1.0</priority>\n`;
    xml += `  </url>\n`;

    // 2. Shop Page
    xml += `  <url>\n`;
    xml += `    <loc>${escapeXml(baseUrl)}/shop</loc>\n`;
    xml += `    <lastmod>${today}</lastmod>\n`;
    xml += `    <changefreq>daily</changefreq>\n`;
    xml += `    <priority>0.9</priority>\n`;
    xml += `  </url>\n`;

    // 3. Contact & Policy Pages
    for (const p of ['/payment-terms', '/shipping-terms', '/return-policy']) {
      xml += `  <url>\n    <loc>${escapeXml(baseUrl)}${p}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>\n`;
    }
    xml += `  <url>\n`;
    xml += `    <loc>${escapeXml(baseUrl)}/contact</loc>\n`;
    xml += `    <lastmod>${today}</lastmod>\n`;
    xml += `    <changefreq>monthly</changefreq>\n`;
    xml += `    <priority>0.6</priority>\n`;
    xml += `  </url>\n`;

    // 4. Categories
    for (const cat of categories) {
      if (!cat.slug) continue;
      const lastmod = cat.updatedAt ? new Date(cat.updatedAt).toISOString().split('T')[0] : today;
      xml += `  <url>\n`;
      xml += `    <loc>${escapeXml(baseUrl)}/shop?category=${encodeURIComponent(cat.slug)}</loc>\n`;
      xml += `    <lastmod>${lastmod}</lastmod>\n`;
      xml += `    <changefreq>weekly</changefreq>\n`;
      xml += `    <priority>0.8</priority>\n`;
      xml += `  </url>\n`;
    }

    // 5. Brands
    for (const brand of brands) {
      if (!brand.slug) continue;
      const lastmod = brand.updatedAt ? new Date(brand.updatedAt).toISOString().split('T')[0] : today;
      xml += `  <url>\n`;
      xml += `    <loc>${escapeXml(baseUrl)}/shop?brand=${encodeURIComponent(brand.slug)}</loc>\n`;
      xml += `    <lastmod>${lastmod}</lastmod>\n`;
      xml += `    <changefreq>weekly</changefreq>\n`;
      xml += `    <priority>0.7</priority>\n`;
      xml += `  </url>\n`;
    }

    // 6. Products with Google Images extension
    for (const prod of products) {
      if (!prod.slug) continue;
      const lastmod = prod.updatedAt ? new Date(prod.updatedAt).toISOString().split('T')[0] : today;
      xml += `  <url>\n`;
      xml += `    <loc>${escapeXml(baseUrl)}/product/${encodeURIComponent(prod.slug)}</loc>\n`;
      xml += `    <lastmod>${lastmod}</lastmod>\n`;
      xml += `    <changefreq>daily</changefreq>\n`;
      xml += `    <priority>0.9</priority>\n`;

      if (Array.isArray(prod.images) && prod.images.length > 0) {
        for (const img of prod.images.slice(0, 5)) {
          if (!img) continue;
          const fullImgUrl = img.startsWith('http') ? img : `${baseUrl}${img.startsWith('/') ? '' : '/'}${img}`;
          xml += `    <image:image>\n`;
          xml += `      <image:loc>${escapeXml(fullImgUrl)}</image:loc>\n`;
          if (prod.nameFa) {
            xml += `      <image:title>${escapeXml(prod.nameFa)}</image:title>\n`;
          }
          xml += `    </image:image>\n`;
        }
      }

      xml += `  </url>\n`;
    }

    xml += `</urlset>`;

    res.header('Content-Type', 'application/xml; charset=utf-8');
    res.header('Cache-Control', 'public, max-age=1800'); // Cache for 30 minutes
    return res.send(xml);
  } catch (error) {
    console.error('Error generating sitemap.xml:', error);
    return res.status(500).send('Error generating sitemap');
  }
});

/**
 * GET /robots.txt
 * Standard crawler instructions and sitemap link
 */
router.get('/robots.txt', async (req, res) => {
  try {
    const baseUrl = await getBaseUrl(req);
    const content = [
      'User-agent: *',
      'Allow: /',
      'Disallow: /admin/',
      'Disallow: /profile',
      'Disallow: /cart',
      'Disallow: /payment/',
      'Disallow: /login',
      'Disallow: /api/',
      '',
      `Sitemap: ${baseUrl}/sitemap.xml`,
      '',
    ].join('\n');

    res.header('Content-Type', 'text/plain; charset=utf-8');
    res.header('Cache-Control', 'public, max-age=86400'); // 24 hours
    return res.send(content);
  } catch (error) {
    return res.status(500).send('Error generating robots.txt');
  }
});

export default router;
