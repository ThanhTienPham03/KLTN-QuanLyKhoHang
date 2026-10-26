import { api } from './client';
import { DashboardStats, InventoryReport } from '../types';

export const reportApi = {
  getDashboardStats: async (): Promise<DashboardStats> => {
    return api.get<DashboardStats>('/reports/dashboard');
  },

  getInventoryReport: async (): Promise<InventoryReport[]> => {
    return api.get<InventoryReport[]>('/reports/inventory');
  },
};
