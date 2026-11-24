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

export interface ImeiTraceResult {
  serialNumber: string;
  sku: string;
  productName: string;
  supplierName?: string;
  receiptCode?: string;
  status: 'IN_STOCK' | 'SOLD' | 'DEFECTIVE' | 'TRANSIT';
  importedAt?: string;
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


