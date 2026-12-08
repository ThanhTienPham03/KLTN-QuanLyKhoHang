import { getApiBaseUrl } from './config';
import { DeliveryQRPayload, SerialTraceResponse, DashboardStats, ImeiListItem } from '../types';
import { authStorage } from './authStorage';

async function getAuthHeaders(): Promise<Record<string, string>> {
  const token = await authStorage.getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export type QrLookupErrorType = 'NOT_FOUND' | 'TIMEOUT' | 'NETWORK_ERROR' | 'SERVER_ERROR';

export class QrLookupError extends Error {
  errorType: QrLookupErrorType;
  status?: number;
  apiUrl: string;

  constructor(errorType: QrLookupErrorType, message: string, apiUrl: string, status?: number) {
    super(message);
    this.name = 'QrLookupError';
    this.errorType = errorType;
    this.status = status;
    this.apiUrl = apiUrl;
  }
}

export const receiptApi = {
  /**
   * Tạo phiếu nhập kho từ Payload mã QR của NCC (Bước 1 quy trình)
   */
  async createReceiptFromQR(payload: DeliveryQRPayload, options?: { autoIncludeSerials?: boolean }): Promise<any> {
    const url = `${getApiBaseUrl()}/receipts`;
    
    // Map từ DeliveryQRPayload sang format GoodsReceiptDTO
    const body = {
      code: `PNK-${Date.now().toString().slice(-6)}`,
      supplierName: payload.nccName,
      supplierCode: payload.nccCode,
      type: 'NHAP_KHO',
      // Nếu có sẵn serial và chọn nạp ngay thì có thể gửi luôn hoặc theo quy trình chờ duyệt
      status: 'CHO_DUYET',
      note: `Tạo tự động từ mã QR kiện hàng NCC (${payload.poCode} - ${payload.nccName})`,
      items: payload.items.map((item) => ({
        sku: item.sku,
        productName: item.name,
        quantity: item.qty,
        unitPrice: item.price || 0,
        serials: options?.autoIncludeSerials ? item.imeis : [],
      })),
    };

    const authHeaders = await getAuthHeaders();
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Lỗi server (${res.status}): ${errText || res.statusText}`);
    }

    return await res.json();
  },

  /**
   * Lấy danh sách phiếu nhập kho đang ở trạng thái Chờ nạp IMEI (Bước 3)
   */
  async getPendingImeiReceipts(): Promise<any[]> {
    try {
      const url = `${getApiBaseUrl()}/receipts`;
      const authHeaders = await getAuthHeaders();
      const res = await fetch(url, { headers: { ...authHeaders } });
      if (!res.ok) return [];
      const data = await res.json();
      return Array.isArray(data)
        ? data.filter((r) => r.status === 'CHO_NHAP_IMEI' || r.status === 'Chờ nạp IMEI')
        : [];
    } catch {
      return [];
    }
  },

  /**
   * Nạp danh sách Serial/IMEI thực tế vào phiếu nhập kho (Bước 3 quy trình)
   */
  async submitSerialsForReceipt(
    receiptCode: string,
    serialBatches: Array<{ sku: string; serials: string[] }>
  ): Promise<any> {
    const url = `${getApiBaseUrl()}/serials/import-batch`;
    const authHeaders = await getAuthHeaders();
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders },
      body: JSON.stringify({
        receiptCode,
        batches: serialBatches,
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(errText || 'Không thể lưu danh sách Serial/IMEI');
    }

    return await res.json();
  },

  /**
   * Tra cứu nguồn gốc vòng đời của 1 mã Serial/IMEI
   */
  async traceSerial(serialNumber: string): Promise<SerialTraceResponse> {
    const raw = serialNumber.trim();
    const cleaned = raw.includes(':') && /^(SERIAL|IMEI):/i.test(raw)
      ? raw.substring(raw.indexOf(':') + 1).trim()
      : raw;

    if (!cleaned) {
      throw new Error('Vui lòng nhập mã IMEI hoặc Serial cần truy vết');
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);

    try {
      const url = `${getApiBaseUrl()}/product-serials/trace/${encodeURIComponent(cleaned)}`;
      const authHeaders = await getAuthHeaders();
      const res = await fetch(url, {
        headers: { Accept: 'application/json', ...authHeaders },
        signal: controller.signal,
      });

      if (res.status === 401 || res.status === 403) {
        // Fallback sang endpoint /qr/lookup (permitAll) nếu token hết hạn
        const qrRes = await fetch(
          `${getApiBaseUrl()}/qr/lookup?code=${encodeURIComponent(`SERIAL:${cleaned}`)}`,
          { headers: { Accept: 'application/json' }, signal: controller.signal }
        );
        if (qrRes.ok) {
          const qrJson = await qrRes.json();
          const payload = qrJson.data || qrJson;
          if (payload?.details) {
            return payload.details as SerialTraceResponse;
          }
        }
      }

      if (!res.ok) {
        let msg = `Không tìm thấy mã Serial/IMEI "${cleaned}" trong hệ thống kho`;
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
      return (json.data || json) as SerialTraceResponse;
    } catch (err: any) {
      if (err?.name === 'AbortError') {
        throw new Error('Kết nối tới máy chủ quá thời gian chờ. Vui lòng kiểm tra lại IP server.');
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  },

  /**
   * Lấy danh sách toàn bộ mã Serial/IMEI trong hệ thống để tra cứu & truy vết không cần quét
   */
  async getAllImeis(): Promise<ImeiListItem[]> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const url = `${getApiBaseUrl()}/receipts/imeis`;
      const authHeaders = await getAuthHeaders();
      const res = await fetch(url, {
        headers: { Accept: 'application/json', ...authHeaders },
        signal: controller.signal,
      });
      if (!res.ok) {
        return [];
      }
      const json = await res.json();
      const list = json?.data ?? json;
      return Array.isArray(list) ? list : [];
    } catch {
      return [];
    } finally {
      clearTimeout(timer);
    }
  },

  /**
   * Quét mã QR tra cứu thông minh tức thì: Phiếu nhập, Phiếu xuất, Sản phẩm, Serial/IMEI
   */
  async lookupQR(code: string): Promise<any> {
    const baseUrl = getApiBaseUrl();
    const url = `${baseUrl}/qr/lookup?code=${encodeURIComponent(code.trim())}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);

    try {
      const res = await fetch(url, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
        },
        signal: controller.signal,
      });
      clearTimeout(timer);

      if (!res.ok) {
        let msg =
          res.status === 404
            ? `Mã "${code.trim()}" không tồn tại trong hệ thống.`
            : `Lỗi máy chủ (${res.status}) khi tra cứu mã.`;
        try {
          const errJson = await res.json();
          if (errJson?.message) msg = errJson.message;
        } catch {
          const text = await res.text();
          if (text) msg = text;
        }
        const errorType: QrLookupErrorType = res.status === 404 ? 'NOT_FOUND' : 'SERVER_ERROR';
        throw new QrLookupError(errorType, msg, baseUrl, res.status);
      }

      const json = await res.json();
      if (json && json.success === false) {
        throw new QrLookupError(
          'NOT_FOUND',
          json.message || `Mã "${code.trim()}" không tồn tại trong hệ thống.`,
          baseUrl,
          404
        );
      }

      const payload = json?.data ?? json;
      if (!payload || (!payload.targetType && !payload.title)) {
        throw new QrLookupError(
          'NOT_FOUND',
          `Mã "${code.trim()}" không tồn tại trong hệ thống.`,
          baseUrl,
          404
        );
      }
      return payload;
    } catch (e: any) {
      clearTimeout(timer);
      if (e instanceof QrLookupError) {
        throw e;
      }
      const rawMsg = String(e?.message || '');
      const isTimeout =
        e?.name === 'AbortError' ||
        rawMsg.toLowerCase().includes('abort') ||
        rawMsg.toLowerCase().includes('cancel');
      if (isTimeout) {
        throw new QrLookupError(
          'TIMEOUT',
          `Quá thời gian kết nối tới Backend (${baseUrl}). Vui lòng kiểm tra Spring Boot đã chạy chưa, điện thoại cùng Wi-Fi và Windows Firewall đã mở cổng 8080.`,
          baseUrl
        );
      }
      throw new QrLookupError(
        'NETWORK_ERROR',
        `Không thể kết nối tới Backend (${baseUrl}): ${rawMsg || 'Lỗi mạng'}`,
        baseUrl
      );
    }
  },

  /**
   * Lấy số liệu thống kê Dashboard đồng bộ với Web
   */
  async getDashboardStats(): Promise<DashboardStats | null> {
    try {
      // Ưu tiên endpoint /qr/dashboard-stats
      const url = `${getApiBaseUrl()}/qr/dashboard-stats`;
      const res = await fetch(url, { headers: { 'Accept': 'application/json' } });
      if (res.ok) {
        const json = await res.json();
        return json.data || json;
      }
      // Dự phòng endpoint /reports/dashboard
      const fallbackUrl = `${getApiBaseUrl()}/reports/dashboard`;
      const fbRes = await fetch(fallbackUrl, { headers: { 'Accept': 'application/json' } });
      if (fbRes.ok) {
        const fbJson = await fbRes.json();
        return fbJson.data || fbJson;
      }
      return null;
    } catch (e) {
      console.warn('Không thể nạp dashboard stats từ server:', e);
      return null;
    }
  },
};

