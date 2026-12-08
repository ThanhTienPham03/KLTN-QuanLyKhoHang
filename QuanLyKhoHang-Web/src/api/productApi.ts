import { api } from './client';
import { Product } from '../types';

export interface ProductQueryParams {
  keyword?: string;
  categoryId?: number | string;
  supplierId?: number | string;
  status?: string;
}

export const productApi = {
  getAll: async (params: ProductQueryParams = {}): Promise<Product[]> => {
    const query = new URLSearchParams();
    if (params.keyword) query.append('keyword', params.keyword);
    if (params.categoryId) query.append('categoryId', String(params.categoryId));
    if (params.supplierId) query.append('supplierId', String(params.supplierId));
    if (params.status) query.append('status', params.status);
    const qs = query.toString();
    return api.get<Product[]>(`/products${qs ? `?${qs}` : ''}`);
  },

  getById: async (id: number | string): Promise<Product> => {
    return api.get<Product>(`/products/${id}`);
  },

  getLowStock: async (threshold: number = 10): Promise<Product[]> => {
    return api.get<Product[]>(`/products/low-stock?threshold=${threshold}`);
  },

  create: async (data: Partial<Product>): Promise<Product> => {
    return api.post<Product>('/products', data);
  },

  update: async (id: number | string, data: Partial<Product>): Promise<Product> => {
    return api.put<Product>(`/products/${id}`, data);
  },

  updateStatus: async (id: number | string, status: string): Promise<Product> => {
    return api.patch<Product>(`/products/${id}/status?status=${status}`);
  },

  delete: async (id: number | string): Promise<void> => {
    return api.delete<void>(`/products/${id}`);
  },
};
