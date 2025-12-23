import { create } from 'zustand';
import { User } from '../types';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiService } from '../services/api';

const USER_STORAGE_KEY = '@auth_user';

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  setUser: (user: User | null) => Promise<void>;
  logout: () => Promise<void>;
  checkAuth: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,
  isLoading: true,
  
  setUser: async (user: User | null) => {
    if (user) {
      // Persist user to AsyncStorage
      await AsyncStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
      set({ user, isAuthenticated: true });
    } else {
      // Clear user from storage
      await AsyncStorage.removeItem(USER_STORAGE_KEY);
      set({ user: null, isAuthenticated: false });
    }
  },

  logout: async () => {
    await apiService.clearTokens();
    await AsyncStorage.removeItem(USER_STORAGE_KEY);
    set({ user: null, isAuthenticated: false });
  },

  checkAuth: async () => {
    try {
      // Check for token (required for API calls)
      const token = await apiService.getAccessToken();
      if (token) {
        // Token exists, check if we have user data
        const storedUser = await AsyncStorage.getItem(USER_STORAGE_KEY);
        if (storedUser) {
          const user = JSON.parse(storedUser);
          set({ user, isAuthenticated: true, isLoading: false });
        } else {
          // Token exists but no user data, fetch from API
          set({ isAuthenticated: true, isLoading: false });
        }
      } else {
        // No token, clear everything
        await AsyncStorage.removeItem(USER_STORAGE_KEY);
        set({ isAuthenticated: false, isLoading: false, user: null });
      }
    } catch (error) {
      console.error('Auth check error:', error);
      set({ isAuthenticated: false, isLoading: false, user: null });
    }
  },
}));
