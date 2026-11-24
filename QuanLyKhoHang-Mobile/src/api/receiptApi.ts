import { getApiBaseUrl } from './config';
import { CreateReceiptDTO, DeliveryQRPayload, ImeiTraceResult, DashboardStats } from '../types';
import { authStorage } from './authStorage';

async function getAuthHeaders(): Promise<Record<string, string>> {
  const token = await authStorage.getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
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

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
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
      const res = await fetch(url);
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
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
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
  async traceSerial(serialNumber: string): Promise<ImeiTraceResult | null> {
    const url = `${getApiBaseUrl()}/serials/trace/${encodeURIComponent(serialNumber.trim().toUpperCase())}`;
    const res = await fetch(url);
    if (!res.ok) return null;
    return await res.json();
  },

  /**
   * Quét mã QR tra cứu thông minh tức thì: Phiếu nhập, Phiếu xuất, Sản phẩm, Serial/IMEI
   */
  async lookupQR(code: string): Promise<any> {
    const url = `${getApiBaseUrl()}/qr/lookup?code=${encodeURIComponent(code.trim())}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2500);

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
      clearTimeout(timer);
      throw e;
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

