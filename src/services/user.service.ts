import { api } from './api';
import { API_CONFIG } from '../config/api';
import { User } from '../types';

export interface UserStats {
  wins: number;
  losses: number;
  draws: number;
  totalGames: number;
  winRate: number;
}

export const userService = {
  async getProfile(): Promise<User> {
    const response = await api.get<User>(API_CONFIG.endpoints.users.me);
    return response.data;
  },

  async updateProfile(data: { username?: string; avatar?: string }): Promise<User> {
    const response = await api.patch<User>(API_CONFIG.endpoints.users.update, data);
    return response.data;
  },

  async getStats(): Promise<UserStats> {
    const response = await api.get<UserStats>(API_CONFIG.endpoints.users.stats);
    return response.data;
  },
};


