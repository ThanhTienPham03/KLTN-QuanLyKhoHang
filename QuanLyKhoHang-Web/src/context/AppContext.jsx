import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authApi } from '../api/authApi';
import { productApi } from '../api/productApi';
import { categoryApi } from '../api/categoryApi';
import { supplierApi } from '../api/supplierApi';
import { receiptApi } from '../api/receiptApi';
import { reportApi } from '../api/reportApi';
import { monthLockApi } from '../api/monthLockApi';
import { userApi } from '../api/userApi';
import { auditLogApi } from '../api/auditLogApi';

const AppContext = createContext(null);
export const useApp = () => useContext(AppContext);

// Initial fallback sample data in case backend is loading
const INITIAL_PRODUCTS = [
  { id: 1, sku: 'IPHONE-15-PM-256', name: 'iPhone 15 Pro Max 256GB Titan Tự Nhiên', categoryId: 1, categoryName: 'Điện thoại thông minh', stock: 5, status: 'DANG_BAN', importPrice: 28500000, requireImei: true },
  { id: 2, sku: 'S24-ULTRA-512',   name: 'Samsung Galaxy S24 Ultra 512GB Xám Titan', categoryId: 1, categoryName: 'Điện thoại thông minh', stock: 4, status: 'DANG_BAN', importPrice: 29000000, requireImei: true },
  { id: 3, sku: 'MACBOOK-PRO-14-M3', name: 'MacBook Pro 14 M3 Pro 18GB/512GB',       categoryId: 2, categoryName: 'Laptop & Máy tính xách tay', stock: 3, status: 'DANG_BAN', importPrice: 48000000, requireImei: true },
  { id: 4, sku: 'SONY-WH1000XM5',   name: 'Tai nghe Sony WH-1000XM5 Chống Ồn Bạc',   categoryId: 4, categoryName: 'Phụ kiện công nghệ', stock: 12, status: 'DANG_BAN', importPrice: 6800000, requireImei: false },
];

const INITIAL_CATEGORIES = [
  { id: 1, name: 'Điện thoại thông minh', description: 'Smartphone cao cấp & chính hãng' },
  { id: 2, name: 'Laptop & Máy tính xách tay', description: 'Laptop văn phòng & gaming' },
  { id: 3, name: 'Máy tính bảng', description: 'iPad và máy tính bảng Android' },
  { id: 4, name: 'Phụ kiện công nghệ', description: 'Tai nghe, sạc, cáp, ốp lưng' },
];

const INITIAL_SUPPLIERS = [
  { id: 1, code: 'NCC-001', name: 'Apple Authorized Distributor Vietnam', phone: '028.3822.9999', address: 'Tòa nhà Bitexco, Q1, TP.HCM' },
  { id: 2, code: 'NCC-002', name: 'Samsung Electronics Vietnam Distribution', phone: '028.3822.8888', address: 'Khu Công Nghệ Cao, TP. Thủ Đức' },
  { id: 3, code: 'NCC-003', name: 'Synnex FPT Distribution JSC', phone: '024.7300.6666', address: 'Tòa nhà FPT, Cầu Giấy, Hà Nội' },
];

const INITIAL_RECEIPTS = [
  {
    id: 1, code: 'PNK-202610-001', type: 'NHAP_KHO', status: 'DA_DUYET',
    supplierId: 1, supplierName: 'Apple Authorized Distributor Vietnam',
    createdByName: 'Nhân Viên Trần Thị Kho', approvedByName: 'Trưởng Kho Nguyễn Văn Quản',
    totalQuantity: 5, totalAmount: 142500000, note: 'Nhập kho lô hàng Apple đầu tháng',
    createdAt: new Date().toISOString(),
    details: [
      { id: 1, productId: 1, productSku: 'IPHONE-15-PM-256', productName: 'iPhone 15 Pro Max 256GB Titan Tự Nhiên', quantity: 5, unitPrice: 28500000, totalPrice: 142500000, imeiSerials: ['358921102938401', '358921102938402', '358921102938403', '358921102938404', '358921102938405'] }
    ]
  }
];

const INITIAL_STAFF = [
  { id: 1, username: 'admin', fullName: 'Trưởng Kho Nguyễn Văn Quản', email: 'admin@techwms.vn', role: 'QUAN_LY_KHO', active: true },
  { id: 2, username: 'nhanvien', fullName: 'Nhân Viên Trần Thị Kho', email: 'nhanvien@techwms.vn', role: 'NHAN_VIEN_KHO', active: true },
];

const INITIAL_LOGS = [
  { id: 1, user: { fullName: 'Trưởng Kho Nguyễn Văn Quản' }, action: 'DUYET_PHIEU', description: 'Phê duyệt phiếu nhập kho PNK-202610-001', createdAt: new Date().toISOString() },
  { id: 2, user: { fullName: 'Nhân Viên Trần Thị Kho' }, action: 'TAO_PHIEU', description: 'Lập phiếu nhập kho lô hàng Apple mới', createdAt: new Date(Date.now() - 3600000).toISOString() },
];

export default function AppProvider({ children }) {
  const [page, setPage] = useState('dashboard');
  const [toast, setToast] = useState(null);
  const [isBackendConnected, setIsBackendConnected] = useState(false);
  const [loading, setLoading] = useState(false);

  // Authentication State
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = localStorage.getItem('techwms_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  // Business Datasets
  const [products, setProducts] = useState(INITIAL_PRODUCTS);
  const [categories, setCategories] = useState(INITIAL_CATEGORIES);
  const [suppliers, setSuppliers] = useState(INITIAL_SUPPLIERS);
  const [receipts, setReceipts] = useState(INITIAL_RECEIPTS);
  const [staffList, setStaffList] = useState(INITIAL_STAFF);
  const [auditLogs, setAuditLogs] = useState(INITIAL_LOGS);
  const [monthLocks, setMonthLocks] = useState([]);
  const [dashboardStats, setDashboardStats] = useState(null);
  const [inventoryReports, setInventoryReports] = useState([]);
  const [isMonthLocked, setIsMonthLocked] = useState(false);

  const showToast = useCallback((msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4000);
  }, []);

  // Login handler with Spring Boot Backend + Graceful Fallback
  const login = async (username, password, allowFallback = true) => {
    try {
      setLoading(true);
      const data = await authApi.login(username, password);
      localStorage.setItem('techwms_token', data.token);
      const userObj = {
        id: data.id,
        username: data.username,
        fullName: data.fullName,
        email: data.email,
        role: data.role,
      };
      localStorage.setItem('techwms_user', JSON.stringify(userObj));
      setCurrentUser(userObj);
      setIsBackendConnected(true);
      showToast(`Đăng nhập Live Backend thành công! Chào mừng ${userObj.fullName}`, 'success');
      return userObj;
    } catch (err) {
      if (allowFallback && err.isNetworkError) {
        // Fallback demo mode when Spring Boot is offline
        const isAdm = username.toLowerCase() === 'admin';
        const fallbackUser = {
          id: isAdm ? 1 : 2,
          username: username,
          fullName: isAdm ? 'Trưởng Kho Nguyễn Văn Quản' : 'Nhân Viên Trần Thị Kho',
          email: isAdm ? 'admin@techwms.vn' : 'nhanvien@techwms.vn',
          role: isAdm ? 'QUAN_LY_KHO' : 'NHAN_VIEN_KHO',
        };
        localStorage.setItem('techwms_user', JSON.stringify(fallbackUser));
        setCurrentUser(fallbackUser);
        setIsBackendConnected(false);
        showToast('Đang mở giao diện! (Hãy khởi động Spring Boot để đồng bộ Database trực tiếp)', 'warning');
        return fallbackUser;
      }
      showToast(err.message || 'Đăng nhập không thành công', 'error');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('techwms_token');
    localStorage.removeItem('techwms_user');
    setCurrentUser(null);
    setPage('dashboard');
    showToast('Đã đăng xuất khỏi hệ thống', 'info');
  };

  // Refresh all backend data
  const refreshData = useCallback(async () => {
    if (!localStorage.getItem('techwms_token')) return;

    try {
      setLoading(true);
      const [prodRes, catRes, supRes, recRes, dashRes, invRes] = await Promise.allSettled([
        productApi.getAll(),
        categoryApi.getAll(),
        supplierApi.getAll(),
        receiptApi.getAll(),
        reportApi.getDashboardStats(),
        reportApi.getInventoryReport(),
      ]);

      if (prodRes.status === 'fulfilled' && Array.isArray(prodRes.value)) {
        setProducts(prodRes.value);
        setIsBackendConnected(true);
      }
      if (catRes.status === 'fulfilled' && Array.isArray(catRes.value)) {
        setCategories(catRes.value);
      }
      if (supRes.status === 'fulfilled' && Array.isArray(supRes.value)) {
        setSuppliers(supRes.value);
      }
      if (recRes.status === 'fulfilled' && Array.isArray(recRes.value)) {
        setReceipts(recRes.value);
      }
      if (dashRes.status === 'fulfilled' && dashRes.value) {
        setDashboardStats(dashRes.value);
      }
      if (invRes.status === 'fulfilled' && Array.isArray(invRes.value)) {
        setInventoryReports(invRes.value);
      }

      // If Quản lý kho, load staff, audit logs and month locks
      if (currentUser?.role === 'QUAN_LY_KHO') {
        const [usersRes, logsRes, locksRes] = await Promise.allSettled([
          userApi.getAll(),
          auditLogApi.getAll(),
          monthLockApi.getAll(),
        ]);

        if (usersRes.status === 'fulfilled' && Array.isArray(usersRes.value)) {
          setStaffList(usersRes.value);
        }
        if (logsRes.status === 'fulfilled' && Array.isArray(logsRes.value)) {
          setAuditLogs(logsRes.value);
        }
        if (locksRes.status === 'fulfilled' && Array.isArray(locksRes.value)) {
          setMonthLocks(locksRes.value);
          const currentYear = new Date().getFullYear();
          const currentMonth = new Date().getMonth() + 1;
          const lockedNow = locksRes.value.some(l => l.year === currentYear && l.month === currentMonth && l.locked);
          setIsMonthLocked(lockedNow);
        }
      } else {
        // Nhân viên kho: xóa dữ liệu fallback cũ, không có quyền xem
        setStaffList([]);
        setAuditLogs([]);
        setMonthLocks([]);
        setIsMonthLocked(false);
      }
    } catch (err) {
      console.warn('Lỗi đồng bộ dữ liệu Backend:', err.message);
    } finally {
      setLoading(false);
    }
  }, [currentUser]);

  // Initial fetch on mount or auth change
  useEffect(() => {
    if (currentUser) {
      refreshData();
    }
  }, [currentUser, refreshData]);

  // Listen to forced logout
  useEffect(() => {
    const handleLogoutEvent = () => {
      setCurrentUser(null);
      showToast('Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại!', 'warning');
    };
    window.addEventListener('techwms_logout', handleLogoutEvent);
    return () => window.removeEventListener('techwms_logout', handleLogoutEvent);
  }, [showToast]);

  return (
    <AppContext.Provider value={{
      page, setPage,
      toast, showToast,
      currentUser, setCurrentUser,
      login, logout,
      loading, isBackendConnected,
      products, setProducts,
      categories, setCategories,
      suppliers, setSuppliers,
      receipts, setReceipts,
      staffList, setStaffList,
      auditLogs, setAuditLogs,
      monthLocks, setMonthLocks,
      dashboardStats, setDashboardStats,
      inventoryReports, setInventoryReports,
      isMonthLocked, setIsMonthLocked,
      refreshData,
    }}>
      {children}
    </AppContext.Provider>
  );
}
