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
  token?: string;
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
  supplierId?: number | string;
  supplierName?: string;
  unit?: string;
  minStockLevel?: number;
  importPrice?: number;
  salePrice?: number;      // Giá bán ra — tách biệt với giá nhập
  price?: number;
  description?: string;
  status?: ProductStatus;
  rawStatus?: string;
  imeiRequired?: boolean;
  requireImei?: boolean;
  stock?: number;
  currentStock?: number;
  hasTransactions?: boolean;
  canDelete?: boolean;
  trackingType?: 'SERIAL' | 'QUANTITY' | string;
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
  recipient?: string;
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

export interface AccountingNxtRow {
  productId: number;
  sku: string;
  name: string;
  categoryName: string;
  openingQuantity: number;
  openingValue: number;
  receivedQuantity: number;
  receivedValue: number;
  issuedQuantity: number;
  issuedUnitCost: number;
  issuedValue: number;
  closingQuantity: number;
  closingUnitCost: number;
  closingValue: number;
  frozen: boolean;
}

export interface AccountingNxtReport {
  year: number;
  month: number;
  periodLocked: boolean;
  closingCode?: string | null;
  closedAt?: string | null;
  closedByName?: string | null;
  valuationMethod: string;
  valuationMethodLabel: string;
  importTicketsCount: number;
  exportTicketsCount: number;
  ticketsCount: number;
  totalOpeningQuantity: number;
  totalOpeningValue: number;
  totalReceivedQuantity: number;
  totalReceivedValue: number;
  totalIssuedQuantity: number;
  totalIssuedValue: number;
  totalClosingQuantity: number;
  totalClosingValue: number;
  rows: AccountingNxtRow[];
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
  referenceCode?: string;
  productName?: string;
  sku?: string;
  quantityChange?: number;
  serials?: string[];
}

export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface ToastMessage {
  msg: string;
  type: ToastType;
}

export type WebSocketStatus = 'disconnected' | 'connecting' | 'connected';

export interface AppContextType {
  // Navigation
  page: string;
  setPage: (page: string) => void;

  // Toast
  toast: ToastMessage | null;
  showToast: (msg: string, type?: ToastType) => void;
  hideToast: () => void;

  // Auth
  currentUser: User | null;
  setCurrentUser: React.Dispatch<React.SetStateAction<User | null>>;
  authChecking: boolean;
  isManager: boolean;
  login: (username: string, password: string, rememberMe?: boolean) => Promise<User>;
  register: (data: any) => Promise<User>;
  logout: () => Promise<void> | void;

  // UI State
  loading: boolean;
  wsStatus: WebSocketStatus;
  markLocalMutation: () => void;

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
  refreshData: (silent?: boolean) => Promise<void>;
  createProduct: (data: any) => Promise<any>;
  updateProduct: (id: any, data: any) => Promise<any>;
  updateProductStatus: (id: any, status: any) => Promise<any>;
  deleteProduct: (id: any) => Promise<any>;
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
  updateUser: (id: any, data: any) => Promise<any>;
  deleteUser: (id: any) => Promise<any>;
}

export type TrackingKind = 'PHONE' | 'LAPTOP' | 'TABLET' | 'QUANTITY';

export interface TrackingMeta {
  kind: TrackingKind;
  isSerialized: boolean;
  label: string;
  badgeText: string;
  placeholder: string;
  unitDefault: string;
}

export function getProductTrackingMeta(product: any): TrackingMeta {
  if (!product) {
    return {
      kind: 'QUANTITY',
      isSerialized: false,
      label: 'Số lượng',
      badgeText: 'Quản lý theo số lượng (Không có IMEI)',
      placeholder: 'Nhập số lượng...',
      unitDefault: 'chiếc',
    };
  }

  // Nếu explicitly marked QUANTITY hoặc requireImei === false
  if (product.trackingType === 'QUANTITY' || product.requireImei === false || product.imeiRequired === false) {
    return {
      kind: 'QUANTITY',
      isSerialized: false,
      label: 'Số lượng',
      badgeText: 'Quản lý theo số lượng (Không có IMEI)',
      placeholder: 'Nhập số lượng...',
      unitDefault: product.unit || 'chiếc',
    };
  }

  const cat = (product.category || product.categoryName || '').toLowerCase();
  const name = (product.name || product.productName || '').toLowerCase();
  const sku = (product.sku || product.productCode || '').toLowerCase();
  const isExplicitSerial =
    product.trackingType === 'SERIAL' || product.requireImei === true || product.imeiRequired === true;

  // Nếu chưa đánh dấu SERIAL, suy đoán phụ kiện/tai nghe quản lý theo số lượng
  if (
    !isExplicitSerial &&
    (cat.includes('phụ kiện') ||
      cat.includes('accessory') ||
      cat.includes('âm thanh') ||
      name.includes('tai nghe') ||
      name.includes('headphone') ||
      name.includes('earphone') ||
      name.includes('cáp sạc') ||
      name.includes('dây sạc') ||
      name.includes('củ sạc') ||
      name.includes('sạc nhanh') ||
      name.includes('pin dự phòng') ||
      name.includes('bàn phím') ||
      name.includes('chuột') ||
      sku.includes('wh1000') ||
      sku.includes('typec'))
  ) {
    return {
      kind: 'QUANTITY',
      isSerialized: false,
      label: 'Số lượng',
      badgeText: 'Quản lý theo số lượng (Không có IMEI)',
      placeholder: 'Nhập số lượng...',
      unitDefault: product.unit || 'chiếc',
    };
  }

  // Nếu là thiết bị phụ kiện/âm thanh/đeo nhưng đã bật quản lý Serial -> dùng Serial Number (không ép 15 số IMEI điện thoại)
  if (
    isExplicitSerial &&
    (name.includes('tai nghe') ||
      name.includes('headphone') ||
      name.includes('earphone') ||
      name.includes('watch') ||
      name.includes('loa') ||
      name.includes('bàn phím') ||
      name.includes('chuột') ||
      sku.includes('wh1000'))
  ) {
    return {
      kind: 'LAPTOP',
      isSerialized: true,
      label: 'Mã Serial Number',
      badgeText: 'Mã Serial',
      placeholder: 'Chọn hoặc nhập mã Serial...',
      unitDefault: product.unit || 'chiếc',
    };
  }

  // 1. Điện thoại thông minh (Smartphones) -> Quản lý theo mã IMEI (15 số)
  if (
    cat.includes('điện thoại') ||
    cat.includes('phone') ||
    name.includes('điện thoại') ||
    name.includes('phone') ||
    name.includes('iphone') ||
    name.includes('galaxy s') ||
    name.includes('galaxy z') ||
    name.includes('xiaomi') ||
    name.includes('oppo') ||
    name.includes('vivo') ||
    name.includes('realme')
  ) {
    return {
      kind: 'PHONE',
      isSerialized: true,
      label: 'Mã IMEI (15 số)',
      badgeText: 'Mã IMEI',
      placeholder: 'Chọn mã IMEI 15 số...',
      unitDefault: 'máy',
    };
  }

  // 2. Laptop & Máy tính xách tay -> Quản lý theo mã Serial Number (S/N)
  if (
    cat.includes('laptop') ||
    cat.includes('máy tính xách tay') ||
    name.includes('laptop') ||
    name.includes('macbook') ||
    name.includes('thinkpad') ||
    name.includes('dell')
  ) {
    return {
      kind: 'LAPTOP',
      isSerialized: true,
      label: 'Mã Serial Number (S/N)',
      badgeText: 'Mã Serial',
      placeholder: 'Chọn mã Serial thiết bị...',
      unitDefault: 'máy',
    };
  }

  // 3. Máy tính bảng (Tablet) -> Quản lý theo mã Serial / IMEI
  if (
    cat.includes('máy tính bảng') ||
    cat.includes('tablet') ||
    name.includes('ipad') ||
    name.includes('tablet') ||
    name.includes('galaxy tab')
  ) {
    return {
      kind: 'TABLET',
      isSerialized: true,
      label: 'Mã Serial / IMEI',
      badgeText: 'Mã Serial / IMEI',
      placeholder: 'Quét hoặc nhập mã Serial/IMEI...',
      unitDefault: 'máy',
    };
  }

  // Nếu sản phẩm được đánh dấu SERIAL
  if (product.requireImei || product.imeiRequired || product.trackingType === 'SERIAL') {
    return {
      kind: 'LAPTOP',
      isSerialized: true,
      label: 'Mã Serial Number',
      badgeText: 'Mã Serial',
      placeholder: 'Quét hoặc nhập mã Serial...',
      unitDefault: product.unit || 'chiếc',
    };
  }

  return {
    kind: 'QUANTITY',
    isSerialized: false,
    label: 'Số lượng',
    badgeText: 'Quản lý theo số lượng (Không có IMEI)',
    placeholder: 'Nhập số lượng...',
    unitDefault: product.unit || 'chiếc',
  };
}
