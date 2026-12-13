import { api } from './client';
import { AccountingNxtReport, DashboardStats, InventoryReport } from '../types';

export const reportApi = {
  getDashboardStats: async (): Promise<DashboardStats> => {
    return api.get<DashboardStats>('/reports/dashboard');
  },

  getInventoryReport: async (): Promise<InventoryReport[]> => {
    return api.get<InventoryReport[]>('/reports/inventory');
  },

  getAccountingNxtReport: async (year?: number, month?: number): Promise<AccountingNxtReport> => {
    const params = new URLSearchParams();
    if (year != null) params.set('year', String(year));
    if (month != null) params.set('month', String(month));
    const qs = params.toString();
    return api.get<AccountingNxtReport>(`/reports/accounting-nxt${qs ? `?${qs}` : ''}`);
  },
};
