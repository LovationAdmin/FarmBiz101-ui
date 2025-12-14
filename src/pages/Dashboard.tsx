import { useEffect, useState } from 'react';
import { Activity, TrendingUp, Home, ShoppingCart } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { farmAPI } from '@/services/api';
import { Farm } from '@/types';

export function DashboardPage() {
  const { user } = useAuth();
  const [farms, setFarms] = useState<Farm[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadFarms();
  }, []);

  const loadFarms = async () => {
    try {
      const data = await farmAPI.list();
      setFarms(data);
    } catch (error) {
      console.error('Failed to load farms:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const stats = [
    { label: 'Total Farms', value: farms.length, icon: Home, color: 'bg-blue-500' },
    { label: 'Active Projects', value: 12, icon: Activity, color: 'bg-green-500' },
    { label: 'Products Listed', value: 45, icon: ShoppingCart, color: 'bg-purple-500' },
    { label: 'Monthly Revenue', value: '$2,450', icon: TrendingUp, color: 'bg-orange-500' },
  ];

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-800">
          Welcome back, {user?.first_name}!
        </h1>
        <p className="text-gray-600 mt-2">Here's what's happening on your farms today.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className="card">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600 text-sm">{stat.label}</p>
                  <p className="text-3xl font-bold text-gray-800 mt-2">{stat.value}</p>
                </div>
                <div className={`${stat.color} p-3 rounded-lg`}>
                  <Icon className="text-white" size={24} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 card">
          <h2 className="text-lg font-bold text-gray-800 mb-4">Recent Activities</h2>
          {isLoading ? (
            <p className="text-gray-600">Loading...</p>
          ) : (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex items-center gap-4 pb-4 border-b last:border-b-0">
                  <div className="w-2 h-2 bg-primary-600 rounded-full"></div>
                  <div className="flex-1">
                    <p className="text-gray-800 font-medium">Farm activity update</p>
                    <p className="text-gray-600 text-sm">2 hours ago</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <h2 className="text-lg font-bold text-gray-800 mb-4">Your Farms</h2>
          {farms.length > 0 ? (
            <div className="space-y-2">
              {farms.map((farm) => (
                <div
                  key={farm.id}
                  className="p-3 bg-gray-50 rounded-lg hover:bg-gray-100 cursor-pointer transition-colors"
                >
                  <p className="font-medium text-gray-800">{farm.name}</p>
                  <p className="text-sm text-gray-600">{farm.location || 'No location'}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-600 text-sm">No farms yet. Create one to get started!</p>
          )}
        </div>
      </div>
    </div>
  );
}




