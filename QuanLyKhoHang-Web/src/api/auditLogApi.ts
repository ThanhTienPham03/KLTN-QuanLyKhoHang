import { api } from './client';
import { AuditLog } from '../types';

export const auditLogApi = {
  getAll: async (): Promise<AuditLog[]> => {
    return api.get<AuditLog[]>('/audit-logs');
  },
};
