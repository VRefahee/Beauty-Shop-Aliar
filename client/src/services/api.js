import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to attach token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('beauty_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor to handle expired tokens
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      const url = error.config?.url || '';
      if (!url.includes('/auth/login') && !url.includes('/auth/otp/verify')) {
        localStorage.removeItem('beauty_token');
        localStorage.removeItem('beauty_user');
      }
    }
    return Promise.reject(error);
  }
);

// --- AUTH APIS ---
export const loginUser = async (identifier, password) => {
  const res = await api.post('/auth/login', { identifier, password });
  return res.data;
};

export const registerUser = async (userData) => {
  const res = await api.post('/auth/register', userData);
  return res.data;
};

export const getMe = async () => {
  const res = await api.get('/auth/me');
  return res.data;
};

export const updateProfile = async (profileData) => {
  const res = await api.put('/auth/profile', profileData);
  return res.data;
};

// --- USER DASHBOARD APIS ---
export const getUserOrders = async () => {
  const res = await api.get('/user/orders');
  return res.data;
};

export const getUserPayments = async () => {
  const res = await api.get('/user/payments');
  return res.data;
};

export const submitSupportTicket = async (ticketData) => {
  const res = await api.post('/user/support', ticketData);
  return res.data;
};

export const getUserTickets = async () => {
  const res = await api.get('/user/support');
  return res.data;
};

// --- ADMIN APIS ---
export const adminGetOrders = async (status = 'all') => {
  const res = await api.get('/admin/orders', { params: { status } });
  return res.data;
};

export const adminUpdateOrderStatus = async (orderId, status) => {
  const res = await api.put(`/admin/orders/${orderId}/status`, { status });
  return res.data;
};

export const adminCreateProduct = async (productData) => {
  const res = await api.post('/admin/products', productData);
  return res.data;
};

export const adminUpdateProduct = async (id, productData) => {
  const res = await api.put(`/admin/products/${id}`, productData);
  return res.data;
};

export const adminDeleteProduct = async (id) => {
  const res = await api.delete(`/admin/products/${id}`);
  return res.data;
};

export const adminDeleteAllProducts = async (securityCode) => {
  const res = await api.post('/admin/products/delete-all', { securityCode });
  return res.data;
};

// --- EXCEL BULK IMPORT & EXPORT APIS ---
export const adminDownloadExcelTemplate = async () => {
  const res = await api.get('/admin/products/excel-template', {
    responseType: 'blob',
  });
  const url = window.URL.createObjectURL(new Blob([res.data]));
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', 'products_template.xlsx');
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
};

export const adminExportProductsExcel = async () => {
  const res = await api.get('/admin/products/export-excel', {
    responseType: 'blob',
  });
  const url = window.URL.createObjectURL(new Blob([res.data]));
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `products_catalog_${Date.now()}.xlsx`);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
};

export const adminImportProductsExcel = async (file) => {
  const formData = new FormData();
  formData.append('file', file);
  const res = await api.post('/admin/products/import-excel', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data;
};

export const adminCreateCategory = async (categoryData) => {
  const res = await api.post('/admin/categories', categoryData);
  return res.data;
};

export const adminUpdateCategory = async (id, categoryData) => {
  const res = await api.put(`/admin/categories/${id}`, categoryData);
  return res.data;
};

export const adminDeleteCategory = async (id) => {
  const res = await api.delete(`/admin/categories/${id}`);
  return res.data;
};

export const adminSyncCategories = async () => {
  const res = await api.post('/admin/categories/sync');
  return res.data;
};

export const getSettings = async () => {
  const res = await api.get('/settings');
  return res.data;
};

export const adminGetSettings = async () => {
  const res = await api.get('/admin/settings');
  return res.data;
};

export const adminUpdateSettings = async (settingsData) => {
  const res = await api.put('/admin/settings', settingsData);
  return res.data;
};

// --- STORE & PRODUCT APIS ---
export const getProducts = async (params = {}) => {
  const res = await api.get('/products', { params });
  return res.data;
};

export const getOffers = async () => {
  const res = await api.get('/products/offers');
  return res.data;
};

export const getProductBySlug = async (slug) => {
  const res = await api.get(`/products/${slug}`);
  return res.data;
};

export const searchProducts = async (query) => {
  const res = await api.get('/products/search', { params: { q: query } });
  return res.data;
};

export const getCategories = async () => {
  const res = await api.get('/categories');
  return res.data;
};

export const getBrands = async (params = {}) => {
  const res = await api.get('/brands', { params });
  return res.data;
};

export const trackOrder = async (trackingCode, phone) => {
  const res = await api.post('/orders/track', { trackingCode, phone });
  return res.data;
};

export const createOrder = async (orderData) => {
  const res = await api.post('/orders', orderData);
  return res.data;
};

export const validateCoupon = async (code) => {
  const res = await api.post('/coupons/validate', { code });
  return res.data;
};

// --- IMAGE UPLOAD APIS ---
const compressImageForUpload = (file, { maxDimension = 850, initialQuality = 0.8, maxBytes = 85 * 1024 } = {}) => {
  return new Promise((resolve) => {
    if (!file || typeof document === 'undefined' || file.type === 'image/svg+xml') {
      resolve(file);
      return;
    }

    if (file.type === 'image/webp' && file.size <= maxBytes) {
      resolve(file);
      return;
    }

    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      try {
        let width = img.naturalWidth || img.width || maxDimension;
        let height = img.naturalHeight || img.height || maxDimension;

        if (width > maxDimension || height > maxDimension) {
          if (width >= height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }

        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(file);
          return;
        }

        const baseName = (file.name || 'image').replace(/\.[^/.]+$/, '');

        const attemptEncode = (w, h, q, attempt = 1) => {
          canvas.width = Math.max(1, Math.round(w));
          canvas.height = Math.max(1, Math.round(h));
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

          canvas.toBlob(
            (blob) => {
              if (!blob) {
                resolve(file);
                return;
              }
              if (blob.size > maxBytes && attempt < 4) {
                const nextQuality = Math.max(0.5, q - 0.12);
                const nextScale = attempt >= 2 ? 0.82 : 1;
                attemptEncode(w * nextScale, h * nextScale, nextQuality, attempt + 1);
                return;
              }
              const optimizedFile = new File([blob], `${baseName}.webp`, {
                type: 'image/webp',
                lastModified: Date.now(),
              });
              optimizedFile.originalSize = file.size;
              resolve(optimizedFile);
            },
            'image/webp',
            q
          );
        };

        attemptEncode(width, height, initialQuality, 1);
      } catch (e) {
        resolve(file);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };

    img.src = objectUrl;
  });
};

const postUploadWithRetry = async (url, createFormData, config = {}, maxRetries = 2) => {
  let lastError;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const formData = createFormData();
      const res = await api.post(url, formData, {
        ...config,
        headers: {
          ...(config.headers || {}),
          'Content-Type': 'multipart/form-data',
        },
      });
      return res.data;
    } catch (err) {
      lastError = err;
      const status = err.response?.status;
      if (status && status >= 400 && status < 500) {
        throw err;
      }
      if (attempt < maxRetries) {
        await new Promise((r) => setTimeout(r, 600 * (attempt + 1)));
      }
    }
  }
  throw lastError;
};

export const adminUploadProductImage = async (file) => {
  const optimized = await compressImageForUpload(file, {
    maxDimension: 850,
    initialQuality: 0.82,
    maxBytes: 85 * 1024,
  });
  return await postUploadWithRetry('/upload/product', () => {
    const formData = new FormData();
    formData.append('image', optimized);
    if (file?.size) formData.append('originalSize', String(file.size));
    return formData;
  });
};

export const adminUploadCategoryImage = async (file) => {
  const optimized = await compressImageForUpload(file, {
    maxDimension: 400,
    initialQuality: 0.82,
    maxBytes: 60 * 1024,
  });
  return await postUploadWithRetry('/upload/category', () => {
    const formData = new FormData();
    formData.append('image', optimized);
    if (file?.size) formData.append('originalSize', String(file.size));
    return formData;
  });
};

// --- MEDIA GALLERY & BULK OPTIMIZATION APIS ---
export const adminGetMedia = async (params = {}) => {
  const res = await api.get('/admin/media', { params });
  return res.data;
};

export const adminBulkUploadMedia = async (files, onProgress) => {
  const optimizedFiles = [];
  const originalSizes = [];
  for (let i = 0; i < files.length; i++) {
    const orig = files[i];
    originalSizes.push(orig?.size || 0);
    const opt = await compressImageForUpload(orig, {
      maxDimension: 900,
      initialQuality: 0.8,
      maxBytes: 85 * 1024,
    });
    optimizedFiles.push(opt);
  }

  return await postUploadWithRetry(
    '/admin/media/bulk-upload',
    () => {
      const formData = new FormData();
      for (let i = 0; i < optimizedFiles.length; i++) {
        formData.append('images', optimizedFiles[i]);
      }
      formData.append('originalSizes', JSON.stringify(originalSizes));
      return formData;
    },
    {
      onUploadProgress: (progressEvent) => {
        if (onProgress && progressEvent.total) {
          const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          onProgress(percent);
        }
      },
    }
  );
};

export const adminDeleteMedia = async (id) => {
  const res = await api.delete(`/admin/media/${id}`);
  return res.data;
};

export const adminBulkDeleteMedia = async (ids) => {
  const res = await api.post('/admin/media/bulk-delete', { ids });
  return res.data;
};

export const adminOptimizeExistingMedia = async () => {
  const res = await api.post('/admin/media/optimize-existing');
  return res.data;
};

// --- POSTAL CODE INQUIRY (api.ir) ---
export const inquirePostalCode = async (code) => {
  const res = await api.get(`/postal/inquiry/${code}`);
  return res.data;
};

// --- OTP AUTHENTICATION (api.ir) ---
export const sendOtp = async (phone) => {
  const res = await api.post('/auth/otp/send', { phone });
  return res.data;
};

export const verifyOtp = async ({ phone, code, name }) => {
  const res = await api.post('/auth/otp/verify', { phone, code, name });
  return res.data;
};

export const verifyOtpCode = async ({ phone, code }) => {
  const res = await api.post('/auth/otp/verify-code', { phone, code });
  return res.data;
};

export const registerWithPassword = async ({ phone, code, password, name }) => {
  const res = await api.post('/auth/otp/register-with-password', { phone, code, password, name });
  return res.data;
};

// --- BITPAY PAYMENT GATEWAY ---
export const requestBitpayPayment = async (orderPayload) => {
  const res = await api.post('/payment/bitpay/request', orderPayload);
  return res.data;
};

export const verifyBitpayPayment = async ({ trans_id, id_get }) => {
  const res = await api.post('/payment/bitpay/verify', { trans_id, id_get });
  return res.data;
};

// --- TOROBPAY CREDIT PAYMENT GATEWAY (CPG - درگاه خرید اعتباری ترب‌پی) ---
export const checkTorobpayEligibility = async (amountToman) => {
  const amountInRials = Math.round(Number(amountToman || 0) * 10);
  const res = await api.get('/payment/torobpay/eligible', {
    params: { amount: amountInRials, amountToman },
  });
  return res.data;
};

export const requestTorobpayPayment = async (orderPayload) => {
  const res = await api.post('/payment/torobpay/token', orderPayload);
  return res.data;
};

export const verifyTorobpayPayment = async (verifyPayload) => {
  const res = await api.post('/payment/torobpay/verify', verifyPayload);
  return res.data;
};

export const settleTorobpayPayment = async (payload) => {
  const res = await api.post('/payment/torobpay/settle', payload);
  return res.data;
};

export const revertTorobpayPayment = async (payload) => {
  const res = await api.post('/payment/torobpay/revert', payload);
  return res.data;
};

export const getTorobpayStatus = async (params) => {
  const res = await api.get('/payment/torobpay/status', { params });
  return res.data;
};

export const cancelTorobpayPayment = async (payload) => {
  const res = await api.post('/payment/torobpay/cancel', payload);
  return res.data;
};

export const updateTorobpayOrder = async (payload) => {
  const res = await api.post('/payment/torobpay/update', payload);
  return res.data;
};

export const testTorobpayOAuth = async () => {
  const res = await api.post('/payment/torobpay/oauth/token');
  return res.data;
};

// Generic payment request
export const requestPayment = async (orderPayload) => {
  if (orderPayload?.paymentGateway === 'torobpay') {
    return await requestTorobpayPayment(orderPayload);
  }
  return await requestBitpayPayment(orderPayload);
};

export default api;
