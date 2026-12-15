/**
 * Định nghĩa cấu trúc dữ liệu cho Hệ thống Quản Lý Kho & Ứng Dụng Mobile Quét Mã
 */

export interface DeliveryQRItem {
  sku: string;
  name: string;
  category?: string;
  qty: number;
  price?: number;
  hasImei: boolean;
  imeis?: string[]; // Toàn bộ dải mã Serial/IMEI do NCC nạp trong kiện
}

/** Cấu trúc Payload chứa trong Mã QR kiện hàng từ Nhà Cung Cấp */
export interface DeliveryQRPayload {
  nccCode: string;
  nccName: string;
  poCode: string;         // Mã phiếu giao / đơn hàng NCC (ví dụ: PO-APL-2026-088)
  invoiceNo?: string;     // Số hóa đơn VAT / Phiếu xuất xưởng
  deliveryDate?: string;
  notes?: string;
  items: DeliveryQRItem[];
}

export interface ReceiptItemDTO {
  productId?: number;
  sku: string;
  productName: string;
  quantity: number;
  unitPrice?: number;
  serials?: string[];
}

export interface CreateReceiptDTO {
  code: string;
  supplierId?: number;
  supplierName: string;
  type: 'NHAP_KHO' | 'XUAT_KHO';
  status: 'CHO_DUYET' | 'CHO_NHAP_IMEI' | 'HOAN_THANH';
  note?: string;
  items: ReceiptItemDTO[];
}

export interface SerialTraceHistoryItem {
  transactionType: string;
  transactionDate: string;
  employeeName?: string;
  referenceCode?: string;
  quantityChange?: number;
}

export interface SerialTraceResponse {
  serialId?: number;
  serialNumber: string;
  barcode?: string;
  status: 'PENDING_IN' | 'IN_STOCK' | 'PENDING_OUT' | 'EXPORTED' | 'ISSUED' | 'MAINTENANCE' | 'DEFECTIVE' | string;
  createdAt?: string;

  // Product Info
  productId?: number;
  productCode?: string;
  productName: string;
  categoryName?: string;
  unitPrice?: number;

  // Supplier Info
  supplierId?: number;
  supplierCode?: string;
  supplierName?: string;
  supplierPhone?: string;
  supplierEmail?: string;
  supplierAddress?: string;

  // Goods Receipt Info
  receiptId?: number;
  receiptCode?: string;
  receiptDate?: string;
  receiptCreatedBy?: string;
  receiptConfirmedBy?: string;
  importUnitCost?: number;
  receiptNote?: string;

  // Goods Issue Info
  issueId?: number;
  issueCode?: string;
  issueDate?: string;
  recipient?: string;
  issueCreatedBy?: string;
  issueConfirmedBy?: string;
  issueNote?: string;

  // History timeline
  history?: SerialTraceHistoryItem[];
}

export type ImeiTraceResult = SerialTraceResponse;

export interface ImeiListItem {
  id: number;
  imei: string;
  sku: string;
  name: string;
  category?: string;
  supplier?: string;
  status: string;
  rawStatus?: string;
  createdAt?: string;
}

export interface QrLookupResult {
  targetType: 'RECEIPT' | 'ISSUE' | 'PRODUCT' | 'SERIAL' | string;
  rawCode: string;
  code: string;
  title: string;
  subtitle?: string;
  status?: string;
  details: any;
  availableSerials?: string[];
}

export interface DashboardStats {
  totalProducts: number;
  totalStock: number;
  lowStockCount: number;
  outOfStockCount: number;
  totalInventoryValue: number;
  pendingApprovalCount: number;
  totalSuppliers?: number;
  totalUsers?: number;
  monthImportTotal?: number;
  monthExportTotal?: number;
  monthImportCount?: number;
  monthExportCount?: number;
}

export interface User {
  id: number;
  username: string;
  fullName: string;
  email: string;
  role: 'QUAN_LY_KHO' | 'NHAN_VIEN_KHO' | string;
}

export interface LoginResponse {
  token: string;
  type?: string;
  id: number;
  username: string;
  fullName: string;
  email: string;
  role: 'QUAN_LY_KHO' | 'NHAN_VIEN_KHO' | string;
}

export interface AuditLogUser {
  id: number;
  username: string;
  fullName?: string;
  email?: string;
  role?: string;
  active?: boolean;
}

export interface AuditLogItem {
  id: number | string;
  user?: AuditLogUser | null;
  action: string;
  entityType?: string;
  entityId?: number;
  referenceCode?: string | null;
  productName?: string | null;
  sku?: string | null;
  quantityChange?: number | null;
  serials?: string[];
  description?: string | null;
  ipAddress?: string | null;
  createdAt?: string | null;
}


