import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Edit2, 
  Trash2, 
  Search, 
  X, 
  Check, 
  AlertCircle,
  Sparkles,
  Zap,
  UploadCloud,
  Loader2,
  Image as ImageIcon,
  FileSpreadsheet,
  Download,
  CheckCircle2,
  AlertTriangle,
  FileUp
} from 'lucide-react';
import { 
  getProducts, 
  getCategories, 
  adminCreateProduct, 
  adminUpdateProduct, 
  adminDeleteProduct,
  adminDeleteAllProducts,
  adminUploadProductImage,
  adminDownloadExcelTemplate,
  adminExportProductsExcel,
  adminImportProductsExcel
} from '../../services/api';
import { formatPrice } from '../../utils/formatters';

export default function AdminProductsPage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [feedback, setFeedback] = useState({ message: '', type: '' });

  // Excel Bulk Import / Export States
  const [excelModalOpen, setExcelModalOpen] = useState(false);
  const [excelFile, setExcelFile] = useState(null);
  const [uploadingExcel, setUploadingExcel] = useState(false);
  const [downloadingTemplate, setDownloadingTemplate] = useState(false);
  const [exportingExcel, setExportingExcel] = useState(false);
  const [excelStats, setExcelStats] = useState(null);
  const [excelError, setExcelError] = useState('');

  // Bulk Delete All State
  const [deleteAllModalOpen, setDeleteAllModalOpen] = useState(false);
  const [securityCode, setSecurityCode] = useState('');
  const [deletingAll, setDeletingAll] = useState(false);
  const [deleteAllError, setDeleteAllError] = useState('');

  // Form State
  const initialForm = {
    nameFa: '',
    nameEn: '',
    slug: '',
    category: '',
    categorySlug: '',
    brand: 'بیوتی شاپ',
    price: '',
    salePrice: '',
    stock: 10,
    imageUrl: '/demo-assets/p-1.png',
    description: '',
    isAmazingOffer: false,
    isInstantOffer: false,
  };
  const [formData, setFormData] = useState(initialForm);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadError, setUploadError] = useState('');

  const handleImageFileChange = async (file) => {
    if (!file) return;
    setUploadError('');
    setUploadingImage(true);
    try {
      const res = await adminUploadProductImage(file);
      if (res.success && res.url) {
        setFormData((prev) => ({ ...prev, imageUrl: res.url }));
      }
    } catch (err) {
      console.error('Image upload failed:', err);
      setUploadError(err.response?.data?.message || 'خطا در آپلود و بهینه‌سازی تصویر.');
    } finally {
      setUploadingImage(false);
    }
  };

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [prodRes, catRes] = await Promise.all([
        getProducts({ limit: 1000 }),
        getCategories(),
      ]);
      setProducts(prodRes.products || []);
      setCategories(catRes.categories || []);
      if (catRes.categories?.length > 0 && !formData.category) {
        setFormData((prev) => ({
          ...prev,
          category: catRes.categories[0].nameFa,
          categorySlug: catRes.categories[0].slug,
        }));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const openAddModal = () => {
    setEditingProduct(null);
    setUploadError('');
    setFormData(initialForm);
    if (categories.length > 0) {
      setFormData((prev) => ({
        ...prev,
        category: categories[0].nameFa,
        categorySlug: categories[0].slug,
      }));
    }
    setModalOpen(true);
  };

  const openEditModal = (prod) => {
    setEditingProduct(prod);
    setUploadError('');
    setFormData({
      nameFa: prod.nameFa || '',
      nameEn: prod.nameEn || '',
      slug: prod.slug || '',
      category: prod.category || '',
      categorySlug: prod.categorySlug || '',
      brand: prod.brand || 'بیوتی شاپ',
      price: prod.price || '',
      salePrice: prod.salePrice || '',
      stock: prod.stock ?? 10,
      imageUrl: prod.images?.[0] || '/demo-assets/p-1.png',
      description: prod.description || '',
      isAmazingOffer: !!prod.isAmazingOffer,
      isInstantOffer: !!prod.isInstantOffer,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.nameFa || !formData.price) {
      alert('نام و قیمت محصول الزامی است.');
      return;
    }

    const existingExtraImages =
      editingProduct?.images?.length > 1 ? editingProduct.images.slice(1) : [];

    const payload = {
      ...formData,
      price: Number(formData.price),
      salePrice: formData.salePrice ? Number(formData.salePrice) : null,
      stock: Number(formData.stock),
      images: [formData.imageUrl, ...existingExtraImages],
    };

    try {
      if (editingProduct) {
        await adminUpdateProduct(editingProduct._id, payload);
        setFeedback({ message: 'محصول با موفقیت ویرایش شد.', type: 'success' });
      } else {
        await adminCreateProduct(payload);
        setFeedback({ message: 'محصول جدید با موفقیت ایجاد شد.', type: 'success' });
      }
      setModalOpen(false);
      fetchAll();
      setTimeout(() => setFeedback({ message: '', type: '' }), 3000);
    } catch (err) {
      alert(err.response?.data?.message || 'خطا در ثبت محصول.');
    }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`آیا از حذف محصول «${name}» اطمینان دارید؟`)) return;
    try {
      await adminDeleteProduct(id);
      setFeedback({ message: 'محصول با موفقیت حذف شد.', type: 'success' });
      fetchAll();
      setTimeout(() => setFeedback({ message: '', type: '' }), 3000);
    } catch (err) {
      alert('خطا در حذف محصول.');
    }
  };

  const handleDownloadTemplate = async () => {
    try {
      setDownloadingTemplate(true);
      await adminDownloadExcelTemplate();
    } catch (err) {
      alert('خطا در دانلود فایل نمونه اکسل.');
    } finally {
      setDownloadingTemplate(false);
    }
  };

  const handleExportExcel = async () => {
    try {
      setExportingExcel(true);
      await adminExportProductsExcel();
      setFeedback({ message: 'فایل اکسل محصولات با موفقیت دریافت شد.', type: 'success' });
      setTimeout(() => setFeedback({ message: '', type: '' }), 3500);
    } catch (err) {
      alert('خطا در خروجی اکسل محصولات.');
    } finally {
      setExportingExcel(false);
    }
  };

  const handleExcelUpload = async (e) => {
    e.preventDefault();
    if (!excelFile) {
      setExcelError('لطفاً ابتدا فایل اکسل (.xlsx یا .xls) را انتخاب کنید.');
      return;
    }
    setUploadingExcel(true);
    setExcelError('');
    setExcelStats(null);
    try {
      const res = await adminImportProductsExcel(excelFile);
      if (res.success) {
        setExcelStats(res.stats);
        setFeedback({ message: res.message, type: 'success' });
        fetchAll();
      } else {
        setExcelError(res.message || 'خطا در بارگذاری اکسل.');
      }
    } catch (err) {
      console.error(err);
      setExcelError(err.response?.data?.message || 'خطا در بارگذاری یا پردازش فایل اکسل.');
    } finally {
      setUploadingExcel(false);
    }
  };

  const openExcelModal = () => {
    setExcelFile(null);
    setExcelError('');
    setExcelStats(null);
    setExcelModalOpen(true);
  };

  const openDeleteAllModal = () => {
    setSecurityCode('');
    setDeleteAllError('');
    setDeleteAllModalOpen(true);
  };

  const handleDeleteAllConfirm = async (e) => {
    e.preventDefault();
    if (!securityCode.trim()) {
      setDeleteAllError('لطفاً رمز عبور امنیتی را وارد کنید.');
      return;
    }
    setDeletingAll(true);
    setDeleteAllError('');
    try {
      const res = await adminDeleteAllProducts(securityCode.trim());
      if (res.success) {
        setDeleteAllModalOpen(false);
        setSecurityCode('');
        setFeedback({
          message: res.message || 'تمامی محصولات با موفقیت حذف شدند.',
          type: 'success',
        });
        setTimeout(() => setFeedback({ message: '', type: '' }), 6000);
        fetchAll();
      }
    } catch (err) {
      console.error('Delete all failed:', err);
      setDeleteAllError(err.response?.data?.message || 'خطا در حذف محصولات. ممکن است رمز امنیتی اشتباه باشد.');
    } finally {
      setDeletingAll(false);
    }
  };

  const filteredProducts = products.filter((p) =>
    p.nameFa?.toLowerCase().includes(search.toLowerCase()) ||
    p.category?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      
      {/* Top Action Bar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black text-gray-800">مدیریت محصولات</h1>
          <p className="text-xs text-gray-500 mt-1">افزودن، ویرایش، حذف و مدیریت دسته‌جمعی با فایل اکسل</p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
          {/* Delete All Products Button */}
          <button
            type="button"
            onClick={openDeleteAllModal}
            className="flex-1 sm:flex-initial px-3.5 py-2.5 rounded-xl font-bold text-xs bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200/80 transition-all flex items-center justify-center gap-1.5 shadow-xs"
            title="حذف کلیه محصولات سایت با وارد کردن رمز عبور امنیتی"
          >
            <Trash2 className="w-4 h-4 text-rose-600" />
            <span>حذف همگانی محصولات</span>
          </button>

          {/* Export to Excel */}
          <button
            type="button"
            onClick={handleExportExcel}
            disabled={exportingExcel}
            className="flex-1 sm:flex-initial px-3.5 py-2.5 rounded-xl font-bold text-xs bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200/80 transition-all flex items-center justify-center gap-1.5 shadow-xs disabled:opacity-60"
            title="دانلود کل محصولات فروشگاه در قالب فایل اکسل"
          >
            {exportingExcel ? (
              <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
            ) : (
              <Download className="w-4 h-4 text-emerald-600" />
            )}
            <span>خروجی اکسل</span>
          </button>

          {/* Import from Excel */}
          <button
            type="button"
            onClick={openExcelModal}
            className="flex-1 sm:flex-initial px-4 py-2.5 rounded-xl font-bold text-xs bg-emerald-600 hover:bg-emerald-700 text-white shadow-md shadow-emerald-600/20 transition-all flex items-center justify-center gap-2"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>ورود با اکسل</span>
          </button>

          {/* Add Single Product */}
          <button
            type="button"
            onClick={openAddModal}
            className="flex-1 sm:flex-initial bg-[#EA3788] hover:bg-[#d62677] text-white px-4 py-2.5 rounded-xl font-bold text-xs shadow-md shadow-pink-500/20 transition-all flex items-center justify-center gap-2"
          >
            <Plus className="w-4 h-4" />
            <span>افزودن محصول جدید</span>
          </button>
        </div>
      </div>

      {/* Feedback Toast */}
      {feedback.message && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold rounded-2xl flex items-center gap-2">
          <Check className="w-4 h-4" />
          <span>{feedback.message}</span>
        </div>
      )}

      {/* Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-3">
        <Search className="w-4 h-4 text-gray-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="جستجوی نام محصول یا دسته‌بندی..."
          className="w-full text-xs font-medium text-gray-700 focus:outline-none placeholder:text-gray-400"
        />
      </div>

      {/* Products Table */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="text-center py-12 text-gray-400 text-xs">در حال بارگذاری کالاها...</div>
        ) : filteredProducts.length === 0 ? (
          <div className="text-center py-12 text-gray-400 text-xs">هیچ محصولی یافت نشد.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-gray-50 text-gray-500 font-bold border-b border-gray-100">
                <tr>
                  <th className="py-3.5 px-4">تصویر</th>
                  <th className="py-3.5 px-4">نام محصول</th>
                  <th className="py-3.5 px-4">دسته‌بندی</th>
                  <th className="py-3.5 px-4">قیمت اصلی</th>
                  <th className="py-3.5 px-4">قیمت حراج</th>
                  <th className="py-3.5 px-4">موجودی</th>
                  <th className="py-3.5 px-4">پیشنهادات</th>
                  <th className="py-3.5 px-4 text-center">عملیات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 font-medium">
                {filteredProducts.map((p) => (
                  <tr key={p._id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="py-3 px-4">
                      <img
                        src={p.images?.[0] || '/demo-assets/p-1.png'}
                        alt={p.nameFa}
                        className="w-10 h-10 object-contain rounded-lg border border-gray-100 bg-white"
                      />
                    </td>
                    <td className="py-3 px-4 font-bold text-gray-800 max-w-xs truncate">
                      {p.nameFa}
                    </td>
                    <td className="py-3 px-4 text-gray-600">{p.category}</td>
                    <td className="py-3 px-4 font-bold text-gray-800">{formatPrice(p.price)}</td>
                    <td className="py-3 px-4 font-bold text-[#EA3788]">
                      {p.salePrice ? formatPrice(p.salePrice) : '-'}
                    </td>
                    <td className="py-3 px-4">
                      {(() => {
                        const currentStock = p.stock !== undefined ? p.stock : (p.stockCount !== undefined ? p.stockCount : 10);
                        return (
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            currentStock > 0 ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'
                          }`}>
                            {currentStock > 0 ? `${currentStock} عدد` : 'ناموجود'}
                          </span>
                        );
                      })()}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1.5">
                        {p.isAmazingOffer && (
                          <span className="p-1 bg-pink-50 text-[#EA3788] rounded-md text-[10px] font-bold" title="شگفت انگیز">
                            <Sparkles className="w-3.5 h-3.5" />
                          </span>
                        )}
                        {p.isInstantOffer && (
                          <span className="p-1 bg-amber-50 text-amber-600 rounded-md text-[10px] font-bold" title="پیشنهاد لحظه‌ای">
                            <Zap className="w-3.5 h-3.5" />
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(p)}
                          className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          title="ویرایش"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(p._id, p.nameFa)}
                          className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                          title="حذف"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* CREATE / EDIT PRODUCT MODAL */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl relative my-8 border border-gray-100">
            
            <div className="flex justify-between items-center mb-6 pb-4 border-b border-gray-100">
              <h2 className="text-lg font-black text-gray-800">
                {editingProduct ? 'ویرایش محصول' : 'افزودن محصول جدید'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 text-gray-400 hover:text-gray-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 text-xs font-medium">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-gray-700 font-bold mb-1">نام فارسی محصول *</label>
                  <input
                    type="text"
                    value={formData.nameFa}
                    onChange={(e) => setFormData({ ...formData, nameFa: e.target.value })}
                    placeholder="مثلاً ژل شستشوی صورت کلینیک"
                    className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#EA3788] focus:bg-white"
                    required
                  />
                </div>

                <div>
                  <label className="block text-gray-700 font-bold mb-1">نام انگلیسی محصول</label>
                  <input
                    type="text"
                    value={formData.nameEn}
                    onChange={(e) => setFormData({ ...formData, nameEn: e.target.value })}
                    placeholder="Clinique Facial Cleanser"
                    className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#EA3788] focus:bg-white text-left dir-ltr"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-gray-700 font-bold mb-1">دسته‌بندی *</label>
                  <select
                    value={formData.categorySlug}
                    onChange={(e) => {
                      const selected = categories.find((c) => c.slug === e.target.value);
                      setFormData({
                        ...formData,
                        categorySlug: e.target.value,
                        category: selected ? selected.nameFa : '',
                      });
                    }}
                    className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#EA3788] focus:bg-white"
                  >
                    {categories.map((c) => (
                      <option key={c._id} value={c.slug}>
                        {c.nameFa}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-gray-700 font-bold mb-1">قیمت اصلی (تومان) *</label>
                  <input
                    type="number"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    placeholder="550000"
                    className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#EA3788] focus:bg-white text-left dir-ltr"
                    required
                  />
                  {formData.price && (
                    <div className="text-[11px] text-gray-600 font-bold mt-1 text-right">
                      معادل: {formatPrice(formData.price)}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-gray-700 font-bold mb-1">قیمت حراج (تومان)</label>
                  <input
                    type="number"
                    value={formData.salePrice}
                    onChange={(e) => setFormData({ ...formData, salePrice: e.target.value })}
                    placeholder="420000"
                    className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#EA3788] focus:bg-white text-left dir-ltr"
                  />
                  {formData.salePrice && (
                    <div className="text-[11px] text-[#EA3788] font-bold mt-1 text-right">
                      معادل: {formatPrice(formData.salePrice)}
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-gray-700 font-bold mb-1">تعداد موجودی</label>
                  <input
                    type="number"
                    value={formData.stock}
                    onChange={(e) => setFormData({ ...formData, stock: e.target.value })}
                    className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#EA3788] focus:bg-white text-left dir-ltr"
                  />
                </div>

                <div>
                  <label className="block text-gray-700 font-bold mb-1 flex items-center justify-between">
                    <span>تصویر محصول (بهینه‌سازی خودکار)</span>
                    <span className="text-[10px] text-emerald-600 font-normal">تبدیل هوشمند به WebP</span>
                  </label>
                  
                  {uploadError && (
                    <div className="mb-2 p-2 bg-rose-50 text-rose-600 text-[11px] rounded-lg">
                      {uploadError}
                    </div>
                  )}

                  <div
                    className="relative"
                    onDragOver={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      const droppedFile = e.dataTransfer?.files?.[0];
                      if (droppedFile) handleImageFileChange(droppedFile);
                    }}
                  >
                    {uploadingImage ? (
                      <div className="h-28 border-2 border-dashed border-[#EA3788] bg-pink-50/50 rounded-2xl flex flex-col items-center justify-center gap-2 text-center p-3">
                        <Loader2 className="w-6 h-6 animate-spin text-[#EA3788]" />
                        <span className="text-xs font-bold text-[#EA3788]">
                          در حال پردازش، ریسایز و فشرده‌سازی WebP...
                        </span>
                      </div>
                    ) : formData.imageUrl && formData.imageUrl !== '/demo-assets/p-1.png' ? (
                      <div className="h-28 border border-gray-200 bg-gray-50 rounded-2xl p-2 flex items-center gap-3">
                        <img
                          src={formData.imageUrl}
                          alt="پیش‌نمایش تصویر"
                          className="w-24 h-24 object-contain rounded-xl bg-white border border-gray-100 p-1"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5 text-emerald-600 font-bold text-[11px] mb-1">
                            <Check className="w-3.5 h-3.5" />
                            <span>تصویر بهینه‌شده آماده است</span>
                          </div>
                          <div className="text-[10px] text-gray-400 truncate dir-ltr text-right font-mono mb-2">
                            {formData.imageUrl}
                          </div>
                          <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-gray-100 border border-gray-200 rounded-lg text-[11px] font-bold text-gray-700 transition-colors shadow-2xs">
                            <UploadCloud className="w-3.5 h-3.5 text-[#EA3788]" />
                            <span>تعویض تصویر</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                e.target.value = '';
                                handleImageFileChange(f);
                              }}
                            />
                          </label>
                        </div>
                      </div>
                    ) : (
                      <label className="h-28 border-2 border-dashed border-gray-200 hover:border-[#EA3788] bg-gray-50/70 hover:bg-pink-50/30 rounded-2xl flex flex-col items-center justify-center gap-1.5 text-center p-3 cursor-pointer transition-colors">
                        <UploadCloud className="w-6 h-6 text-[#EA3788]" />
                        <span className="text-xs font-bold text-gray-700">
                          برای انتخاب عکس محصول کلیک کنید
                        </span>
                        <span className="text-[10px] text-gray-400">
                          یا فایل تصویر را بکشید و رها کنید (JPG, PNG, WebP)
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            e.target.value = '';
                            handleImageFileChange(f);
                          }}
                        />
                      </label>
                    )}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-gray-700 font-bold mb-1">توضیحات محصول</label>
                <textarea
                  rows="3"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="توضیحات و ویژگی‌های اصلی کالا..."
                  className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#EA3788] focus:bg-white"
                ></textarea>
              </div>

              {/* Special Flags */}
              <div className="flex flex-wrap gap-6 pt-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.isAmazingOffer}
                    onChange={(e) => setFormData({ ...formData, isAmazingOffer: e.target.checked })}
                    className="w-4 h-4 text-[#EA3788] rounded focus:ring-[#EA3788]"
                  />
                  <span className="font-bold text-gray-700">نمایش در پیشنهاد شگفت‌انگیز</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.isInstantOffer}
                    onChange={(e) => setFormData({ ...formData, isInstantOffer: e.target.checked })}
                    className="w-4 h-4 text-[#0CC7A1] rounded focus:ring-[#0CC7A1]"
                  />
                  <span className="font-bold text-gray-700">نمایش در پیشنهاد لحظه‌ای هیرو</span>
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-gray-600 hover:bg-gray-100 font-bold"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-[#EA3788] hover:bg-[#d62677] text-white font-bold rounded-xl shadow-md shadow-pink-500/20"
                >
                  {editingProduct ? 'ذخیره تغییرات' : 'ثبت محصول'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Excel Bulk Import Modal */}
      {excelModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto border border-gray-100 shadow-2xl relative">
            <div className="flex justify-between items-center pb-4 border-b border-gray-100">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shadow-xs">
                  <FileSpreadsheet className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-black text-lg text-gray-800">
                    ورود دسته‌جمعی محصولات با اکسل
                  </h3>
                  <p className="text-xs text-gray-500">
                    ثبت و به‌روزرسانی هوشمند کالاها با فایل XLSX، XLS یا CSV
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setExcelModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 p-2 rounded-xl hover:bg-gray-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-5 space-y-5">
              {/* Step 1: Download Template */}
              <div className="bg-gradient-to-r from-emerald-50 to-teal-50/50 border border-emerald-100/80 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div>
                  <h4 className="text-xs font-black text-emerald-900 flex items-center gap-1.5">
                    <Download className="w-4 h-4 text-emerald-600" />
                    <span>مرحله ۱: دانلود فایل نمونه اکسل</span>
                  </h4>
                  <p className="text-[11px] text-emerald-700/80 mt-0.5">
                    فایل نمونه شامل ستون‌های استاندارد و چند ردیف نمونه آماده است.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleDownloadTemplate}
                  disabled={downloadingTemplate}
                  className="w-full sm:w-auto px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all flex items-center justify-center gap-1.5 shrink-0"
                >
                  {downloadingTemplate ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Download className="w-3.5 h-3.5" />
                  )}
                  <span>دانلود فایل نمونه (.xlsx)</span>
                </button>
              </div>

              {/* Step 2: Upload File */}
              <form onSubmit={handleExcelUpload} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-2">
                    مرحله ۲: انتخاب و بارگذاری فایل اکسل شما
                  </label>
                  
                  <div className="relative">
                    <input
                      type="file"
                      id="excel-file-input"
                      accept=".xlsx, .xls, .csv, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel"
                      onChange={(e) => {
                        setExcelFile(e.target.files?.[0] || null);
                        setExcelError('');
                      }}
                      className="hidden"
                    />
                    <label
                      htmlFor="excel-file-input"
                      className={`h-36 border-2 border-dashed rounded-2xl flex flex-col items-center justify-center gap-2 text-center p-4 cursor-pointer transition-all ${
                        excelFile
                          ? 'border-emerald-500 bg-emerald-50/30'
                          : 'border-gray-200 hover:border-emerald-400 bg-gray-50/60 hover:bg-emerald-50/20'
                      }`}
                    >
                      {excelFile ? (
                        <>
                          <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
                            <FileSpreadsheet className="w-5 h-5" />
                          </div>
                          <div>
                            <span className="text-xs font-bold text-gray-800 block dir-ltr">
                              {excelFile.name}
                            </span>
                            <span className="text-[10px] text-gray-500">
                              {(excelFile.size / 1024).toFixed(1)} کیلوبایت • برای تغییر کلیک کنید
                            </span>
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="w-10 h-10 rounded-full bg-gray-100 text-gray-400 flex items-center justify-center">
                            <FileUp className="w-5 h-5 text-emerald-600" />
                          </div>
                          <div>
                            <span className="text-xs font-bold text-gray-700 block">
                              برای انتخاب فایل اکسل کلیک کنید
                            </span>
                            <span className="text-[10px] text-gray-400">
                              پشتیبانی از فرمت‌های XLSX، XLS و CSV (حداکثر ۱۵ مگابایت)
                            </span>
                          </div>
                        </>
                      )}
                    </label>
                  </div>
                </div>

                {/* Error Banner */}
                {excelError && (
                  <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-2 text-rose-700 text-xs font-bold">
                    <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
                    <span>{excelError}</span>
                  </div>
                )}

                {/* Stats Report Card */}
                {excelStats && (
                  <div className="p-4 bg-gray-50 border border-gray-200 rounded-2xl space-y-3">
                    <div className="flex items-center gap-2 text-emerald-700 font-bold text-xs">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span>نتیجه پردازش فایل اکسل:</span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      <div className="bg-white p-2.5 rounded-xl border border-gray-200/80 text-center">
                        <span className="text-[10px] text-gray-500 block">کل ردیف‌ها</span>
                        <span className="text-sm font-black text-gray-800 font-faNum">{excelStats.totalRows}</span>
                      </div>
                      <div className="bg-emerald-50/70 p-2.5 rounded-xl border border-emerald-200/80 text-center">
                        <span className="text-[10px] text-emerald-700 block">محصول جدید</span>
                        <span className="text-sm font-black text-emerald-700 font-faNum">{excelStats.created}</span>
                      </div>
                      <div className="bg-blue-50/70 p-2.5 rounded-xl border border-blue-200/80 text-center">
                        <span className="text-[10px] text-blue-700 block">ویرایش شده</span>
                        <span className="text-sm font-black text-blue-700 font-faNum">{excelStats.updated}</span>
                      </div>
                      <div className={`p-2.5 rounded-xl border text-center ${
                        excelStats.failed > 0 
                          ? 'bg-rose-50/70 border-rose-200/80' 
                          : 'bg-gray-50 border-gray-200'
                      }`}>
                        <span className={`text-[10px] block ${excelStats.failed > 0 ? 'text-rose-700' : 'text-gray-500'}`}>
                          ناموفق
                        </span>
                        <span className={`text-sm font-black font-faNum ${excelStats.failed > 0 ? 'text-rose-700' : 'text-gray-400'}`}>
                          {excelStats.failed}
                        </span>
                      </div>
                    </div>

                    {/* Category Creation & Sync Badge */}
                    {(excelStats.categoriesCreated !== undefined || excelStats.categoriesUpdated !== undefined) && (
                      <div className="flex items-center justify-between p-2.5 bg-emerald-50/80 border border-emerald-200/80 rounded-xl text-emerald-800 text-[11px] font-bold">
                        <div className="flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                          <span>دسته‌بندی‌های پایگاه داده:</span>
                        </div>
                        <div className="flex items-center gap-2 font-faNum">
                          <span className="bg-emerald-100/90 px-2 py-0.5 rounded-md text-emerald-800">
                            {excelStats.categoriesCreated || 0} دسته جدید ساخته شد
                          </span>
                          <span className="bg-white px-2 py-0.5 rounded-md text-emerald-700 border border-emerald-200/60">
                            {excelStats.categoriesUpdated || 0} همگام‌سازی شد
                          </span>
                        </div>
                      </div>
                    )}

                    {excelStats.errors && excelStats.errors.length > 0 && (
                      <div className="mt-2 max-h-32 overflow-y-auto space-y-1 text-[11px] text-rose-700 bg-rose-50/60 p-2.5 rounded-xl border border-rose-100">
                        <span className="font-bold block text-[10px] text-rose-800 mb-1">خطاهای جزئی رخ داده:</span>
                        {excelStats.errors.map((err, idx) => (
                          <div key={idx} className="flex items-center gap-1.5">
                            <span className="font-faNum font-bold">ردیف {err.row}:</span>
                            <span>{err.name} - {err.reason}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Helpful Guidelines */}
                <div className="p-3 bg-amber-50/60 border border-amber-200/70 rounded-xl text-[11px] text-amber-900 space-y-1">
                  <div className="font-bold flex items-center gap-1 text-amber-800">
                    <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                    <span>نکات مهم هنگام بارگذاری اکسل:</span>
                  </div>
                  <ul className="list-disc list-inside space-y-0.5 text-amber-800/90 text-[10.5px]">
                    <li>ستون‌های <strong>نام محصول</strong> و <strong>قیمت اصلی</strong> الزامی هستند.</li>
                    <li>سیستم ارقام فارسی و جداکننده هزارگان (کاما) را به طور خودکار تشخیص داده و تمیز می‌کند.</li>
                    <li>اگر محصولی با همان نام یا شناسه وجود داشته باشد، مشخصات و قیمت آن <strong>به‌روزرسانی</strong> می‌شود.</li>
                  </ul>
                </div>

                <div className="flex justify-end gap-3 pt-3 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={() => setExcelModalOpen(false)}
                    className="px-4 py-2.5 rounded-xl text-gray-600 hover:bg-gray-100 font-bold text-xs"
                  >
                    بستن
                  </button>
                  <button
                    type="submit"
                    disabled={uploadingExcel || !excelFile}
                    className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-md shadow-emerald-600/20 transition-all flex items-center gap-2"
                  >
                    {uploadingExcel ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>در حال پردازش و ثبت محصولات...</span>
                      </>
                    ) : (
                      <>
                        <FileSpreadsheet className="w-4 h-4" />
                        <span>بارگذاری و اجرای فایل اکسل</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Delete All Products Confirmation Modal */}
      {deleteAllModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-rose-100 flex flex-col gap-5 relative">
            <button
              onClick={() => !deletingAll && setDeleteAllModalOpen(false)}
              className="absolute top-5 left-5 p-1.5 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-rose-100 flex items-center justify-center text-rose-600 shrink-0">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-black text-gray-800">حذف همگانی تمام محصولات</h3>
                <p className="text-xs text-rose-600 font-bold mt-0.5">عملیات حساس و غیرقابل بازگشت</p>
              </div>
            </div>

            <div className="bg-rose-50 border border-rose-200/80 p-3.5 rounded-2xl text-xs text-rose-900 leading-relaxed">
              هشدار: با تایید این بخش، <strong>کلیه محصولات موجود در فروشگاه</strong> به صورت یکجا و کامل از دیتابیس پاک خواهند شد. برای تایید این عملیات، لطفاً رمز عبور امنیتی را وارد نمایید.
            </div>

            {deleteAllError && (
              <div className="p-3 bg-red-100 border border-red-200 text-red-700 text-xs font-bold rounded-xl flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{deleteAllError}</span>
              </div>
            )}

            <form onSubmit={handleDeleteAllConfirm} className="flex flex-col gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  رمز عبور امنیتی:
                </label>
                <input
                  type="password"
                  value={securityCode}
                  onChange={(e) => setDeleteAllError('') || setSecurityCode(e.target.value)}
                  placeholder="رمز عبور امنیتی را وارد کنید..."
                  autoFocus
                  disabled={deletingAll}
                  className="w-full px-4 py-2.5 text-sm border border-gray-200 rounded-xl focus:border-rose-500 focus:ring-2 focus:ring-rose-200 outline-hidden transition-all text-center tracking-widest font-mono"
                />
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setDeleteAllModalOpen(false)}
                  disabled={deletingAll}
                  className="flex-1 py-2.5 rounded-xl text-xs font-bold bg-gray-100 hover:bg-gray-200 text-gray-700 transition-colors"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  disabled={deletingAll || !securityCode.trim()}
                  className="flex-1 py-2.5 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white shadow-md shadow-rose-600/20 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {deletingAll ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>در حال حذف...</span>
                    </>
                  ) : (
                    <>
                      <Trash2 className="w-4 h-4" />
                      <span>حذف قطعی همه محصولات</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
