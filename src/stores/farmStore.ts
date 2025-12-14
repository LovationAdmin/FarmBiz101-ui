import { create } from 'zustand';
import { Farm } from '@/types';

interface FarmStore {
  farms: Farm[];
  selectedFarm: Farm | null;
  isLoading: boolean;
  error: string | null;

  fetchFarms: (token: string) => Promise<void>;
  createFarm: (farm: Omit<Farm, 'id' | 'user_id' | 'created_at' | 'updated_at'>, token: string) => Promise<void>;
  selectFarm: (farm: Farm) => void;
  clearError: () => void;
}

export const useFarmStore = create<FarmStore>((set) => ({
  farms: [],
  selectedFarm: null,
  isLoading: false,
  error: null,

  fetchFarms: async (token: string) => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch('/api/farms', {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch farms');
      }

      const data = await response.json();
      set({ farms: data || [], isLoading: false });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'An error occurred';
      set({ error: message, isLoading: false });
    }
  },

  createFarm: async (farm: Omit<Farm, 'id' | 'user_id' | 'created_at' | 'updated_at'>, token: string) => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch('/api/farms', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(farm),
      });

      if (!response.ok) {
        throw new Error('Failed to create farm');
      }

      const newFarm = await response.json();
      set((state) => ({ farms: [...state.farms, newFarm], isLoading: false }));
    } catch (error) {
      const message = error instanceof Error ? error.message : 'An error occurred';
      set({ error: message, isLoading: false });
      throw error;
    }
  },

  selectFarm: (farm: Farm) => set({ selectedFarm: farm }),
  clearError: () => set({ error: null }),
}));




