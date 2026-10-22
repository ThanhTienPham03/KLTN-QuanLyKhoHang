import { api } from './client';

export const productApi = {
  getAll: async (params = {}) => {
    const query = new URLSearchParams();
    if (params.keyword) query.append('keyword', params.keyword);
    if (params.categoryId) query.append('categoryId', params.categoryId);
    if (params.status) query.append('status', params.status);
    const qs = query.toString();
    return api.get(`/products${qs ? `?${qs}` : ''}`);
  },

  getById: async (id) => {
    return api.get(`/products/${id}`);
  },

  getLowStock: async (threshold = 10) => {
    return api.get(`/products/low-stock?threshold=${threshold}`);
  },

  create: async (data) => {
    return api.post('/products', data);
  },

  update: async (id, data) => {
    return api.put(`/products/${id}`, data);
  },

  updateStatus: async (id, status) => {
    return api.patch(`/products/${id}/status?status=${status}`);
  },
};
