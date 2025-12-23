import { api, apiService } from './api';
import { API_CONFIG } from '../config/api';
import { AuthTokens, User } from '../types';

export interface RequestOTPResponse {
  message: string;
  phone: string;
}

export interface VerifyOTPResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
}

export interface RegisterResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
}

export interface LoginResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
}

export const authService = {
  async register(phone: string, pin: string, username?: string): Promise<RegisterResponse> {
    const response = await api.post<RegisterResponse>(
      `${API_CONFIG.endpoints.auth.register}`,
      { phone, pin, username }
    );
    const { accessToken, refreshToken, ...userData } = response.data;
    await apiService.storeTokens({ accessToken, refreshToken });
    return response.data;
  },

  async login(phone: string, pin: string): Promise<LoginResponse> {
    const response = await api.post<LoginResponse>(
      `${API_CONFIG.endpoints.auth.login}`,
      { phone, pin }
    );
    const { accessToken, refreshToken, ...userData } = response.data;
    await apiService.storeTokens({ accessToken, refreshToken });
    return response.data;
  },

  async requestOTP(phone: string): Promise<RequestOTPResponse> {
    const response = await api.post<RequestOTPResponse>(
      API_CONFIG.endpoints.auth.requestOTP,
      { phone }
    );
    return response.data;
  },

  async verifyOTP(phone: string, code: string): Promise<VerifyOTPResponse> {
    const response = await api.post<VerifyOTPResponse>(
      API_CONFIG.endpoints.auth.verifyOTP,
      { phone, code }
    );
    const { accessToken, refreshToken, ...userData } = response.data;
    await apiService.storeTokens({ accessToken, refreshToken });
    return response.data;
  },

  async refreshToken(): Promise<AuthTokens> {
    const refreshToken = await apiService.getAccessToken();
    const response = await api.post<AuthTokens>(
      API_CONFIG.endpoints.auth.refresh,
      { refreshToken }
    );
    await apiService.storeTokens(response.data);
    return response.data;
  },

  async logout(): Promise<void> {
    try {
      await api.post(API_CONFIG.endpoints.auth.logout);
    } catch (error) {
      // Continue with logout even if API call fails
      console.error('Logout API error:', error);
    } finally {
      await apiService.clearTokens();
    }
  },
};
