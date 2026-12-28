import React, { useState, useEffect, useRef } from 'react';
import {
  UploadCloud,
  Images,
  Trash2,
  Copy,
  Check,
  Search,
  Sparkles,
  Maximize2,
  X,
  Loader2,
  HardDrive,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  RefreshCw,
  Zap,
} from 'lucide-react';
import {
  adminGetMedia,
  adminBulkUploadMedia,
  adminDeleteMedia,
  adminBulkDeleteMedia,
  adminOptimizeExistingMedia,
} from '../../services/api';

function formatBytes(bytes, decimals = 1) {
  if (!bytes || bytes === 0) return '۰ بایت';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['بایت', 'کیلوبایت', 'مگابایت', 'گیگابایت'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  const num = parseFloat((bytes / Math.pow(k, i)).toFixed(dm));
  return `${num} ${sizes[i]}`;
}

export default function AdminMediaPage() {
  const [mediaList, setMediaList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, pages: 1 });
  const [stats, setStats] = useState({
    totalImages: 0,
    totalOriginalBytes: 0,
    totalOptimizedBytes: 0,
    totalSavedBytes: 0,
    overallSavingsPercent: 0,
  });

  // Upload States
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [dragActive, setDragActive] = useState(false);
  const [uploadResult, setUploadResult] = useState(null);

  // Bulk Selection & Actions
  const [selectedIds, setSelectedIds] = useState([]);
  const [optimizingExisting, setOptimizingExisting] = useState(false);
  const [optimizeResult, setOptimizeResult] = useState(null);

  // Copy Feedback & Preview Lightbox
  const [copiedId, setCopiedId] = useState(null);
  const [previewItem, setPreviewItem] = useState(null);
  const [feedback, setFeedback] = useState({ message: '', type: '' });

  const fileInputRef = useRef(null);

  const fetchMedia = async (currentPage = 1, currentSearch = search) => {
    setLoading(true);
    try {
      const res = await adminGetMedia({ page: currentPage, limit: 36, search: currentSearch });
      if (res.success) {
        setMediaList(res.media || []);
        setPagination(res.pagination || { total: 0, pages: 1 });
        if (res.stats) setStats(res.stats);
      }
    } catch (err) {
      console.error('Fetch media failed:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMedia(page, search);
  }, [page]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchMedia(1, search);
  };

  const handleFileSelect = (files) => {
    const valid = Array.from(files).filter((f) => f.type.startsWith('image/'));
    if (valid.length === 0) {
      alert('لطفاً فقط فایل‌های تصویری معتبر انتخاب کنید.');
      return;
    }
    setSelectedFiles(valid);
    setUploadResult(null);
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFileSelect(e.dataTransfer.files);
    }
  };

  const handleStartUpload = async () => {
    if (selectedFiles.length === 0) return;
    setUploading(true);
    setUploadProgress(0);

    const BATCH_SIZE = 1;
    const totalFiles = selectedFiles.length;
    const batches = [];
    for (let i = 0; i < totalFiles; i += BATCH_SIZE) {
      batches.push(selectedFiles.slice(i, i + BATCH_SIZE));
    }

    let aggregatedStats = {
      count: 0,
      batchOriginalSize: 0,
      batchOptimizedSize: 0,
      totalSavedBytes: 0,
      overallSavingsPercent: 0,
    };

    try {
      for (let bIndex = 0; bIndex < batches.length; bIndex++) {
        const batch = batches[bIndex];
        const res = await adminBulkUploadMedia(batch, (percent) => {
          const baseProgress = (bIndex / batches.length) * 100;
          const currentBatchProgress = percent / batches.length;
          setUploadProgress(Math.min(99, Math.round(baseProgress + currentBatchProgress)));
        });

        if (res.success && res.stats) {
          aggregatedStats.count += res.stats.count || 0;
          aggregatedStats.batchOriginalSize += res.stats.batchOriginalSize || 0;
          aggregatedStats.batchOptimizedSize += res.stats.batchOptimizedSize || 0;
          aggregatedStats.totalSavedBytes += res.stats.totalSavedBytes || 0;
        }
      }

      setUploadProgress(100);
      if (aggregatedStats.batchOriginalSize > 0) {
        aggregatedStats.overallSavingsPercent = Math.round(
          (aggregatedStats.totalSavedBytes / aggregatedStats.batchOriginalSize) * 100
        );
      }

      setUploadResult(aggregatedStats);
      setSelectedFiles([]);
      setFeedback({
        message: `${aggregatedStats.count} تصویر با موفقیت بهینه‌سازی و ذخیره شد.`,
        type: 'success',
      });
      fetchMedia(1, '');
    } catch (err) {
      console.error('Upload failed:', err);
      alert(err.response?.data?.message || 'خطا در آپلود و بهینه‌سازی دسته‌جمعی تصاویر.');
      fetchMedia(1, '');
    } finally {
      setUploading(false);
    }
  };

  const handleCopyUrl = (url, id) => {
    const fullUrl = `${window.location.origin}${url}`;
    navigator.clipboard.writeText(fullUrl).then(() => {
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2500);
    });
  };

  const handleDeleteSingle = async (id) => {
    if (!window.confirm('آیا از حذف این تصویر اطمینان دارید؟')) return;
    try {
      await adminDeleteMedia(id);
      setFeedback({ message: 'تصویر با موفقیت حذف شد.', type: 'success' });
      fetchMedia(page, search);
      setTimeout(() => setFeedback({ message: '', type: '' }), 3000);
    } catch (err) {
      alert('خطا در حذف تصویر.');
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    if (!window.confirm(`آیا از حذف ${selectedIds.length} تصویر انتخاب شده اطمینان دارید؟`)) return;
    try {
      await adminBulkDeleteMedia(selectedIds);
      setSelectedIds([]);
      setFeedback({ message: 'تصاویر انتخاب شده با موفقیت حذف شدند.', type: 'success' });
      fetchMedia(page, search);
      setTimeout(() => setFeedback({ message: '', type: '' }), 3000);
    } catch (err) {
      alert('خطا در حذف گروهی تصاویر.');
    }
  };

  const handleOptimizeExisting = async () => {
    if (!window.confirm('آیا مایلید تمامی تصاویر موجود در سرور و دارایی‌های سایت به صورت خودکار اسکن، بهینه‌سازی و به فرمت پرسرعت WebP تبدیل شوند؟')) return;
    setOptimizingExisting(true);
    setOptimizeResult(null);
    try {
      const res = await adminOptimizeExistingMedia();
      if (res.success) {
        setOptimizeResult(res);
        setFeedback({ message: res.message, type: 'success' });
        fetchMedia(1, '');
      }
    } catch (err) {
      console.error(err);
      alert('خطا در بهینه‌سازی تصاویر موجود سرور.');
    } finally {
      setOptimizingExisting(false);
    }
  };

  const toggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === mediaList.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(mediaList.map((m) => m._id));
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Top Action Bar */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-pink-50 text-[#EA3788] flex items-center justify-center shadow-xs">
              <Images className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl font-black text-gray-800">گالری و مدیریت رسانه</h1>
              <p className="text-xs text-gray-500 mt-0.5">
                آپلود دسته‌جمعی و بهینه‌سازی خودکار با نسل جدید WebP (کاهش حجم فوق‌العاده بدون افت کیفیت)
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto">
          {/* Optimize Existing Images Button */}
          <button
            type="button"
            onClick={handleOptimizeExisting}
            disabled={optimizingExisting}
            className="flex-1 lg:flex-initial px-4 py-2.5 rounded-xl font-bold text-xs bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white shadow-md shadow-purple-500/20 transition-all flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {optimizingExisting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4 text-yellow-300" />
            )}
            <span>بهینه‌سازی تصاویر موجود در سرور</span>
          </button>

          {/* Refresh */}
          <button
            type="button"
            onClick={() => fetchMedia(page, search)}
            className="p-2.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-gray-600 transition-colors"
            title="بروزرسانی گالری"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Feedback Alert */}
      {feedback.message && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold rounded-2xl flex items-center justify-between animate-in fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>{feedback.message}</span>
          </div>
          <button onClick={() => setFeedback({ message: '', type: '' })} className="text-emerald-700 hover:text-emerald-900">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Storage & Compression Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white p-4 rounded-3xl border border-gray-100 shadow-sm flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-pink-50 text-[#EA3788] flex items-center justify-center shrink-0">
            <Images className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] font-bold text-gray-400 block">کل تصاویر گالری</span>
            <span className="text-lg font-black text-gray-800 font-faNum">{stats.totalImages} عدد</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-3xl border border-gray-100 shadow-sm flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <HardDrive className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] font-bold text-gray-400 block">حجم اولیه قبل فشرده‌سازی</span>
            <span className="text-lg font-black text-gray-800 font-faNum">{formatBytes(stats.totalOriginalBytes)}</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-3xl border border-gray-100 shadow-sm flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <HardDrive className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] font-bold text-gray-400 block">حجم بهینه‌شده فعلی (WebP)</span>
            <span className="text-lg font-black text-gray-800 font-faNum">{formatBytes(stats.totalOptimizedBytes)}</span>
          </div>
        </div>

        <div className="bg-gradient-to-br from-emerald-50 to-teal-50/80 p-4 rounded-3xl border border-emerald-200/80 shadow-sm flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
            <Zap className="w-5 h-5 text-yellow-200" />
          </div>
          <div>
            <span className="text-[11px] font-bold text-emerald-800 block">میزان صرفه‌جویی در حجم</span>
            <div className="flex items-center gap-1.5">
              <span className="text-lg font-black text-emerald-700 font-faNum">{stats.overallSavingsPercent}٪</span>
              <span className="text-[10px] text-emerald-600 font-bold">({formatBytes(stats.totalSavedBytes)} صرفه‌جویی)</span>
            </div>
          </div>
        </div>
      </div>

      {/* Bulk Upload Dropzone Section */}
      <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <UploadCloud className="w-5 h-5 text-[#EA3788]" />
            <span className="font-black text-sm text-gray-800">آپلود دسته‌جمعی تصاویر</span>
          </div>
          <span className="text-xs text-gray-400">
            پشتیبانی از انتخاب همزمان تا ۵۰ عکس (JPG, PNG, WebP)
          </span>
        </div>

        {/* Dropzone */}
        <div
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-3xl p-6 sm:p-8 text-center cursor-pointer transition-all flex flex-col items-center justify-center gap-3 ${
            dragActive
              ? 'border-[#EA3788] bg-pink-50/40 scale-[0.99]'
              : 'border-gray-200 hover:border-[#EA3788]/60 bg-gray-50/60 hover:bg-pink-50/20'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/*"
            onChange={(e) => {
              const files = e.target.files;
              handleFileSelect(files);
              e.target.value = '';
            }}
            className="hidden"
          />

          <div className="w-14 h-14 rounded-2xl bg-pink-100 text-[#EA3788] flex items-center justify-center shadow-xs">
            <UploadCloud className="w-7 h-7" />
          </div>

          <div>
            <h3 className="font-bold text-sm text-gray-800">
              تصاویر خود را بکشید و اینجا رها کنید، یا برای انتخاب کلیک کنید
            </h3>
            <p className="text-xs text-gray-400 mt-1">
              تمامی عکس‌ها بلافاصله با موتور پیشرفته Sharp به فرمت بهینه WebP تبدیل و ابعاد آن متناسب می‌شود.
            </p>
          </div>
        </div>

        {/* Selected Files Preview & Upload Button */}
        {selectedFiles.length > 0 && (
          <div className="p-4 bg-pink-50/50 border border-pink-100 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-bold text-gray-800">
              <span className="w-2.5 h-2.5 rounded-full bg-[#EA3788] animate-pulse"></span>
              <span>{selectedFiles.length} تصویر برای بهینه‌سازی و آپلود آماده است.</span>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => setSelectedFiles([])}
                disabled={uploading}
                className="flex-1 sm:flex-initial px-3.5 py-2 text-xs font-bold text-gray-600 hover:bg-gray-200/60 rounded-xl transition-colors"
              >
                انصراف
              </button>
              <button
                type="button"
                onClick={handleStartUpload}
                disabled={uploading}
                className="flex-1 sm:flex-initial px-5 py-2 bg-[#EA3788] hover:bg-[#d62677] disabled:opacity-50 text-white text-xs font-bold rounded-xl shadow-md shadow-pink-500/20 transition-all flex items-center justify-center gap-2"
              >
                {uploading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>در حال بهینه‌سازی ({uploadProgress}٪)...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>شروع بهینه‌سازی و آپلود ({selectedFiles.length} فایل)</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* Upload Progress Bar */}
        {uploading && (
          <div className="space-y-1.5 pt-2">
            <div className="flex justify-between text-xs font-bold text-gray-600 font-faNum">
              <span>در حال ارسال و فشرده‌سازی در سرور...</span>
              <span>{uploadProgress}٪</span>
            </div>
            <div className="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#EA3788] to-[#0CC7A1] transition-all duration-300 rounded-full"
                style={{ width: `${uploadProgress}%` }}
              ></div>
            </div>
          </div>
        )}

        {/* Upload Batch Report */}
        {uploadResult && (
          <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 font-bold text-emerald-800">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>نتیجه آپلود: {uploadResult.count} تصویر بهینه‌سازی و ذخیره شد.</span>
            </div>
            <div className="flex items-center gap-3 font-faNum text-emerald-700">
              <span>حجم اولیه: <strong>{formatBytes(uploadResult.batchOriginalSize)}</strong></span>
              <span>← حجم جدید: <strong>{formatBytes(uploadResult.batchOptimizedSize)}</strong></span>
              <span className="px-2 py-0.5 bg-emerald-600 text-white rounded-lg font-bold">
                {uploadResult.overallSavingsPercent}٪ صرفه‌جویی
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Gallery Filter & Batch Controls */}
      <div className="bg-white p-4 rounded-3xl border border-gray-100 shadow-sm flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        {/* Search */}
        <form onSubmit={handleSearchSubmit} className="flex-1 relative">
          <Search className="w-4 h-4 text-gray-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="جستجو بر اساس نام فایل یا تصویر..."
            className="w-full pr-10 pl-4 py-2.5 bg-gray-50 border border-gray-200 rounded-2xl text-xs focus:outline-none focus:border-[#EA3788] focus:bg-white"
          />
        </form>

        {/* Bulk Selection Actions */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleSelectAll}
            className="px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs font-bold text-gray-700 hover:bg-gray-50 transition-colors"
          >
            {selectedIds.length === mediaList.length && mediaList.length > 0 ? 'عدم انتخاب' : 'انتخاب همه'}
          </button>

          {selectedIds.length > 0 && (
            <button
              type="button"
              onClick={handleBulkDelete}
              className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-xs transition-colors flex items-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>حذف ({selectedIds.length})</span>
            </button>
          )}
        </div>
      </div>

      {/* Gallery Grid */}
      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center gap-3">
          <Loader2 className="w-8 h-8 text-[#EA3788] animate-spin" />
          <span className="text-xs font-bold text-gray-500">در حال دریافت تصاویر گالری...</span>
        </div>
      ) : mediaList.length === 0 ? (
        <div className="py-20 text-center bg-white rounded-3xl border border-gray-100 p-8">
          <Images className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <h3 className="font-black text-base text-gray-700">هنوز تصویری در گالری ثبت نشده است</h3>
          <p className="text-xs text-gray-400 mt-1">
            با استفاده از بخش بالای صفحه، تصاویر دلخواه خود را آپلود کنید یا دکمه «بهینه‌سازی تصاویر موجود» را بزنید.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5">
          {mediaList.map((item) => {
            const isSelected = selectedIds.includes(item._id);
            const isCopied = copiedId === item._id;

            return (
              <div
                key={item._id}
                className={`group relative bg-white rounded-2xl border transition-all overflow-hidden flex flex-col ${
                  isSelected ? 'border-[#EA3788] ring-2 ring-[#EA3788]/20' : 'border-gray-100 hover:shadow-md'
                }`}
              >
                {/* Select Checkbox */}
                <button
                  type="button"
                  onClick={() => toggleSelect(item._id)}
                  className={`absolute top-2 right-2 z-10 w-5 h-5 rounded-lg border flex items-center justify-center transition-all ${
                    isSelected
                      ? 'bg-[#EA3788] border-[#EA3788] text-white'
                      : 'bg-white/80 backdrop-blur-xs border-gray-300 opacity-0 group-hover:opacity-100 text-transparent'
                  }`}
                >
                  <Check className="w-3.5 h-3.5" />
                </button>

                {/* Savings Badge */}
                {item.savingsPercent > 0 && (
                  <span className="absolute top-2 left-2 z-10 px-1.5 py-0.5 rounded-md bg-emerald-600/90 backdrop-blur-xs text-white text-[9px] font-bold font-faNum shadow-2xs">
                    {item.savingsPercent}٪ کمتر
                  </span>
                )}

                {/* Image Thumbnail */}
                <div
                  onClick={() => setPreviewItem(item)}
                  className="aspect-square bg-gray-50 overflow-hidden cursor-pointer relative"
                >
                  <img
                    src={item.url}
                    alt={item.originalName}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setPreviewItem(item);
                      }}
                      className="w-8 h-8 rounded-full bg-white/90 hover:bg-white text-gray-800 flex items-center justify-center shadow-md transition-transform hover:scale-110"
                      title="بزرگ‌نمایی"
                    >
                      <Maximize2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* File Details & Actions */}
                <div className="p-2.5 flex-1 flex flex-col justify-between space-y-2">
                  <div>
                    <span
                      className="block text-[11px] font-bold text-gray-800 truncate"
                      title={item.originalName}
                    >
                      {item.originalName}
                    </span>
                    <div className="flex items-center justify-between text-[10px] text-gray-400 font-faNum mt-1">
                      <span>{item.width && item.height ? `${item.width}×${item.height}` : 'WebP'}</span>
                      <span className="font-bold text-gray-600">{formatBytes(item.optimizedSize)}</span>
                    </div>
                  </div>

                  {/* Actions Bar */}
                  <div className="flex items-center gap-1.5 pt-1.5 border-t border-gray-100">
                    <button
                      type="button"
                      onClick={() => handleCopyUrl(item.url, item._id)}
                      className={`flex-1 py-1.5 px-2 rounded-lg text-[10px] font-bold flex items-center justify-center gap-1 transition-all ${
                        isCopied
                          ? 'bg-emerald-600 text-white'
                          : 'bg-gray-100 hover:bg-pink-50 text-gray-700 hover:text-[#EA3788]'
                      }`}
                      title="کپی آدرس تصویر برای استفاده در محصولات یا اکسل"
                    >
                      {isCopied ? (
                        <>
                          <Check className="w-3 h-3" />
                          <span>کپی شد!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>کپی لینک</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteSingle(item._id)}
                      className="p-1.5 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                      title="حذف تصویر"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {pagination.pages > 1 && (
        <div className="flex justify-center items-center gap-2 pt-4">
          {Array.from({ length: pagination.pages }, (_, i) => i + 1).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPage(p)}
              className={`w-9 h-9 rounded-xl font-bold text-xs font-faNum transition-all ${
                page === p
                  ? 'bg-[#EA3788] text-white shadow-xs'
                  : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      )}

      {/* Preview Lightbox Modal */}
      {previewItem && (
        <div
          onClick={() => setPreviewItem(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-3xl w-full p-6 max-h-[90vh] overflow-y-auto border border-gray-100 shadow-2xl relative space-y-4"
          >
            <div className="flex justify-between items-center pb-3 border-b border-gray-100">
              <h3 className="font-bold text-sm text-gray-800 truncate pl-4" dir="ltr">
                {previewItem.originalName}
              </h3>
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                className="text-gray-400 hover:text-gray-600 p-1.5 rounded-xl hover:bg-gray-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-gray-50 rounded-2xl overflow-hidden flex items-center justify-center max-h-[500px]">
              <img
                src={previewItem.url}
                alt={previewItem.originalName}
                className="max-h-[500px] w-auto object-contain"
              />
            </div>

            {/* Metadata Badges */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center font-faNum">
              <div className="bg-gray-50 p-2.5 rounded-xl border border-gray-100">
                <span className="text-[10px] text-gray-400 block">ابعاد تصویر</span>
                <span className="text-xs font-bold text-gray-800">
                  {previewItem.width} × {previewItem.height}
                </span>
              </div>
              <div className="bg-gray-50 p-2.5 rounded-xl border border-gray-100">
                <span className="text-[10px] text-gray-400 block">حجم اولیه</span>
                <span className="text-xs font-bold text-gray-800">
                  {formatBytes(previewItem.originalSize)}
                </span>
              </div>
              <div className="bg-emerald-50 p-2.5 rounded-xl border border-emerald-100">
                <span className="text-[10px] text-emerald-600 block">حجم بهینه‌شده</span>
                <span className="text-xs font-bold text-emerald-800">
                  {formatBytes(previewItem.optimizedSize)}
                </span>
              </div>
              <div className="bg-blue-50 p-2.5 rounded-xl border border-blue-100">
                <span className="text-[10px] text-blue-600 block">صرفه‌جویی</span>
                <span className="text-xs font-bold text-blue-800">
                  {previewItem.savingsPercent}٪ کاهش حجم
                </span>
              </div>
            </div>

            {/* Direct URL Box */}
            <div className="flex items-center gap-2 p-2.5 bg-gray-50 border border-gray-200 rounded-xl">
              <input
                type="text"
                readOnly
                value={`${window.location.origin}${previewItem.url}`}
                className="w-full bg-transparent text-xs text-gray-600 outline-none font-mono dir-ltr"
              />
              <button
                type="button"
                onClick={() => handleCopyUrl(previewItem.url, previewItem._id)}
                className="px-3 py-1.5 bg-[#EA3788] hover:bg-[#d62677] text-white text-xs font-bold rounded-lg shrink-0 flex items-center gap-1"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>کپی</span>
              </button>
              <a
                href={previewItem.url}
                target="_blank"
                rel="noreferrer"
                className="p-1.5 text-gray-500 hover:text-gray-800 rounded-lg hover:bg-gray-200/50"
                title="مشاهده مستقیم فایل"
              >
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
