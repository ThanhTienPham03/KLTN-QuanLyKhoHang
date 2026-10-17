import { api } from './client';

export const userApi = {
  getAll: async () => {
    return api.get('/users');
  },

  getById: async (id) => {
    return api.get(`/users/${id}`);
  },

  create: async (data) => {
    return api.post('/users', data);
  },

  update: async (id, data) => {
    return api.put(`/users/${id}`, data);
  },

  toggleActive: async (id) => {
    return api.patch(`/users/${id}/toggle-active`);
  },
};
