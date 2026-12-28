import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Package, ShoppingBag, FolderTree, TrendingUp, CheckCircle, Clock } from 'lucide-react';
import { getProducts, getCategories, adminGetOrders } from '../../services/api';
import { formatPrice } from '../../utils/formatters';

export default function AdminDashboardPage() {
  const [stats, setStats] = useState({
    productsCount: 0,
    categoriesCount: 0,
    ordersCount: 0,
    totalSales: 0,
  });
  const [recentOrders, setRecentOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [prodData, catData, orderData] = await Promise.all([
          getProducts({ limit: 1 }),
          getCategories(),
          adminGetOrders(),
        ]);

        const orders = orderData.orders || [];
        const totalSales = orders.reduce((sum, o) => sum + (o.finalAmount || 0), 0);

        setStats({
          productsCount: prodData.pagination?.total || 0,
          categoriesCount: catData.categories?.length || 0,
          ordersCount: orders.length,
          totalSales,
        });

        setRecentOrders(orders.slice(0, 5));
      } catch (err) {
        console.error('Error loading dashboard stats:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black text-gray-800">پیشخوان مدیریت</h1>
          <p className="text-xs text-gray-500 mt-1">خلاصه وضعیت سفارشات و فروشگاه بیوتی‌شاپ</p>
        </div>
        <Link
          to="/admin/products"
          className="bg-[#EA3788] hover:bg-[#d62677] text-white px-4 py-2.5 rounded-xl font-bold text-xs shadow-md shadow-pink-500/20 transition-all flex items-center gap-2"
        >
          <Package className="w-4 h-4" />
          <span>افزودن محصول جدید</span>
        </Link>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs font-bold text-gray-400">تعداد محصولات فعال</div>
            <div className="text-2xl font-black text-gray-800 mt-1">{stats.productsCount}</div>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-pink-50 text-[#EA3788] flex items-center justify-center">
            <Package className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs font-bold text-gray-400">تعداد دسته‌بندی‌ها</div>
            <div className="text-2xl font-black text-gray-800 mt-1">{stats.categoriesCount}</div>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-teal-50 text-[#0CC7A1] flex items-center justify-center">
            <FolderTree className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs font-bold text-gray-400">کل سفارشات ثبت شده</div>
            <div className="text-2xl font-black text-gray-800 mt-1">{stats.ordersCount}</div>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center">
            <ShoppingBag className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs font-bold text-gray-400">مجموع فروش</div>
            <div className="text-xl font-black text-gray-800 mt-1">{formatPrice(stats.totalSales)}</div>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <TrendingUp className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Recent Orders Table */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-base font-black text-gray-800">آخرین سفارشات مشتریان</h2>
          <Link to="/admin/orders" className="text-xs font-bold text-[#EA3788] hover:underline">
            مشاهده تمام سفارشات
          </Link>
        </div>

        {loading ? (
          <div className="text-center py-8 text-gray-400 text-xs">در حال بارگذاری...</div>
        ) : recentOrders.length === 0 ? (
          <div className="text-center py-8 text-gray-400 text-xs">هیچ سفارشی ثبت نشده است.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-gray-50 text-gray-500 font-bold border-y border-gray-100">
                <tr>
                  <th className="py-3 px-4">کد سفارش</th>
                  <th className="py-3 px-4">نام مشتری</th>
                  <th className="py-3 px-4">شماره تماس</th>
                  <th className="py-3 px-4">مبلغ نهایی</th>
                  <th className="py-3 px-4">وضعیت</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 font-medium">
                {recentOrders.map((o) => (
                  <tr key={o._id} className="hover:bg-gray-50/60">
                    <td className="py-3 px-4 font-mono font-bold text-[#EA3788]">{o.trackingCode}</td>
                    <td className="py-3 px-4">{o.customer?.name}</td>
                    <td className="py-3 px-4 font-mono">{o.customer?.phone}</td>
                    <td className="py-3 px-4 font-bold">{formatPrice(o.finalAmount)}</td>
                    <td className="py-3 px-4">
                      {(() => {
                        const statusMap = {
                          pending: { label: 'در انتظار پرداخت', style: 'bg-yellow-50 text-yellow-700' },
                          processing: { label: 'در حال پردازش', style: 'bg-blue-50 text-blue-700' },
                          packed: { label: 'بسته‌بندی شده', style: 'bg-indigo-50 text-indigo-700' },
                          shipped: { label: 'ارسال شده', style: 'bg-purple-50 text-purple-700' },
                          delivered: { label: 'تحویل داده شده', style: 'bg-emerald-50 text-emerald-700' },
                          cancelled: { label: 'لغو شده', style: 'bg-rose-50 text-rose-700' },
                        };
                        const info = statusMap[o.status] || { label: o.status, style: 'bg-gray-50 text-gray-700' };
                        return (
                          <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${info.style}`}>
                            {info.label}
                          </span>
                        );
                      })()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
