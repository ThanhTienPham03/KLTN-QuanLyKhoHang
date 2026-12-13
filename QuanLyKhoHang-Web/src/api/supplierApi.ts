import { api } from './client';
import { Supplier } from '../types';

export const supplierApi = {
  getAll: async (activeOnly: boolean = true): Promise<Supplier[]> => {
    return api.get<Supplier[]>(`/suppliers?activeOnly=${activeOnly}`);
  },

  getById: async (id: number | string): Promise<Supplier> => {
    return api.get<Supplier>(`/suppliers/${id}`);
  },

  create: async (data: Partial<Supplier>): Promise<Supplier> => {
    return api.post<Supplier>('/suppliers', data);
  },

  update: async (id: number | string, data: Partial<Supplier>): Promise<Supplier> => {
    return api.put<Supplier>(`/suppliers/${id}`, data);
  },

  delete: async (id: number | string): Promise<void> => {
    return api.delete(`/suppliers/${id}`);
  },
};
