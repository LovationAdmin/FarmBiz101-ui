import { Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, Home, Sprout, ShoppingCart, TrendingUp, Settings } from 'lucide-react';

const menuItems = [
  { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
  { label: 'Farms', path: '/farms', icon: Home },
  { label: 'Projects', path: '/projects', icon: Sprout },
  { label: 'Inventory', path: '/inventory', icon: ShoppingCart },
  { label: 'Finance', path: '/finance', icon: TrendingUp },
  { label: 'Settings', path: '/settings', icon: Settings },
];

export function Sidebar() {
  const location = useLocation();

  return (
    <aside className="w-64 bg-gray-900 text-white shadow-lg hidden md:block">
      <div className="p-6">
        <h2 className="text-2xl font-bold">Farm</h2>
        <p className="text-gray-400 text-sm">Management System</p>
      </div>

      <nav className="mt-8">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path;

          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex items-center gap-3 px-6 py-3 transition-colors ${
                isActive
                  ? 'bg-primary-600 text-white border-r-4 border-primary-400'
                  : 'text-gray-300 hover:bg-gray-800'
              }`}
            >
              <Icon size={20} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="absolute bottom-6 left-6 right-6">
        <div className="bg-gray-800 p-4 rounded-lg">
          <p className="text-sm text-gray-400 mb-2">Version 1.0</p>
          <p className="text-xs text-gray-500">Optimized for modern farms</p>
        </div>
      </div>
    </aside>
  );
}




