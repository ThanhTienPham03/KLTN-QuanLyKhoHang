import { api } from './client';

export const categoryApi = {
  getAll: async () => {
    return api.get('/categories');
  },

  getById: async (id) => {
    return api.get(`/categories/${id}`);
  },

  create: async (data) => {
    return api.post('/categories', data);
  },

  update: async (id, data) => {
    return api.put(`/categories/${id}`, data);
  },

  delete: async (id) => {
    return api.delete(`/categories/${id}`);
  },
};
