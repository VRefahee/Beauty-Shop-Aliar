import express from 'express';

const router = express.Router();

// Normalize Persian and Arabic digits to English digits
const normalizeDigits = (str) =>
  String(str || '')
    .replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
    .replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
    .replace(/\D/g, '')
    .trim();

// Inquiry Postal Code API via api.ir (https://s.api.ir/api/sw1/PostalCodeInfo)
router.get('/inquiry/:code', async (req, res) => {
  try {
    const postalCode = normalizeDigits(req.params.code);

    if (!/^\d{10}$/.test(postalCode)) {
      return res.status(400).json({
        success: false,
        message: 'کد پستی باید یک عدد ۱۰ رقمی معتبر باشد.',
      });
    }

    const apiKey = process.env.API_IR_KEY || process.env.API_IR_OTP_KEY;

    if (!apiKey) {
      return res.status(503).json({
        success: false,
        message: 'کلید وب‌سرویس api.ir تنظیم نشده است. لطفاً آدرس را به‌صورت دستی وارد نمایید.',
      });
    }

    const token = apiKey.replace(/^Bearer\s+/i, '').trim();

    const response = await fetch('https://s.api.ir/api/sw1/PostalCodeInfo', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        postalCode,
      }),
      signal: AbortSignal.timeout(12000),
    });

    const data = await response.json().catch(() => null);

    if (response.ok && data?.success && data?.data) {
      const info = data.data;
      const province = (info.province || info.provinceName || '').trim();
      const city = (info.city || info.town || info.townShip || '').trim();
      const district = (info.district || info.localityName || info.subLocality || '').trim();
      const rawAddress = (info.address || info.fullAddress || '').trim();

      // api.ir returns success: true with all-null fields when postal code does not exist
      if (!province && !city && !rawAddress && !info.street && !info.street2) {
        return res.status(404).json({
          success: false,
          message: 'کد پستی وارد شده در سامانه پست یافت نشد. لطفاً صحت آن را بررسی کرده یا آدرس را دستی وارد نمایید.',
        });
      }

      const streetParts = [
        district && district !== city ? `محله ${district}` : '',
        info.street,
        info.street2,
      ].filter(Boolean);

      const floorVal = info.floor !== null && info.floor !== undefined ? String(info.floor).trim() : '';
      const buildingParts = [
        info.buildingName ? `ساختمان ${info.buildingName}` : '',
        info.houseNumber || info.number ? `پلاک ${info.houseNumber || info.number}` : '',
        floorVal && floorVal !== '0' ? `طبقه ${floorVal}` : '',
        info.sideFloor ? `واحد ${info.sideFloor}` : '',
        info.description ? String(info.description).trim() : '',
      ].filter(Boolean);

      const details = [...streetParts, ...buildingParts].join('، ');
      const normalizedRawAddress = rawAddress.replace(/\s*,\s*/g, '، ');
      const fullAddress =
        normalizedRawAddress ||
        [province, city, details || district].filter(Boolean).join('، ');

      return res.json({
        success: true,
        source: 'api.ir',
        data: {
          postalCode,
          province,
          city,
          district,
          address: details || fullAddress,
          fullAddress,
        },
      });
    }

    console.warn('api.ir PostalCodeInfo returned non-success:', {
      status: response.status,
      data,
    });

    if (data?.code === 403) {
      return res.status(403).json({
        success: false,
        code: 403,
        message:
          'سرویس استعلام کد پستی در پنل api.ir نیازمند ارتقاء سطح دسترسی به ۲ است. لطفاً آدرس را به‌صورت دستی وارد نمایید.',
        providerMessage: data?.message,
      });
    }

    if (data?.code === 503) {
      return res.status(503).json({
        success: false,
        message: 'سرویس استعلام اداره پست موقتاً پاسخگو نیست. لطفاً مجدداً تلاش کنید یا آدرس را به‌صورت دستی وارد نمایید.',
      });
    }

    if (data?.code === 401 || response.status === 401) {
      return res.status(502).json({
        success: false,
        message: 'کلید دسترسی وب‌سرویس api.ir نامعتبر است. لطفاً آدرس را به‌صورت دستی وارد نمایید.',
      });
    }

    return res.status(400).json({
      success: false,
      message:
        data?.message ||
        'اطلاعاتی برای این کد پستی یافت نشد. لطفاً صحت کد پستی را بررسی کرده یا آدرس را دستی وارد نمایید.',
    });
  } catch (error) {
    console.error('Postal inquiry error:', error);
    return res.status(502).json({
      success: false,
      message: 'خطا در ارتباط با سرویس استعلام کد پستی api.ir. لطفاً آدرس را به‌صورت دستی وارد نمایید.',
    });
  }
});

export default router;
