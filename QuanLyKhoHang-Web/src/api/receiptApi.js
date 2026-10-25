import { api } from './client';

export const receiptApi = {
  getAll: async (type, status) => {
    const query = new URLSearchParams();
    if (type) query.append('type', type);
    if (status) query.append('status', status);
    const qs = query.toString();
    return api.get(`/receipts${qs ? `?${qs}` : ''}`);
  },

  getById: async (id) => {
    return api.get(`/receipts/${id}`);
  },

  getAvailableImeis: async (productId) => {
    return api.get(`/receipts/products/${productId}/available-imeis`);
  },

  getAllImeis: async () => {
    return api.get('/receipts/imeis');
  },

  create: async (data) => {
    return api.post('/receipts', data);
  },

  updateImeis: async (id, details) => {
    return api.put(`/receipts/${id}/imeis`, details);
  },

  approve: async (id, note) => {
    return api.put(`/receipts/${id}/approve`, { note });
  },

  reject: async (id, note) => {
    return api.put(`/receipts/${id}/reject`, { note });
  },

  delete: async (id) => {
    return api.delete(`/receipts/${id}`);
  },
};
