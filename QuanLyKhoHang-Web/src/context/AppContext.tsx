import React, { createContext, useContext, useState, useEffect, useCallback, useRef, ReactNode } from 'react';
import { authApi } from '../api/authApi';
import { productApi } from '../api/productApi';
import { categoryApi } from '../api/categoryApi';
import { supplierApi } from '../api/supplierApi';
import { receiptApi } from '../api/receiptApi';
import { reportApi } from '../api/reportApi';
import { monthLockApi } from '../api/monthLockApi';
import { userApi } from '../api/userApi';
import { auditLogApi } from '../api/auditLogApi';
import { createWarehouseSocketClient, WarehouseEventPayload } from '../utils/warehouseSocket';
import {
  AppContextType,
  WebSocketStatus,
  User,
  ToastMessage,
  ToastType,
  Product,
  Category,
  Supplier,
  Receipt,
  DeviceItem,
  MonthLock,
  AuditLog,
  DashboardStats,
  InventoryReport,
} from '../types';

const AppContext = createContext<AppContextType | null>(null);

export const useApp = (): AppContextType => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};

interface AppProviderProps {
  children: ReactNode;
}

export default function AppProvider({ children }: AppProviderProps) {
  const [page, setPage] = useState<string>('dashboard');
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [wsStatus, setWsStatus] = useState<WebSocketStatus>('disconnected');

  // ─── Authentication ─────────────────────────────────────────────

  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authChecking, setAuthChecking] = useState<boolean>(true);

  const isManager = currentUser?.role === 'QUAN_LY_KHO';

  // ─── Business State ──────────────────────────────────────────────

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [devices, setDevices] = useState<DeviceItem[]>([]);
  const [staffList, setStaffList] = useState<User[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [monthLocks, setMonthLocks] = useState<MonthLock[]>([]);
  const [dashboardStats, setDashboardStats] = useState<DashboardStats | null>(null);
  const [inventoryReports, setInventoryReports] = useState<InventoryReport[]>([]);
  const [isMonthLocked, setIsMonthLocked] = useState<boolean>(false);

  // approvals được tính toán từ receipts — nguồn dữ liệu duy nhất
  const [approvals, setApprovals] = useState<Receipt[]>([]);

  // ─── Toast ──────────────────────────────────────────────────────

  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastLocalMutationAtRef = useRef<number>(0);
  const refreshInFlightRef = useRef<boolean>(false);
  const pendingRefreshRef = useRef<boolean>(false);
  const wsRefreshTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const currentUserRef = useRef<User | null>(null);
  currentUserRef.current = currentUser;

  const markLocalMutation = useCallback(() => {
    lastLocalMutationAtRef.current = Date.now();
  }, []);

  const showToast = useCallback((msg: string, type?: ToastType) => {
    // Clear timeout cũ trước khi tạo toast mới — tránh memory leak và race condition
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);

    let resolvedType = type;
    if (!resolvedType) {
      const lower = msg.toLowerCase();
      if (lower.startsWith('lỗi') || lower.includes('thất bại') || lower.includes('đã tồn tại') || lower.includes('không thể')) {
        resolvedType = 'error';
      } else if (lower.startsWith('cảnh báo') || lower.includes('vui lòng') || lower.includes('chú ý')) {
        resolvedType = 'warning';
      } else {
        resolvedType = 'success';
      }
    }

    setToast({ msg, type: resolvedType });
    toastTimerRef.current = setTimeout(() => setToast(null), 4000);
  }, []);

  const hideToast = useCallback(() => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToast(null);
  }, []);

  // ─── Auth Actions ─────────────────────────────────────────────────

  const clearSessionState = useCallback(() => {
    localStorage.removeItem('techwms_token');
    localStorage.removeItem('token');
    localStorage.removeItem('techwms_user');
    setCurrentUser(null);
    setProducts([]);
    setCategories([]);
    setSuppliers([]);
    setReceipts([]);
    setDevices([]);
    setStaffList([]);
    setAuditLogs([]);
    setMonthLocks([]);
    setDashboardStats(null);
    setInventoryReports([]);
    setApprovals([]);
    setIsMonthLocked(false);
    setPage('dashboard');
  }, []);

  const login = async (username: string, password: string, rememberMe = true): Promise<User> => {
    setLoading(true);
    try {
      const data = await authApi.login(username, password, rememberMe);
      localStorage.removeItem('techwms_token');
      localStorage.removeItem('token');
      localStorage.removeItem('techwms_user');
      const userObj: User = {
        id: data.id,
        username: data.username,
        fullName: data.fullName,
        email: data.email,
        role: data.role,
      };
      setCurrentUser(userObj);
      showToast(`Đăng nhập thành công! Chào mừng ${userObj.fullName}`, 'success');
      return userObj;
    } catch (err: any) {
      showToast(err.message || 'Đăng nhập không thành công', 'error');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const register = async (data: any): Promise<User> => {
    setLoading(true);
    try {
      const user = await authApi.register(data);
      showToast(`Tạo tài khoản nhân sự "${user.fullName}" thành công!`, 'success');
      return user;
    } catch (err: any) {
      showToast(err.message || 'Tạo tài khoản không thành công', 'error');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } catch {
      // Vẫn dọn state phía client kể cả khi gọi API logout lỗi mạng
    }
    clearSessionState();
    showToast('Đã đăng xuất khỏi hệ thống', 'info');
  };

  // ─── Data Normalization Helpers ────────────────────────────────

  /**
   * Chuẩn hóa product từ response API → format dùng trong UI.
   * Đây là nơi DUY NHẤT định nghĩa cấu trúc product cho toàn bộ app.
   */
  const normalizeProduct = (p: any): Product => {
    const STATUS_MAP: Record<string, string> = { MOI: 'new', DANG_BAN: 'active', NGUNG_BAN: 'stopped' };
    const displayStatus = STATUS_MAP[p.status] || 'stopped';
    return {
      id: p.id,
      sku: p.sku,
      name: p.name,
      category: p.categoryName || 'Khác',
      categoryName: p.categoryName || 'Khác',
      supplierId: p.supplierId ?? undefined,
      supplierName: p.supplierName || '',
      importPrice: Number(p.importPrice) || 0,
      salePrice: p.salePrice != null ? Number(p.salePrice) : undefined,
      price: Number(p.importPrice) || 0,
      status: displayStatus,
      rawStatus: p.status,
      imeiRequired: p.requireImei !== false,
      stock: p.stock || 0,
      hasTransactions: p.hasTransactions ?? ((p.stock || 0) > 0),
      canDelete: p.canDelete ?? !(p.hasTransactions ?? ((p.stock || 0) > 0)),
      createdAt: p.createdAt,
      updatedAt: p.updatedAt,
    };
  };

  /**
   * Chuẩn hóa supplier từ response API → format dùng trong UI.
   */
  const normalizeSupplier = (s: any): Supplier => ({
    ...s,
    dbId: s.id,
    id: s.code || `NCC-${s.id}`,
    code: s.code || `NCC-${s.id}`,
    phone: s.phone || '',
    address: s.address || '',
  });

  const cleanRecipientLabel = (value?: string | null): string | undefined => {
    if (!value) return undefined;
    const cleaned = value
      .split(/\s*-\s*Lý do:/i)[0]
      .replace(/^Xuất kho cho\s+/i, '')
      .trim();
    return cleaned || undefined;
  };

  /**
   * Chuẩn hóa receipt → approval item dùng trong UI.
   */
  const normalizeReceipt = (r: any): Receipt => {
    const isImport = r.type === 'NHAP_KHO';
    let displayStatus = isImport ? 'Chờ duyệt số lượng' : 'Chờ duyệt';
    if (r.status === 'CHO_NHAP_IMEI') {
      displayStatus = 'Chờ nạp IMEI';
    } else if (r.status === 'DA_DUYET') {
      displayStatus = isImport ? 'Đã nhập kho' : 'Đã xuất kho';
    } else if (r.status === 'TU_CHOI') {
      displayStatus = 'Từ chối';
    }
    const detailsList = r.details || [];
    const totalQty = r.totalQuantity || detailsList.reduce((s: number, d: any) => s + (Number(d.quantity || d.qty) || 1), 0);
    const itemCount = detailsList.length;
    const resolvedRecipient = !isImport
      ? cleanRecipientLabel(r.recipient || r.customerName || r.supplierName)
      : undefined;

    return {
      id: r.code || `#REC-${r.id}`,
      dbId: r.id,
      code: r.code,
      type: isImport ? 'Nhập kho' : 'Xuất kho',
      creator: r.createdByName || 'Nhân viên kho',
      summary: itemCount > 0 ? `${itemCount} mặt hàng • ${totalQty} chiếc` : `${totalQty} chiếc`,
      supplierName: isImport ? r.supplierName : (resolvedRecipient || r.supplierName),
      recipient: resolvedRecipient,
      customerName: resolvedRecipient,
      notes: r.note,
      receiptDate: r.receiptDate,
      warehouseLocation: r.warehouseLocation || r.destination,
      totalAmount: r.totalAmount,
      status: displayStatus,
      rawStatus: r.status,
      createdAt: r.createdAt ? new Date(r.createdAt).toLocaleString('vi-VN') : '',
      approvedBy: r.approvedByName,
      approvedAt: r.approvedAt ? new Date(r.approvedAt).toLocaleString('vi-VN') : null,
      items: (r.details || []).map((d: any) => ({
        productId: d.productId,
        sku: d.productSku || d.sku,
        name: d.productName,
        quantity: d.quantity,
        qty: d.quantity,
        unitPrice: d.unitPrice,
        imeis: d.imeiSerials || [],
      })),
    };
  };

  const normalizeStaff = (u: any): User => ({
    id: u.id,
    name: u.fullName || u.username,
    username: u.username,
    fullName: u.fullName || u.username,
    email: u.email || `${u.username}@techwms.vn`,
    role: u.role === 'QUAN_LY_KHO' ? 'Quản lý kho' : 'Nhân viên kho',
    rawRole: u.role,
    initials: ((u.fullName || u.username) || 'NV')
      .split(' ')
      .map((w: string) => w[0])
      .join('')
      .slice(-2)
      .toUpperCase(),
    active: u.active,
  });

  const normalizeAuditLog = (l: any): AuditLog => {
    let formattedTime = 'Vừa xong';
    if (l.createdAt) {
      try {
        const d = new Date(l.createdAt);
        formattedTime = `${d.toLocaleTimeString('vi-VN')} • ${d.toLocaleDateString('vi-VN')}`;
      } catch {
        formattedTime = l.createdAt;
      }
    }
    return {
      id: l.entityType === 'AUTH' ? `auth-${l.id}` : l.id,
      user: l.user?.fullName || l.user?.username || 'Hệ thống',
      time: formattedTime,
      action: l.action || 'BIEN_DONG',
      description: l.description || l.action || 'Thao tác hệ thống',
      entityName: l.entityType,
      entityId: l.entityId,
      performedBy: l.user?.fullName || l.user?.username || 'Hệ thống',
      performedAt: l.createdAt,
      details: l.description,
      ipAddress: l.ipAddress,
      referenceCode: l.referenceCode,
      productName: l.productName,
      sku: l.sku,
      quantityChange: l.quantityChange,
      serials: Array.isArray(l.serials) ? l.serials : [],
    };
  };

  // ─── Data Refresh ─────────────────────────────────────────────────

  /**
   * Đồng bộ toàn bộ dữ liệu từ Database.
   * Nguồn dữ liệu duy nhất — không fetch data ở component khác.
   */
  const refreshData = useCallback(async (silent = false) => {
    if (!currentUser) return;

    if (refreshInFlightRef.current) {
      pendingRefreshRef.current = true;
      return;
    }
    refreshInFlightRef.current = true;

    if (!silent) setLoading(true);
    try {
      const [prodRes, catRes, supRes, recRes, imeiRes, dashRes, invRes] = await Promise.allSettled([
        productApi.getAll(),
        categoryApi.getAll(),
        supplierApi.getAll(),
        receiptApi.getAll(),
        receiptApi.getAllImeis(),
        reportApi.getDashboardStats(),
        reportApi.getInventoryReport(),
      ]);

      // Token hết hạn (401) → dọn phiên và xóa cookie hết hạn
      if (prodRes.status === 'rejected' && prodRes.reason?.status === 401) {
        clearSessionState();
        authApi.logout().catch(() => {});
        return;
      }

      if (prodRes.status === 'fulfilled' && Array.isArray(prodRes.value)) {
        setProducts(prodRes.value.map(normalizeProduct));
      }
      if (catRes.status === 'fulfilled' && Array.isArray(catRes.value)) {
        setCategories(catRes.value);
      }
      if (supRes.status === 'fulfilled' && Array.isArray(supRes.value)) {
        setSuppliers(supRes.value.map(normalizeSupplier));
      }
      if (recRes.status === 'fulfilled' && Array.isArray(recRes.value)) {
        setReceipts(recRes.value);
        setApprovals(recRes.value.map(normalizeReceipt));
      }
      if (imeiRes.status === 'fulfilled' && Array.isArray(imeiRes.value)) {
        setDevices(imeiRes.value);
      }
      if (dashRes.status === 'fulfilled' && dashRes.value) {
        setDashboardStats(dashRes.value);
      }
      if (invRes.status === 'fulfilled' && Array.isArray(invRes.value)) {
        setInventoryReports(invRes.value);
      }

      // Tải trạng thái khóa sổ kỳ kho (cho cả Quản lý kho và Nhân viên kho)
      try {
        const locks = await monthLockApi.getAll();
        if (Array.isArray(locks)) {
          setMonthLocks(locks);
          const now = new Date();
          const currentYear = now.getFullYear();
          const currentMonth = now.getMonth() + 1;
          const locked = locks.some((l: any) => {
            const y = l.year ?? l.closingYear;
            const m = l.month ?? l.closingMonth;
            const isL = l.locked ?? l.isLocked ?? (l.status === 'CLOSED');
            return y === currentYear && m === currentMonth && Boolean(isL);
          });
          setIsMonthLocked(locked);
        }
      } catch (lockErr: any) {
        console.warn('Lỗi khi tải trạng thái khóa sổ:', lockErr?.message);
      }

      // Dữ liệu quản trị: chỉ load khi là Quản lý kho
      if (currentUser?.role === 'QUAN_LY_KHO') {
        const [usersRes, logsRes] = await Promise.allSettled([
          userApi.getAll(),
          auditLogApi.getAll(),
        ]);
        if (usersRes.status === 'fulfilled' && Array.isArray(usersRes.value)) {
          setStaffList(usersRes.value.map(normalizeStaff));
        }
        if (logsRes.status === 'fulfilled' && Array.isArray(logsRes.value)) {
          setAuditLogs(logsRes.value.map(normalizeAuditLog));
        }
      } else {
        setStaffList([]);
        setAuditLogs([]);
      }
    } catch (err: any) {
      console.warn('Lỗi khi tải dữ liệu:', err?.message);
    } finally {
      refreshInFlightRef.current = false;
      if (!silent) setLoading(false);
      if (pendingRefreshRef.current && currentUserRef.current) {
        pendingRefreshRef.current = false;
        void refreshData(true);
      } else {
        pendingRefreshRef.current = false;
      }
    }
  }, [currentUser, clearSessionState]);

  // ─── CRUD Actions ─────────────────────────────────────────────────

  const createProduct = async (data: any) => {
    markLocalMutation();
    const res = await productApi.create({ ...data, status: data.status || 'MOI' });
    await refreshData();
    showToast(`Đã thêm sản phẩm: ${data.name}`);
    return res;
  };

  const updateProduct = async (id: any, data: any) => {
    markLocalMutation();
    const res = await productApi.update(id, data);
    await refreshData();
    showToast(`Đã cập nhật sản phẩm: ${data.name}`);
    return res;
  };

  const deleteProduct = async (id: any) => {
    markLocalMutation();
    const res = await productApi.delete(id);
    await refreshData();
    showToast('Đã xóa sản phẩm khỏi cơ sở dữ liệu');
    return res;
  };

  const updateProductStatus = async (id: any, status: any) => {
    markLocalMutation();
    const res = await productApi.updateStatus(id, status);
    await refreshData();
    showToast('Đã đổi trạng thái sản phẩm');
    return res;
  };

  const createSupplier = async (data: any) => {
    markLocalMutation();
    const res = await supplierApi.create(data);
    await refreshData();
    showToast(`Đã thêm nhà cung cấp: ${data.name}`);
    return res;
  };

  const deleteSupplier = async (id: any) => {
    markLocalMutation();
    const res = await supplierApi.delete(id);
    await refreshData();
    return res;
  };

  const createReceipt = async (data: any) => {
    markLocalMutation();
    const res = await receiptApi.create(data);
    await refreshData();
    return res;
  };

  const approveReceipt = async (id: any, note?: any, type?: string) => {
    markLocalMutation();
    const res = await receiptApi.approve(id, note, type);
    await refreshData();
    return res;
  };

  const rejectReceipt = async (id: any, note?: any, type?: string) => {
    markLocalMutation();
    const res = await receiptApi.reject(id, note, type);
    await refreshData();
    showToast('Đã từ chối phiếu kho!');
    return res;
  };

  const deleteReceipt = async (id: any, type?: string) => {
    markLocalMutation();
    const res = await receiptApi.delete(id, type);
    await refreshData();
    showToast('Đã xóa phiếu kho');
    return res;
  };

  const lockMonth = async (year: any, month: any) => {
    markLocalMutation();
    const res = await monthLockApi.lock(year, month);
    try {
      const locks = await monthLockApi.getAll();
      if (Array.isArray(locks)) {
        setMonthLocks(locks);
      }
    } catch {}
    await refreshData();
    setIsMonthLocked(true);
    showToast(`Đã chốt sổ kho tháng ${month}/${year}`);
    return res;
  };

  const unlockMonth = async (year: any, month: any) => {
    markLocalMutation();
    const res = await monthLockApi.unlock(year, month);
    try {
      const locks = await monthLockApi.getAll();
      if (Array.isArray(locks)) {
        setMonthLocks(locks);
      }
    } catch {}
    await refreshData();
    setIsMonthLocked(false);
    showToast(`Đã mở lại sổ kho tháng ${month}/${year}`);
    return res;
  };

  const toggleUserActive = async (id: any) => {
    markLocalMutation();
    const res = await userApi.toggleActive(id);
    await refreshData();
    showToast('Đã cập nhật trạng thái nhân viên');
    return res;
  };

  const createUser = async (data: any) => {
    markLocalMutation();
    const payload = {
      ...data,
      role: data.role === 'Quản lý kho' || data.role === 'QUAN_LY_KHO' ? 'QUAN_LY_KHO' : 'NHAN_VIEN_KHO',
    };
    const res = await userApi.create(payload);
    await refreshData();
    showToast(`Đã tạo tài khoản: ${data.fullName}`);
    return res;
  };

  const updateUser = async (id: number | string, data: any) => {
    markLocalMutation();
    const payload = {
      ...data,
      role: data.role ? (data.role === 'Quản lý kho' || data.role === 'QUAN_LY_KHO' ? 'QUAN_LY_KHO' : 'NHAN_VIEN_KHO') : undefined,
    };
    const res = await userApi.update(id, payload);
    await refreshData();
    showToast(`Đã cập nhật thông tin nhân viên: ${data.fullName || ''}`);
    return res;
  };

  const deleteUser = async (id: number | string) => {
    markLocalMutation();
    await userApi.delete(id);
    await refreshData();
    showToast('Đã xóa tài khoản nhân viên thành công');
  };

  // ─── Effects ──────────────────────────────────────────────────────

  // Khôi phục phiên đăng nhập từ HttpOnly Cookie khi tải trang
  useEffect(() => {
    let active = true;
    localStorage.removeItem('techwms_token');
    localStorage.removeItem('token');
    localStorage.removeItem('techwms_user');

    authApi.getMe({ skipAuthEvent: true })
      .then((user) => {
        if (!active) return;
        setCurrentUser(user || null);
      })
      .catch(() => {
        if (!active) return;
        setCurrentUser(null);
      })
      .finally(() => {
        if (active) setAuthChecking(false);
      });

    return () => {
      active = false;
    };
  }, []);

  // Đồng bộ dữ liệu khi người dùng đăng nhập
  useEffect(() => {
    if (currentUser) refreshData();
  }, [currentUser, refreshData]);

  // Kết nối WebSocket real-time để tự động đồng bộ mọi quy trình mà không cần Refresh
  useEffect(() => {
    if (!currentUser) {
      setWsStatus('disconnected');
      return;
    }

    const client = createWarehouseSocketClient({
      onStatusChange: setWsStatus,
      onReconnectGiveUp: () => {
        // Kiểm tra lại phiên HttpOnly cookie; nếu 401 client.ts sẽ phát techwms_logout và dừng WS
        void authApi.getMe().catch(() => {});
      },
      onEvent: (event: WarehouseEventPayload) => {
        if (wsRefreshTimerRef.current) {
          clearTimeout(wsRefreshTimerRef.current);
        }
        wsRefreshTimerRef.current = setTimeout(() => {
          void refreshData(true);
        }, 180);

        // Chỉ hiện thông báo Toast nếu thao tác đến từ thiết bị/người dùng khác (tránh trùng Toast khi tab hiện tại vừa bấm)
        const isJustTriggeredLocally = Date.now() - lastLocalMutationAtRef.current < 2500;
        if (!isJustTriggeredLocally && event.message && event.eventType !== 'AUDIT_LOG_UPDATED') {
          const toastType =
            event.eventType === 'MONTH_LOCKED' || event.eventType === 'RECEIPT_CANCELLED' || event.eventType === 'ISSUE_CANCELLED'
              ? 'warning'
              : 'info';
          const actorPrefix = event.actorName ? `[${event.actorName}] ` : '';
          showToast(`${actorPrefix}${event.message}`, toastType);
        }
      },
    });

    return () => {
      if (wsRefreshTimerRef.current) {
        clearTimeout(wsRefreshTimerRef.current);
        wsRefreshTimerRef.current = null;
      }
      client.disconnect();
    };
  }, [currentUser, refreshData, showToast]);

  // Bắt sự kiện buộc logout từ HTTP client (401)
  useEffect(() => {
    const handleLogout = () => {
      if (!currentUserRef.current) return;
      clearSessionState();
      showToast('Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại!', 'warning');
    };
    window.addEventListener('techwms_logout', handleLogout);
    return () => window.removeEventListener('techwms_logout', handleLogout);
  }, [clearSessionState, showToast]);

  // ─── Context Value ─────────────────────────────────────────────────

  return (
    <AppContext.Provider
      value={{
        // Navigation
        page,
        setPage,
        // Toast
        toast,
        showToast,
        hideToast,
        // Auth
        currentUser,
        setCurrentUser,
        authChecking,
        isManager,
        login,
        register,
        logout,
        // UI State
        loading,
        wsStatus,
        markLocalMutation,
        // Data
        products,
        setProducts,
        categories,
        suppliers,
        receipts,
        approvals,
        setApprovals,
        devices,
        setDevices,
        staffList,
        auditLogs,
        monthLocks,
        dashboardStats,
        inventoryReports,
        isMonthLocked,
        setIsMonthLocked,
        // Actions
        refreshData,
        createProduct,
        updateProduct,
        updateProductStatus,
        deleteProduct,
        createSupplier,
        deleteSupplier,
        createReceipt,
        approveReceipt,
        rejectReceipt,
        deleteReceipt,
        lockMonth,
        unlockMonth,
        toggleUserActive,
        createUser,
        updateUser,
        deleteUser,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}
