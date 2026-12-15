import { getApiBaseUrl } from './config';
import { DeliveryQRPayload, SerialTraceResponse, DashboardStats, ImeiListItem } from '../types';
import { authStorage } from './authStorage';

type UnauthorizedListener = () => void;
const unauthorizedListeners = new Set<UnauthorizedListener>();

export function onMobileUnauthorized(listener: UnauthorizedListener): () => void {
  unauthorizedListeners.add(listener);
  return () => {
    unauthorizedListeners.delete(listener);
  };
}

export async function handleUnauthorized(): Promise<void> {
  await authStorage.clearAuth();
  unauthorizedListeners.forEach((fn) => {
    try {
      fn();
    } catch {
      // ignore listener errors
    }
  });
}

export async function getAuthHeaders(): Promise<Record<string, string>> {
  const token = await authStorage.getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function fetchWithTimeout(
  url: string,
  options: RequestInit = {},
  timeoutMs = 8000
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export const receiptApi = {
  /**
   * Tạo phiếu nhập kho từ Payload mã QR của NCC (Bước 1 quy trình)
   */
  async createReceiptFromQR(
    payload: DeliveryQRPayload,
    options?: { autoIncludeSerials?: boolean }
  ): Promise<any> {
    const url = `${getApiBaseUrl()}/receipts`;

    const body = {
      code: `PNK-${Date.now().toString().slice(-6)}`,
      supplierName: payload.nccName,
      type: 'NHAP_KHO',
      note: `Tạo tự động từ mã QR kiện hàng NCC (${payload.poCode} - ${payload.nccName})`,
      details: payload.items.map((item) => ({
        sku: item.sku,
        productName: item.name,
        quantity: item.qty,
        unitPrice: item.price || 0,
        imeiSerials: options?.autoIncludeSerials ? item.imeis || [] : [],
      })),
    };

    const authHeaders = await getAuthHeaders();
    const res = await fetchWithTimeout(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json', ...authHeaders },
      body: JSON.stringify(body),
    });

    if (res.status === 401) {
      await handleUnauthorized();
      throw new Error('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại!');
    }

    if (!res.ok) {
      let msg = `Lỗi server (${res.status})`;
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
    return json?.data ?? json;
  },

  /**
   * Lấy danh sách phiếu nhập kho đang ở trạng thái Chờ nạp IMEI (Bước 3)
   */
  async getPendingImeiReceipts(): Promise<any[]> {
    try {
      const url = `${getApiBaseUrl()}/receipts?type=NHAP_KHO&status=CHO_NHAP_IMEI`;
      const authHeaders = await getAuthHeaders();
      const res = await fetchWithTimeout(url, {
        headers: { Accept: 'application/json', ...authHeaders },
      });
      if (res.status === 401) {
        await handleUnauthorized();
        return [];
      }
      if (!res.ok) return [];
      const json = await res.json();
      const list = json?.data ?? json;
      return Array.isArray(list)
        ? list.filter((r) => r.status === 'CHO_NHAP_IMEI' || r.status === 'Chờ nạp IMEI')
        : [];
    } catch {
      return [];
    }
  },

  /**
   * Nạp danh sách Serial/IMEI thực tế vào phiếu nhập kho (Bước 3 quy trình)
   */
  async submitSerialsForReceipt(
    receiptId: number | string,
    serialBatches: Array<{ sku: string; serials: string[] }>
  ): Promise<any> {
    const url = `${getApiBaseUrl()}/receipts/${encodeURIComponent(String(receiptId))}/imeis`;
    const authHeaders = await getAuthHeaders();
    const detailsPayload = serialBatches.map((b) => ({
      sku: b.sku,
      quantity: Math.max(1, b.serials.length),
      imeiSerials: b.serials,
    }));

    const res = await fetchWithTimeout(url, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json', ...authHeaders },
      body: JSON.stringify(detailsPayload),
    });

    if (res.status === 401) {
      await handleUnauthorized();
      throw new Error('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại!');
    }

    if (!res.ok) {
      let msg = 'Không thể lưu danh sách Serial/IMEI';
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
    return json?.data ?? json;
  },

  /**
   * Tra cứu nguồn gốc vòng đời của 1 mã Serial/IMEI
   */
  async traceSerial(serialNumber: string): Promise<SerialTraceResponse> {
    const raw = serialNumber.trim();
    const cleaned =
      raw.includes(':') && /^(SERIAL|IMEI):/i.test(raw)
        ? raw.substring(raw.indexOf(':') + 1).trim()
        : raw;

    if (!cleaned) {
      throw new Error('Vui lòng nhập mã IMEI hoặc Serial cần truy vết');
    }

    try {
      const url = `${getApiBaseUrl()}/product-serials/trace/${encodeURIComponent(cleaned)}`;
      const authHeaders = await getAuthHeaders();
      const res = await fetchWithTimeout(
        url,
        { headers: { Accept: 'application/json', ...authHeaders } },
        6000
      );

      if (res.status === 401) {
        await handleUnauthorized();
        throw new Error('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại!');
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
    }
  },

  /**
   * Lấy danh sách toàn bộ mã Serial/IMEI trong hệ thống để tra cứu & truy vết không cần quét
   */
  async getAllImeis(): Promise<ImeiListItem[]> {
    try {
      const url = `${getApiBaseUrl()}/receipts/imeis`;
      const authHeaders = await getAuthHeaders();
      const res = await fetchWithTimeout(
        url,
        { headers: { Accept: 'application/json', ...authHeaders } },
        8000
      );
      if (res.status === 401) {
        await handleUnauthorized();
        throw new Error('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại!');
      }
      if (!res.ok) {
        throw new Error(`Không thể tải danh sách Serial/IMEI (HTTP ${res.status})`);
      }
      const json = await res.json();
      const list = json?.data ?? json;
      return Array.isArray(list) ? list : [];
    } catch (err: any) {
      if (err?.name === 'AbortError') {
        throw new Error('Quá thời gian chờ tải danh sách Serial/IMEI từ máy chủ.');
      }
      throw err;
    }
  },

  /**
   * Quét mã QR tra cứu thông minh tức thì: Phiếu nhập, Phiếu xuất, Sản phẩm, Serial/IMEI
   */
  async lookupQR(code: string): Promise<any> {
    const url = `${getApiBaseUrl()}/qr/lookup?code=${encodeURIComponent(code.trim())}`;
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
        6000
      );

      if (res.status === 401) {
        await handleUnauthorized();
        throw new Error('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại!');
      }

      if (!res.ok) {
        let msg = 'Không thể tra cứu thông tin mã QR này';
        try {
          const errJson = await res.json();
          msg = errJson.message || msg;
        } catch {
          const text = await res.text();
          if (text) msg = text;
        }
        throw new Error(msg);
      }

      const json = await res.json();
      return json.data || json;
    } catch (e: any) {
      if (e?.name === 'AbortError') {
        throw new Error('Kết nối tới máy chủ quá thời gian chờ khi tra cứu QR.');
      }
      throw e;
    }
  },

  /**
   * Lấy số liệu thống kê Dashboard đồng bộ với Web
   */
  async getDashboardStats(): Promise<DashboardStats | null> {
    try {
      const authHeaders = await getAuthHeaders();
      const url = `${getApiBaseUrl()}/qr/dashboard-stats`;
      const res = await fetchWithTimeout(
        url,
        { headers: { Accept: 'application/json', ...authHeaders } },
        6000
      );
      if (res.status === 401) {
        await handleUnauthorized();
        return null;
      }
      if (res.ok) {
        const json = await res.json();
        return json.data || json;
      }
      const fallbackUrl = `${getApiBaseUrl()}/reports/dashboard`;
      const fbRes = await fetchWithTimeout(
        fallbackUrl,
        { headers: { Accept: 'application/json', ...authHeaders } },
        6000
      );
      if (fbRes.status === 401) {
        await handleUnauthorized();
        return null;
      }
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
