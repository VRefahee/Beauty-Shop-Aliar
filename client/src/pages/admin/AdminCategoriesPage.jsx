import React, { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, X, Check, FolderTree, UploadCloud, Loader2, RotateCcw } from 'lucide-react';
import { 
  getCategories, 
  adminCreateCategory, 
  adminUpdateCategory, 
  adminDeleteCategory,
  adminUploadCategoryImage,
  adminSyncCategories
} from '../../services/api';

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [feedback, setFeedback] = useState({ message: '', type: '' });
  const [syncing, setSyncing] = useState(false);

  const handleSync = async () => {
    setSyncing(true);
    try {
      const res = await adminSyncCategories();
      if (res.success) {
        setFeedback({
          message: res.message || 'همگام‌سازی دسته‌بندی‌ها با موفقیت انجام شد.',
          type: 'success',
        });
        await fetchCats();
      }
    } catch (err) {
      console.error('Error syncing categories:', err);
      alert('خطا در همگام‌سازی دسته‌بندی‌ها.');
    } finally {
      setSyncing(false);
    }
  };

  const initialForm = {
    nameFa: '',
    nameEn: '',
    slug: '',
    image: '/demo-assets/cat-1.png',
  };
  const [formData, setFormData] = useState(initialForm);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadError, setUploadError] = useState('');

  const handleImageFileChange = async (file) => {
    if (!file) return;
    setUploadError('');
    setUploadingImage(true);
    try {
      const res = await adminUploadCategoryImage(file);
      if (res.success && res.url) {
        setFormData((prev) => ({ ...prev, image: res.url }));
      }
    } catch (err) {
      console.error('Category image upload failed:', err);
      setUploadError(err.response?.data?.message || 'خطا در آپلود تصویر دسته‌بندی.');
    } finally {
      setUploadingImage(false);
    }
  };

  const fetchCats = async () => {
    setLoading(true);
    try {
      const res = await getCategories();
      setCategories(res.categories || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCats();
  }, []);

  const openAddModal = () => {
    setEditingCategory(null);
    setUploadError('');
    setFormData(initialForm);
    setModalOpen(true);
  };

  const openEditModal = (cat) => {
    setEditingCategory(cat);
    setUploadError('');
    setFormData({
      nameFa: cat.nameFa || '',
      nameEn: cat.nameEn || '',
      slug: cat.slug || '',
      image: cat.image || '/demo-assets/cat-1.png',
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.nameFa) {
      alert('نام فارسی دسته‌بندی الزامی است.');
      return;
    }

    try {
      if (editingCategory) {
        await adminUpdateCategory(editingCategory._id, formData);
        setFeedback({ message: 'دسته‌بندی با موفقیت ویرایش شد.', type: 'success' });
      } else {
        await adminCreateCategory(formData);
        setFeedback({ message: 'دسته‌بندی جدید با موفقیت اضافه شد.', type: 'success' });
      }
      setModalOpen(false);
      fetchCats();
      setTimeout(() => setFeedback({ message: '', type: '' }), 3000);
    } catch (err) {
      alert(err.response?.data?.message || 'خطا در ثبت دسته‌بندی.');
    }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`آیا از حذف دسته‌بندی «${name}» اطمینان دارید؟`)) return;
    try {
      await adminDeleteCategory(id);
      setFeedback({ message: 'دسته‌بندی با موفقیت حذف شد.', type: 'success' });
      fetchCats();
      setTimeout(() => setFeedback({ message: '', type: '' }), 3000);
    } catch (err) {
      alert('خطا در حذف دسته‌بندی.');
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black text-gray-800">مدیریت دسته‌بندی‌ها</h1>
          <p className="text-xs text-gray-500 mt-1">مدیریت گروه‌بندی محصولات آرایشی و مراقبتی</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleSync}
            disabled={syncing}
            className="bg-white hover:bg-gray-50 border border-gray-200 text-gray-700 px-3.5 py-2.5 rounded-xl font-bold text-xs shadow-xs transition-all flex items-center gap-1.5 disabled:opacity-50"
            title="ایجاد و همگام‌سازی دسته‌ها با محصولات موجود"
          >
            <RotateCcw className={`w-3.5 h-3.5 text-teal-600 ${syncing ? 'animate-spin' : ''}`} />
            <span>همگام‌سازی با محصولات</span>
          </button>
          <button
            type="button"
            onClick={openAddModal}
            className="bg-[#0CC7A1] hover:bg-[#0aa687] text-white px-4 py-2.5 rounded-xl font-bold text-xs shadow-md shadow-teal-500/20 transition-all flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            <span>افزودن دسته جدید</span>
          </button>
        </div>
      </div>

      {/* Feedback Alert */}
      {feedback.message && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold rounded-2xl flex items-center gap-2">
          <Check className="w-4 h-4" />
          <span>{feedback.message}</span>
        </div>
      )}

      {/* Table */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="text-center py-12 text-gray-400 text-xs">در حال بارگذاری دسته‌ها...</div>
        ) : categories.length === 0 ? (
          <div className="text-center py-12 text-gray-400 text-xs">هیچ دسته‌بندی یافت نشد.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-gray-50 text-gray-500 font-bold border-b border-gray-100">
                <tr>
                  <th className="py-3.5 px-4">آیکون</th>
                  <th className="py-3.5 px-4">نام فارسی</th>
                  <th className="py-3.5 px-4">نام انگلیسی</th>
                  <th className="py-3.5 px-4">شناسه (Slug)</th>
                  <th className="py-3.5 px-4 text-center">تعداد محصولات</th>
                  <th className="py-3.5 px-4 text-center">زیردسته‌ها</th>
                  <th className="py-3.5 px-4 text-center">عملیات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 font-medium">
                {categories.map((c) => (
                  <tr key={c._id} className="hover:bg-gray-50/50">
                    <td className="py-3 px-4">
                      <img
                        src={c.image || '/demo-assets/cat-1.png'}
                        alt={c.nameFa}
                        className="w-10 h-10 object-contain rounded-xl border border-gray-100 bg-gray-50 p-1"
                      />
                    </td>
                    <td className="py-3 px-4 font-bold text-gray-800">{c.nameFa}</td>
                    <td className="py-3 px-4 text-gray-500 font-mono">{c.nameEn || '-'}</td>
                    <td className="py-3 px-4 text-gray-500 font-mono">{c.slug}</td>
                    <td className="py-3 px-4 text-center">
                      <span className="bg-gray-100 text-gray-700 font-bold font-faNum px-2.5 py-1 rounded-full text-[11px]">
                        {c.itemCount ?? 0} کالا
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      {c.subcategories && c.subcategories.length > 0 ? (
                        <span className="bg-teal-50 text-teal-700 border border-teal-100 px-2 py-0.5 rounded-md text-[11px] font-faNum font-medium">
                          {c.subcategories.length} زیردسته
                        </span>
                      ) : (
                        <span className="text-gray-300">-</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(c)}
                          className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          title="ویرایش"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(c._id, c.nameFa)}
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

      {/* Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-gray-100">
            <div className="flex justify-between items-center mb-5 pb-3 border-b border-gray-100">
              <h2 className="text-base font-black text-gray-800">
                {editingCategory ? 'ویرایش دسته‌بندی' : 'افزودن دسته‌بندی جدید'}
              </h2>
              <button onClick={() => setModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 text-xs font-medium">
              <div>
                <label className="block text-gray-700 font-bold mb-1">نام فارسی دسته *</label>
                <input
                  type="text"
                  value={formData.nameFa}
                  onChange={(e) => setFormData({ ...formData, nameFa: e.target.value })}
                  placeholder="مثلاً محصولات آرایشی"
                  className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#0CC7A1]"
                  required
                />
              </div>

              <div>
                <label className="block text-gray-700 font-bold mb-1">نام انگلیسی</label>
                <input
                  type="text"
                  value={formData.nameEn}
                  onChange={(e) => setFormData({ ...formData, nameEn: e.target.value })}
                  placeholder="Makeup Products"
                  className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#0CC7A1] text-left dir-ltr"
                />
              </div>

              <div>
                <label className="block text-gray-700 font-bold mb-1">شناسه یکتا (Slug)</label>
                <input
                  type="text"
                  value={formData.slug}
                  onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                  placeholder="arayesh"
                  className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#0CC7A1] text-left dir-ltr"
                />
              </div>

              <div>
                <label className="block text-gray-700 font-bold mb-1 flex items-center justify-between">
                  <span>تصویر دسته‌بندی (بهینه‌سازی خودکار)</span>
                  <span className="text-[10px] text-emerald-600 font-normal">تبدیل به WebP</span>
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
                    <div className="h-24 border-2 border-dashed border-[#0CC7A1] bg-emerald-50/50 rounded-2xl flex flex-col items-center justify-center gap-1.5 text-center p-3">
                      <Loader2 className="w-5 h-5 animate-spin text-[#0CC7A1]" />
                      <span className="text-xs font-bold text-[#0CC7A1]">
                        در حال بهینه‌سازی و تبدیل به WebP...
                      </span>
                    </div>
                  ) : formData.image && formData.image !== '/demo-assets/cat-1.png' ? (
                    <div className="h-24 border border-gray-200 bg-gray-50 rounded-2xl p-2 flex items-center gap-3">
                      <img
                        src={formData.image}
                        alt="آیکون دسته"
                        className="w-20 h-20 object-contain rounded-xl bg-white border border-gray-100 p-1"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 text-emerald-600 font-bold text-[11px] mb-1">
                          <Check className="w-3.5 h-3.5" />
                          <span>تصویر دسته بارگذاری شد</span>
                        </div>
                        <div className="text-[10px] text-gray-400 truncate dir-ltr text-right font-mono mb-2">
                          {formData.image}
                        </div>
                        <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1 bg-white hover:bg-gray-100 border border-gray-200 rounded-lg text-[11px] font-bold text-gray-700 transition-colors shadow-2xs">
                          <UploadCloud className="w-3.5 h-3.5 text-[#0CC7A1]" />
                          <span>تغییر تصویر</span>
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
                    <label className="h-24 border-2 border-dashed border-gray-200 hover:border-[#0CC7A1] bg-gray-50/70 hover:bg-emerald-50/30 rounded-2xl flex flex-col items-center justify-center gap-1 text-center p-3 cursor-pointer transition-colors">
                      <UploadCloud className="w-5 h-5 text-[#0CC7A1]" />
                      <span className="text-xs font-bold text-gray-700">
                        انتخاب تصویر یا آیکون دسته
                      </span>
                      <span className="text-[10px] text-gray-400">
                        کلیک یا رها کردن عکس (تبدیل خودکار به WebP)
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

              <div className="flex justify-end gap-3 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-gray-600 font-bold"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#0CC7A1] hover:bg-[#0aa687] text-white font-bold rounded-xl shadow-sm"
                >
                  {editingCategory ? 'ذخیره تغییرات' : 'ثبت دسته'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
