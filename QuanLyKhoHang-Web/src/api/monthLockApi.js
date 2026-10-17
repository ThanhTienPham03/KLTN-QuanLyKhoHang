import { api } from './client';

export const monthLockApi = {
  getAll: async () => {
    return api.get('/month-locks');
  },

  lock: async (year, month) => {
    return api.post(`/month-locks/lock?year=${year}&month=${month}`);
  },

  unlock: async (year, month) => {
    return api.post(`/month-locks/unlock?year=${year}&month=${month}`);
  },
};
