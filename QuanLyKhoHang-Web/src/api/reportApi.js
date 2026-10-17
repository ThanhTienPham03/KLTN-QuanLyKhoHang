import { api } from './client';

export const reportApi = {
  getDashboardStats: async () => {
    return api.get('/reports/dashboard');
  },

  getInventoryReport: async () => {
    return api.get('/reports/inventory');
  },
};
