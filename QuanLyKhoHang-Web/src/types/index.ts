// Common Domain & Application Types for TechWMS

export type Role = 'QUAN_LY_KHO' | 'NHAN_VIEN_KHO' | string;

export interface User {
  id?: number | string;
  username: string;
  fullName: string;
  email: string;
  role: Role;
  rawRole?: string;
  name?: string;
  initials?: string;
  active?: boolean;
  createdAt?: string;
}

export interface AuthResponse {
  token: string;
  id: number | string;
  username: string;
  fullName: string;
  email: string;
  role: Role;
}

export interface Category {
  id: number | string;
  categoryCode?: string;
  categoryName: string;
  description?: string;
  active?: boolean;
}

export type ProductStatus = 'MOI' | 'DANG_BAN' | 'NGUNG_BAN' | 'new' | 'active' | 'stopped' | string;

export interface Product {
  id: number | string;
  sku?: string;
  productCode?: string;
  name?: string;
  productName?: string;
  category?: string;
  categoryId?: number | string;
  categoryName?: string;
  unit?: string;
  minStockLevel?: number;
  importPrice?: number;
  price?: number;
  description?: string;
  status?: ProductStatus;
  rawStatus?: string;
  imeiRequired?: boolean;
  requireImei?: boolean;
  stock?: number;
  currentStock?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface Supplier {
  id: number | string;
  dbId?: number | string;
  code?: string;
  supplierCode?: string;
  name?: string;
  supplierName?: string;
  contactPerson?: string;
  email?: string;
  phone?: string;
  address?: string;
  taxCode?: string;
  active?: boolean;
  createdAt?: string;
}

export type ReceiptType = 'NHAP_KHO' | 'XUAT_KHO';
export type ReceiptStatus = 'CHO_DUYET' | 'CHO_NHAP_IMEI' | 'DA_DUYET' | 'TU_CHOI' | 'HOAN_THANH' | string;

export interface ReceiptDetail {
  id?: number | string;
  productId: number | string;
  productCode?: string;
  productSku?: string;
  sku?: string;
  name?: string;
  productName?: string;
  quantity: number;
  qty?: number;
  unitPrice?: number;
  totalPrice?: number;
  note?: string;
  imeis?: string[];
  imeiSerials?: string[];
  product?: Product;
}

export interface Receipt {
  id: number | string;
  dbId?: number | string;
  code?: string;
  receiptCode?: string;
  type?: string;
  receiptType?: ReceiptType;
  receiptDate?: string;
  supplierId?: number | string;
  supplierName?: string;
  customerName?: string;
  supplier?: Supplier;
  warehouseLocation?: string;
  destination?: string;
  status: ReceiptStatus;
  rawStatus?: string;
  notes?: string;
  createdBy?: string;
  createdByName?: string;
  creator?: string;
  summary?: string;
  approvedBy?: string;
  approvedByName?: string;
  approvedAt?: string | null;
  totalAmount?: number;
  totalQuantity?: number;
  details?: ReceiptDetail[];
  items?: ReceiptDetail[];
  receiptDetails?: ReceiptDetail[];
  createdAt?: string;
  updatedAt?: string;
}

export interface DeviceItem {
  id?: number | string;
  imei: string;
  sku?: string;
  productCode?: string;
  productName?: string;
  status?: string;
  supplier?: string;
  receiptCode?: string;
  importDate?: string;
  exportDate?: string;
}

export interface DashboardStats {
  totalProducts?: number;
  lowStockProducts?: number;
  totalImportsThisMonth?: number;
  totalExportsThisMonth?: number;
  pendingReceipts?: number;
  inventoryValue?: number;
  importCount?: number;
  exportCount?: number;
  [key: string]: any;
}

export interface InventoryReport {
  productId: number | string;
  productCode: string;
  productName: string;
  categoryName?: string;
  unit?: string;
  currentStock: number;
  minStockLevel?: number;
  status?: string;
  totalValue?: number;
}

export interface MonthLock {
  id?: number | string;
  month: number;
  year: number;
  isLocked?: boolean;
  locked?: boolean;
  lockedAt?: string;
  lockedBy?: string;
}

export interface AuditLog {
  id: number | string;
  user?: string;
  time?: string;
  action: string;
  description?: string;
  entityName?: string;
  entityId?: number | string;
  performedBy?: string;
  performedAt?: string;
  details?: string;
  ipAddress?: string;
}

export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface ToastMessage {
  msg: string;
  type: ToastType;
}

export interface AppContextType {
  // Navigation
  page: string;
  setPage: (page: string) => void;

  // Toast
  toast: ToastMessage | null;
  showToast: (msg: string, type?: ToastType) => void;

  // Auth
  currentUser: User | null;
  setCurrentUser: React.Dispatch<React.SetStateAction<User | null>>;
  isManager: boolean;
  login: (username: string, password: string) => Promise<User>;
  register: (data: any) => Promise<User>;
  logout: () => void;

  // UI State
  loading: boolean;

  // Data
  products: Product[];
  setProducts: React.Dispatch<React.SetStateAction<Product[]>>;
  categories: Category[];
  suppliers: Supplier[];
  receipts: Receipt[];
  approvals: Receipt[];
  setApprovals: React.Dispatch<React.SetStateAction<Receipt[]>>;
  devices: DeviceItem[];
  setDevices: React.Dispatch<React.SetStateAction<DeviceItem[]>>;
  staffList: User[];
  auditLogs: AuditLog[];
  monthLocks: MonthLock[];
  dashboardStats: DashboardStats | null;
  inventoryReports: InventoryReport[];
  isMonthLocked: boolean;
  setIsMonthLocked: React.Dispatch<React.SetStateAction<boolean>>;

  // Actions
  refreshData: () => Promise<void>;
  createProduct: (data: any) => Promise<any>;
  updateProduct: (id: any, data: any) => Promise<any>;
  updateProductStatus: (id: any, status: any) => Promise<any>;
  createSupplier: (data: any) => Promise<any>;
  deleteSupplier: (id: any) => Promise<any>;
  createReceipt: (data: any) => Promise<any>;
  approveReceipt: (id: any, note?: any, type?: string) => Promise<any>;
  rejectReceipt: (id: any, note?: any, type?: string) => Promise<any>;
  deleteReceipt: (id: any, type?: string) => Promise<any>;
  lockMonth: (year: any, month: any) => Promise<any>;
  unlockMonth: (year: any, month: any) => Promise<any>;
  toggleUserActive: (id: any) => Promise<any>;
  createUser: (data: any) => Promise<any>;
}
