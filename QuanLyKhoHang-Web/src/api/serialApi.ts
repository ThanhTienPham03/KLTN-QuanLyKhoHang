import { api } from './client';

export interface SerialTraceResponse {
  serialId: number;
  serialNumber: string;
  barcode?: string;
  status: 'PENDING_IN' | 'IN_STOCK' | 'ISSUED' | 'MAINTENANCE' | 'DEFECTIVE';
  createdAt: string;

  // Product Info
  productId: number;
  productCode: string;
  productName: string;
  categoryName?: string;
  unitPrice?: number;

  // Supplier Info (100% Nguồn gốc Nhà cung cấp)
  supplierId?: number;
  supplierCode?: string;
  supplierName: string;
  supplierPhone?: string;
  supplierEmail?: string;
  supplierAddress?: string;

  // Goods Receipt Info (Phiếu nhập kho)
  receiptId?: number;
  receiptCode?: string;
  receiptDate?: string;
  receiptCreatedBy?: string;
  receiptConfirmedBy?: string;
  importUnitCost?: number;
  receiptNote?: string;

  // Goods Issue Info (Phiếu xuất kho - nếu đã xuất)
  issueId?: number;
  issueCode?: string;
  issueDate?: string;
  recipient?: string;
  issueCreatedBy?: string;
  issueConfirmedBy?: string;
  issueNote?: string;

  // History timeline
  history: Array<{
    transactionType: string;
    transactionDate: string;
    employeeName?: string;
    referenceCode?: string;
    quantityChange?: number;
  }>;
}

export const serialApi = {
  /**
   * Truy vết toàn diện nguồn gốc xuất xứ thiết bị qua mã IMEI / Serial
   */
  traceSerial: (serialNumber: string) => {
    return api.get<SerialTraceResponse>(`/product-serials/trace/${encodeURIComponent(serialNumber.trim())}`);
  },

  /**
   * Tìm kiếm thông tin cơ bản của mã Serial/IMEI
   */
  searchSerial: (serialNumber: string) => {
    return api.get(`/product-serials/search?serial=${encodeURIComponent(serialNumber.trim())}`);
  },

  /**
   * Lấy danh sách serial còn trong kho theo productId
   */
  getAvailableSerials: (productId: number) => {
    return api.get<string[]>(`/product-serials/available/${productId}`);
  },

  /**
   * Nạp bổ sung danh sách mã Serial/IMEI cho sản phẩm vào kho
   */
  batchAddSerials: (params: { productId?: number | string; productCode?: string; serials: string[] }) => {
    return api.post<any>('/product-serials/batch-add', params);
  },
};
