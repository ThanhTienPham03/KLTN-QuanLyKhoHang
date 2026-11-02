import { api } from './client';
import { Receipt, ReceiptType, ReceiptStatus } from '../types';

export const receiptApi = {
  getAll: async (type?: ReceiptType | string, status?: ReceiptStatus | string): Promise<Receipt[]> => {
    const query = new URLSearchParams();
    if (type) query.append('type', type);
    if (status) query.append('status', status);
    const qs = query.toString();
    return api.get<Receipt[]>(`/receipts${qs ? `?${qs}` : ''}`);
  },

  getById: async (id: number | string): Promise<Receipt> => {
    return api.get<Receipt>(`/receipts/${id}`);
  },

  getAvailableImeis: async (productId: number | string): Promise<string[]> => {
    return api.get<string[]>(`/receipts/products/${productId}/available-imeis`);
  },

  getAllImeis: async (): Promise<any[]> => {
    return api.get<any[]>('/receipts/imeis');
  },

  create: async (data: any): Promise<Receipt> => {
    return api.post<Receipt>('/receipts', data);
  },

  updateImeis: async (id: number | string, details: any): Promise<Receipt> => {
    return api.put<Receipt>(`/receipts/${id}/imeis`, details);
  },

  completeImport: async (id: number | string): Promise<Receipt> => {
    return api.put<Receipt>(`/receipts/${id}/complete-import`);
  },

  approve: async (id: number | string, note?: string, type?: string): Promise<Receipt> => {
    const qs = type ? `?type=${type}` : '';
    return api.put<Receipt>(`/receipts/${id}/approve${qs}`, { note, type });
  },

  reject: async (id: number | string, note?: string, type?: string): Promise<Receipt> => {
    const qs = type ? `?type=${type}` : '';
    return api.put<Receipt>(`/receipts/${id}/reject${qs}`, { note, type });
  },

  delete: async (id: number | string, type?: string): Promise<void> => {
    const qs = type ? `?type=${type}` : '';
    return api.delete(`/receipts/${id}${qs}`);
  },
};
