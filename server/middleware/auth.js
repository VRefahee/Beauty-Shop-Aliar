import jwt from 'jsonwebtoken';
import User from '../models/User.js';

export const getJwtSecret = () => process.env.JWT_SECRET || 'beauty_shop_jwt_secret_key_2026_safe';

// Protect routes for logged in users
export const protect = async (req, res, next) => {
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, getJwtSecret());
      req.user = await User.findById(decoded.id).select('-password');
      if (!req.user) {
        return res.status(401).json({ success: false, message: 'کاربر مورد نظر یافت نشد.' });
      }
      return next();
    } catch (error) {
      return res.status(401).json({ success: false, message: 'توکن نامعتبر است یا منقضی شده است.' });
    }
  }

  if (!token) {
    return res.status(401).json({ success: false, message: 'دسترسی غیرمجاز. توکن ارسال نشده است.' });
  }
};

// Admin-only middleware
export const adminOnly = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    next();
  } else {
    res.status(403).json({ success: false, message: 'دسترسی فقط مخصوص مدیران سایت است.' });
  }
};

// Helper to generate JWT token
export const generateToken = (id) => {
  return jwt.sign({ id }, getJwtSecret(), {
    expiresIn: '30d',
  });
};
