import { getApiBaseUrl } from './config';
import { fetchWithTimeout, getAuthHeaders, handleUnauthorized } from './receiptApi';
import { AuditLogItem } from '../types';

export const auditLogApi = {
  /**
   * Lấy toàn bộ nhật ký thao tác hệ thống (chỉ dành cho role QUAN_LY_KHO)
   */
  async getAll(): Promise<AuditLogItem[]> {
    const url = `${getApiBaseUrl()}/audit-logs`;
    try {
      const authHeaders = await getAuthHeaders();
      const res = await fetchWithTimeout(
        url,
        {
          method: 'GET',
          headers: {
            Accept: 'application/json',
            ...authHeaders,
          },
        },
        10000
      );

      if (res.status === 401) {
        await handleUnauthorized();
        throw new Error('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại!');
      }

      if (res.status === 403) {
        throw new Error('Chỉ tài khoản Quản lý kho mới có quyền xem nhật ký thao tác.');
      }

      if (!res.ok) {
        let msg = `Không thể tải nhật ký thao tác (HTTP ${res.status})`;
        try {
          const errJson = await res.json();
          if (errJson?.message) msg = errJson.message;
        } catch {
          const errText = await res.text();
          if (errText) msg = errText;
        }
        throw new Error(msg);
      }

      const json = await res.json();
      const list = json?.data ?? json;
      return Array.isArray(list) ? list : [];
    } catch (err: any) {
      if (err?.name === 'AbortError') {
        throw new Error('Quá thời gian chờ tải nhật ký thao tác từ máy chủ.');
      }
      throw err;
    }
  },
};
