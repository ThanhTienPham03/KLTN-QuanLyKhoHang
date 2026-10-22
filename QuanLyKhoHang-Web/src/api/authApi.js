import { api } from './client';

export const authApi = {
  login: async (username, password) => {
    return api.post('/auth/login', { username, password });
  },

  getMe: async () => {
    return api.get('/auth/me');
  },

  changePassword: async (oldPassword, newPassword) => {
    return api.post('/auth/change-password', { oldPassword, newPassword });
  },
};
