import { api } from './client';
import { AuthResponse, User } from '../types';

export const authApi = {
  login: async (username: string, password: string): Promise<AuthResponse> => {
    return api.post<AuthResponse>('/auth/login', { username, password });
  },

  getMe: async (): Promise<User> => {
    return api.get<User>('/auth/me');
  },

  register: async (data: {
    username: string;
    fullName: string;
    email: string;
    role?: string;
    password?: string;
  }): Promise<User> => {
    const payload = {
      ...data,
      role: data.role === 'Quản lý kho' || data.role === 'QUAN_LY_KHO' ? 'QUAN_LY_KHO' : 'NHAN_VIEN_KHO',
    };
    return api.post<User>('/auth/register', payload);
  },

  changePassword: async (oldPassword: string, newPassword: string): Promise<any> => {
    return api.post('/auth/change-password', { oldPassword, newPassword });
  },
};
