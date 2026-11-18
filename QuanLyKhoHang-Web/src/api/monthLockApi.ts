import { api } from './client';
import { MonthLock } from '../types';

export const monthLockApi = {
  getAll: async (): Promise<MonthLock[]> => {
    return api.get<MonthLock[]>('/month-locks');
  },

  lock: async (year: number, month: number): Promise<MonthLock> => {
    return api.post<MonthLock>(`/month-locks/lock?year=${year}&month=${month}`);
  },

  unlock: async (year: number, month: number): Promise<void> => {
    return api.post(`/month-locks/unlock?year=${year}&month=${month}`);
  },

  getDetails: async (year: number, month: number): Promise<any> => {
    return api.get<any>(`/monthly-closings/${year}/${month}`);
  },
};
