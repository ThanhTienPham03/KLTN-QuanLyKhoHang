import { api } from './client';
import { Category } from '../types';

export const categoryApi = {
  getAll: async (): Promise<Category[]> => {
    return api.get<Category[]>('/categories');
  },

  getById: async (id: number | string): Promise<Category> => {
    return api.get<Category>(`/categories/${id}`);
  },

  create: async (data: Partial<Category>): Promise<Category> => {
    return api.post<Category>('/categories', data);
  },

  update: async (id: number | string, data: Partial<Category>): Promise<Category> => {
    return api.put<Category>(`/categories/${id}`, data);
  },

  delete: async (id: number | string): Promise<void> => {
    return api.delete(`/categories/${id}`);
  },
};
