import React from 'react';
import { NavLink, Outlet, Link, useNavigate } from 'react-router-dom';
import { 
  Package, 
  FolderTree, 
  ShoppingBag, 
  Settings, 
  Store, 
  LogOut, 
  LayoutDashboard,
  Menu,
  X,
  ShieldCheck,
  Images
} from 'lucide-react';
import { useAuthStore } from '../../store/useAuthStore';
import SEO from '../../components/common/SEO';

export default function AdminLayout() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = React.useState(false);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const navItems = [
    { to: '/admin', end: true, label: 'داشبورد و آمار', icon: LayoutDashboard },
    { to: '/admin/products', label: 'مدیریت محصولات', icon: Package },
    { to: '/admin/media', label: 'گالری و مدیریت رسانه', icon: Images },
    { to: '/admin/categories', label: 'مدیریت دسته‌بندی‌ها', icon: FolderTree },
    { to: '/admin/orders', label: 'سفارشات جدید', icon: ShoppingBag },
    { to: '/admin/settings', label: 'تنظیمات اولیه سایت', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col font-sans">
      <SEO title="پنل مدیریت فروشگاه" noIndex={true} />
      {/* Top Navbar */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-30 px-4 sm:px-6 py-3 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="md:hidden p-2 text-gray-600 hover:text-[#EA3788] rounded-lg"
          >
            {sidebarOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
          <div className="flex items-center gap-2.5">
            <img src="/demo-assets/logo.png" alt="سلورا بیوتی" className="h-10 w-auto object-contain drop-shadow-xs" />
            <span className="font-black text-lg text-gray-800">پنل مدیریت سلورا بیوتی</span>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <Link
            to="/"
            className="flex items-center gap-1.5 text-xs font-bold text-gray-600 hover:text-[#EA3788] bg-gray-50 px-3 py-2 rounded-xl border border-gray-200 transition-colors"
          >
            <Store className="w-4 h-4" />
            <span className="hidden sm:inline">مشاهده فروشگاه</span>
          </Link>
          
          <div className="flex items-center gap-2 pr-3 border-r border-gray-200">
            <div className="w-8 h-8 rounded-full bg-pink-100 text-[#EA3788] flex items-center justify-center font-bold text-xs">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div className="hidden sm:block text-right">
              <div className="text-xs font-black text-gray-800">{user?.name || 'مدیر سایت'}</div>
              <div className="text-[10px] text-gray-400">دسترسی ادمین ارشد</div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Area */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* Sidebar */}
        <aside
          className={`fixed md:static inset-y-0 right-0 z-20 w-64 bg-white border-l border-gray-200 flex flex-col justify-between transform transition-transform duration-300 ease-in-out md:translate-x-0 ${
            sidebarOpen ? 'translate-x-0' : 'translate-x-full'
          }`}
        >
          <div className="p-4 space-y-1.5 mt-14 md:mt-0">
            <div className="text-[11px] font-bold text-gray-400 px-3 py-2">
              منوی اصلی مدیریت
            </div>
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setSidebarOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3.5 py-3 rounded-2xl text-sm font-bold transition-all ${
                      isActive
                        ? 'bg-[#EA3788] text-white shadow-md shadow-pink-500/20'
                        : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                    }`
                  }
                >
                  <Icon className="w-5 h-5 shrink-0" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </div>

          {/* Bottom Logout */}
          <div className="p-4 border-t border-gray-100">
            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-bold text-rose-600 hover:bg-rose-50 transition-colors"
            >
              <LogOut className="w-5 h-5 shrink-0" />
              <span>خروج از پنل</span>
            </button>
          </div>
        </aside>

        {/* Content View */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
