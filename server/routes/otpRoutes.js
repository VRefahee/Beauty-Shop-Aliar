import express from 'express';
import Otp from '../models/Otp.js';
import User from '../models/User.js';
import { generateToken } from '../middleware/auth.js';

const router = express.Router();

// Helper: Normalize Iranian mobile numbers
const normalizePhone = (rawPhone) => {
  if (!rawPhone) return '';
  let p = String(rawPhone)
    .replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)) // Persian digits
    .replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)) // Arabic digits
    .replace(/\D/g, '') // Strip everything except digits
    .trim();

  // Strip international country codes
  if (p.startsWith('0098')) p = p.slice(4);
  else if (p.startsWith('98')) p = p.slice(2);

  // If 10 digits starting with 9 (e.g. 9123456789), prepend 0
  if (p.length === 10 && p.startsWith('9')) {
    p = '0' + p;
  }

  return p;
};

// Helper: Normalize OTP codes (digits only, converts Persian & Arabic numbers)
const normalizeCode = (rawCode) => {
  if (!rawCode) return '';
  return String(rawCode)
    .replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
    .replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
    .replace(/\D/g, '') // Strip spaces, hyphens, invisible unicode characters
    .trim();
};

// 1. Send OTP Code
router.post('/send', async (req, res) => {
  try {
    const phone = normalizePhone(req.body.phone);
    if (!phone) {
      return res.status(400).json({ success: false, message: 'شماره تلفن همراه الزامی است.' });
    }

    if (!/^09\d{9}$/.test(phone)) {
      return res.status(400).json({
        success: false,
        message: 'شماره همراه نامعتبر است. فرمت صحیح: ۰۹۱۲۳۴۵۶۷۸۹',
      });
    }

    // Check for an active unexpired OTP for this phone
    const existingOtp = await Otp.findOne({
      phone,
      expiresAt: { $gt: new Date() },
    }).sort({ createdAt: -1 });

    let code;
    const now = Date.now();

    if (existingOtp) {
      const elapsedMs = now - new Date(existingOtp.createdAt).getTime();
      // Cooldown of 45 seconds between SMS dispatch requests
      if (elapsedMs < 45 * 1000) {
        const waitSec = Math.ceil((45 * 1000 - elapsedMs) / 1000);
        return res.status(429).json({
          success: false,
          message: `لطفاً ${waitSec} ثانیه دیگر جهت ارسال مجدد کد منتظر بمانید.`,
        });
      }

      // CRITICAL FIX: Reuse the active code and extend its expiry so delayed SMS delivery remains valid
      code = existingOtp.code;
      existingOtp.expiresAt = new Date(now + 3 * 60 * 1000); // 3 minutes validity
      existingOtp.createdAt = new Date(now);
      await existingOtp.save();
    } else {
      // Generate new 5-digit code
      code = Math.floor(10000 + Math.random() * 90000).toString();
      await Otp.deleteMany({ phone });

      const newOtp = new Otp({
        phone,
        code,
        expiresAt: new Date(now + 3 * 60 * 1000), // 3 minutes validity
      });
      await newOtp.save();
    }

    const apiKey = process.env.API_IR_OTP_KEY || process.env.API_IR_KEY;
    const templateId = Number(process.env.API_IR_OTP_TEMPLATE || 1);

    if (apiKey) {
      try {
        console.log(`Sending SMS OTP to ${phone} via api.ir (template: ${templateId})...`);
        const response = await fetch('https://s.api.ir/api/sw1/SmsOTP', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${apiKey.replace(/^Bearer\s+/i, '').trim()}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            code,
            mobile: phone,
            template: templateId,
          }),
          signal: AbortSignal.timeout(8000), // 8-second safety timeout to avoid hanging requests
        });

        const smsResult = await response.json();
        console.log('api.ir SmsOTP response:', smsResult);

        if (response.ok && (smsResult?.success || smsResult?.data === true)) {
          return res.json({
            success: true,
            message: 'کد تایید با موفقیت از طریق پیامک ارسال شد.',
            source: 'api.ir',
            expiresIn: 180,
          });
        } else {
          console.warn('api.ir SmsOTP returned non-success response:', smsResult);
        }
      } catch (smsErr) {
        console.error('Failed to send SMS via api.ir:', smsErr.message);
      }
    }

    // Fallback if SMS key missing or SMS provider fails
    console.log(`\n==============================================`);
    console.log(`🔑 [OTP FALLBACK / SANDBOX]`);
    console.log(`📱 Phone: ${phone}`);
    console.log(`⚡ OTP Code: ${code}`);
    console.log(`⏳ Valid for: 3 minutes`);
    console.log(`==============================================\n`);

    return res.json({
      success: true,
      message: 'کد تایید ارسال شد.',
      expiresIn: 180,
      devCode: process.env.NODE_ENV !== 'production' ? code : undefined,
    });
  } catch (error) {
    console.error('OTP Send error:', error);
    res.status(500).json({ success: false, message: 'خطا در ارسال کد تایید.' });
  }
});

// 2. Verify OTP Code & Register/Login (Instant 2-Step Login)
router.post('/verify', async (req, res) => {
  try {
    const phone = normalizePhone(req.body.phone);
    const code = normalizeCode(req.body.code);
    const name = req.body.name;

    if (!phone || !code) {
      return res.status(400).json({ success: false, message: 'شماره همراه و کد تایید الزامی هستند.' });
    }

    if (code.length !== 5) {
      return res.status(400).json({ success: false, message: 'کد تایید باید یک عدد ۵ رقمی باشد.' });
    }

    // Verify OTP in database
    const otpRecord = await Otp.findOne({
      phone,
      code,
      expiresAt: { $gt: new Date() },
    });

    if (!otpRecord) {
      return res.status(400).json({
        success: false,
        message: 'کد تایید وارد شده نادرست است یا منقضی شده است.',
      });
    }

    // Delete verified OTP so it cannot be replayed
    await Otp.deleteMany({ phone });

    // Check if user already exists
    let user = await User.findOne({ phone });
    let isNewUser = false;

    if (!user) {
      isNewUser = true;
      const customerName = name && name.trim() ? name.trim() : `کاربر ${phone.slice(-4)}`;
      const randomPassword = Math.random().toString(36).slice(-8) + 'Aa1!';

      user = new User({
        name: customerName,
        phone,
        password: randomPassword,
        role: 'user',
      });
      await user.save();
    }

    const token = generateToken(user._id);

    return res.json({
      success: true,
      message: isNewUser ? 'ثبت‌نام و ورود با موفقیت انجام شد.' : 'ورود با موفقیت انجام شد.',
      token,
      isNewUser,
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
    console.error('OTP Verify error:', error);
    res.status(500).json({ success: false, message: 'خطا در بررسی کد تایید.' });
  }
});

// 3. Verify OTP Code Only (Step 2 of Multi-Step Registration)
router.post('/verify-code', async (req, res) => {
  try {
    const phone = normalizePhone(req.body.phone);
    const code = normalizeCode(req.body.code);

    if (!phone || !code) {
      return res.status(400).json({ success: false, message: 'شماره همراه و کد تایید الزامی هستند.' });
    }

    const otpRecord = await Otp.findOne({
      phone,
      code,
      expiresAt: { $gt: new Date() },
    });

    if (!otpRecord) {
      return res.status(400).json({
        success: false,
        message: 'کد تایید وارد شده نادرست است یا منقضی شده است.',
      });
    }

    // Mark as verified for password step
    otpRecord.verified = true;
    await otpRecord.save();

    const existingUser = await User.findOne({ phone });

    return res.json({
      success: true,
      message: 'کد تایید با موفقیت تایید شد.',
      isExistingUser: !!existingUser,
    });
  } catch (error) {
    console.error('Verify code error:', error);
    res.status(500).json({ success: false, message: 'خطا در تایید کد پیامکی.' });
  }
});

// 4. Complete Registration with Password (Step 3 & 4)
router.post('/register-with-password', async (req, res) => {
  try {
    const phone = normalizePhone(req.body.phone);
    const code = normalizeCode(req.body.code);
    const password = req.body.password;
    const name = req.body.name;

    if (!phone || !code || !password) {
      return res.status(400).json({
        success: false,
        message: 'شماره همراه، کد تایید و کلمه عبور الزامی هستند.',
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'کلمه عبور باید حداقل ۶ کاراکتر باشد.',
      });
    }

    // Verify OTP record
    const otpRecord = await Otp.findOne({
      phone,
      code,
      expiresAt: { $gt: new Date() },
    });

    if (!otpRecord) {
      return res.status(400).json({
        success: false,
        message: 'کد تایید منقضی شده است. لطفاً مجدداً کد دریافت نمایید.',
      });
    }

    // Delete verified OTP
    await Otp.deleteMany({ phone });

    let user = await User.findOne({ phone });
    let isNewUser = false;

    if (!user) {
      isNewUser = true;
      const customerName = name && name.trim() ? name.trim() : `کاربر ${phone.slice(-4)}`;
      user = new User({
        name: customerName,
        phone,
        password,
        role: 'user',
      });
      await user.save();
    } else {
      if (name && name.trim()) user.name = name.trim();
      user.password = password;
      await user.save();
    }

    const token = generateToken(user._id);

    return res.json({
      success: true,
      message: isNewUser ? 'ثبت‌نام شما با موفقیت انجام شد و وارد حساب شدید!' : 'کلمه عبور شما به‌روزرسانی شد و وارد شدید!',
      token,
      isNewUser,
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
    console.error('Register with password error:', error);
    res.status(500).json({ success: false, message: error.message || 'خطا در ثبت‌نام با کلمه عبور.' });
  }
});

export default router;
