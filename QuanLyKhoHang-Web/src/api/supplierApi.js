import { api } from './client';

export const supplierApi = {
  getAll: async (activeOnly = false) => {
    return api.get(`/suppliers${activeOnly ? '?active=true' : ''}`);
  },

  getById: async (id) => {
    return api.get(`/suppliers/${id}`);
  },

  create: async (data) => {
    return api.post('/suppliers', data);
  },

  update: async (id, data) => {
    return api.put(`/suppliers/${id}`, data);
  },

  delete: async (id) => {
    return api.delete(`/suppliers/${id}`);
  },
};
