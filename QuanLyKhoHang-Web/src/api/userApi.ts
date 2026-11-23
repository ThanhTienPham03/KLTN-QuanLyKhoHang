import { api } from './client';
import { User } from '../types';

export const userApi = {
  getAll: async (): Promise<User[]> => {
    return api.get<User[]>('/users');
  },

  getById: async (id: number | string): Promise<User> => {
    return api.get<User>(`/users/${id}`);
  },

  create: async (data: any): Promise<User> => {
    return api.post<User>('/users', data);
  },

  update: async (id: number | string, data: any): Promise<User> => {
    return api.put<User>(`/users/${id}`, data);
  },

  toggleActive: async (id: number | string): Promise<User> => {
    return api.patch<User>(`/users/${id}/toggle-active`);
  },

  delete: async (id: number | string): Promise<void> => {
    return api.delete(`/users/${id}`);
  },
};
