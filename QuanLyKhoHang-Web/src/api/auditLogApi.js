import { api } from './client';

export const auditLogApi = {
  getAll: async () => {
    return api.get('/audit-logs');
  },
};
