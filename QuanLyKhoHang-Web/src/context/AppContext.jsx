import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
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

export default function AppProvider({ children }) {
  const [page, setPage] = useState('dashboard');
  const [toast, setToast] = useState(null);
  const [isBackendConnected, setIsBackendConnected] = useState(false);
  const [loading, setLoading] = useState(false);

  // Authentication State - chỉ lấy từ localStorage nếu có token hợp lệ
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = localStorage.getItem('techwms_user');
      const token = localStorage.getItem('techwms_token');
      return saved && token ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  // Business Datasets: Khởi tạo hoàn toàn rỗng - KHÔNG sử dụng mock data
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [receipts, setReceipts] = useState([]);
  const [devices, setDevices] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [monthLocks, setMonthLocks] = useState([]);
  const [dashboardStats, setDashboardStats] = useState(null);
  const [inventoryReports, setInventoryReports] = useState([]);
  const [isMonthLocked, setIsMonthLocked] = useState(false);

  const showToast = useCallback((msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4000);
  }, []);

  // Đăng nhập THỰC TẾ với Spring Boot & MySQL Database - KHÔNG dùng fallback
  const login = async (username, password) => {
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
      showToast(`Đăng nhập thành công! Chào mừng ${userObj.fullName}`, 'success');
      return userObj;
    } catch (err) {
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
    setPage('dashboard');
    showToast('Đã đăng xuất khỏi hệ thống', 'info');
  };

  // Đồng bộ toàn bộ dữ liệu từ Database
  const refreshData = useCallback(async () => {
    if (!localStorage.getItem('techwms_token')) return;

    try {
      setLoading(true);
      const [prodRes, catRes, supRes, recRes, imeiRes, dashRes, invRes] = await Promise.allSettled([
        productApi.getAll(),
        categoryApi.getAll(),
        supplierApi.getAll(),
        receiptApi.getAll(),
        receiptApi.getAllImeis(),
        reportApi.getDashboardStats(),
        reportApi.getInventoryReport(),
      ]);

      // Kiểm tra nếu token không hợp lệ hoặc đã hết hạn (401/403 trên API dùng chung)
      if (prodRes.status === 'rejected' && (prodRes.reason?.status === 401 || prodRes.reason?.status === 403)) {
        console.warn('Phiên đăng nhập không hợp lệ hoặc đã hết hạn (401/403). Đang chuyển về màn hình đăng nhập...');
        logout();
        return;
      }

      if (prodRes.status === 'fulfilled' && Array.isArray(prodRes.value)) {
        const normalizedProducts = prodRes.value.map(p => {
          let displayStatus = 'stopped';
          if (p.status === 'MOI' || p.status === 'new') {
            displayStatus = 'new';
          } else if (p.status === 'DANG_BAN' || p.status === 'active') {
            displayStatus = 'active';
          }
          return {
            ...p,
            id: p.id,
            sku: p.sku,
            name: p.name,
            category: p.categoryName || 'Khác',
            categoryName: p.categoryName || 'Khác',
            price: Number(p.importPrice) || 0,
            importPrice: Number(p.importPrice) || 0,
            status: displayStatus,
            rawStatus: p.status,
            imeiRequired: p.requireImei !== false,
            stock: p.stock || 0
          };
        });
        setProducts(normalizedProducts);
        setIsBackendConnected(true);
      }
      if (catRes.status === 'fulfilled' && Array.isArray(catRes.value)) {
        setCategories(catRes.value);
      }
      if (supRes.status === 'fulfilled' && Array.isArray(supRes.value)) {
        const normalizedSuppliers = supRes.value.map(s => ({
          ...s,
          dbId: s.id,
          id: s.code || `NCC-00${s.id}`,
          code: s.code || `NCC-00${s.id}`,
          name: s.name,
          phone: s.phone || '028 3999 8888',
          address: s.address || 'TP. Hồ Chí Minh'
        }));
        setSuppliers(normalizedSuppliers);
      }
      if (recRes.status === 'fulfilled' && Array.isArray(recRes.value)) {
        setReceipts(recRes.value);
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

      // Nếu là Quản lý kho, load thêm dữ liệu quản trị
      if (currentUser?.role === 'QUAN_LY_KHO') {
        const [usersRes, logsRes, locksRes] = await Promise.allSettled([
          userApi.getAll(),
          auditLogApi.getAll(),
          monthLockApi.getAll(),
        ]);

        if (usersRes.status === 'fulfilled' && Array.isArray(usersRes.value)) {
          const normalizedStaff = usersRes.value.map(u => ({
            id: u.id,
            name: u.fullName || u.username,
            username: u.username,
            email: u.email || `${u.username}@techwms.vn`,
            role: u.role === 'QUAN_LY_KHO' ? 'Quản lý kho' : 'Nhân viên kho',
            rawRole: u.role,
            initials: (u.fullName ? u.fullName.split(' ').map(w => w[0]).join('').slice(-2) : u.username.slice(0, 2)).toUpperCase(),
            active: u.active
          }));
          setStaffList(normalizedStaff);
        }
        if (logsRes.status === 'fulfilled' && Array.isArray(logsRes.value)) {
          const normalizedLogs = logsRes.value.map(l => ({
            id: l.id,
            user: l.user?.fullName || l.user?.username || 'Hệ thống',
            time: l.createdAt ? new Date(l.createdAt).toLocaleTimeString('vi-VN') : 'Vừa xong',
            action: l.description || l.action || 'Thao tác hệ thống'
          }));
          setAuditLogs(normalizedLogs);
        }
        if (locksRes.status === 'fulfilled' && Array.isArray(locksRes.value)) {
          setMonthLocks(locksRes.value);
          const currentYear = new Date().getFullYear();
          const currentMonth = new Date().getMonth() + 1;
          const lockedNow = locksRes.value.some(l => l.year === currentYear && l.month === currentMonth && l.locked);
          setIsMonthLocked(lockedNow);
        }
      } else {
        setStaffList([]);
        setAuditLogs([]);
        setMonthLocks([]);
        setIsMonthLocked(false);
      }
    } catch (err) {
      console.warn('Lỗi khi tải dữ liệu từ Database:', err.message);
    } finally {
      setLoading(false);
    }
  }, [currentUser]);

  // Hành động ghi vào Database thực tế
  const createProduct = async (data) => {
    const payload = {
      ...data,
      status: data.status || 'MOI'
    };
    const res = await productApi.create(payload);
    await refreshData();
    showToast(`Đã thêm sản phẩm: ${data.name}`);
    return res;
  };

  const updateProduct = async (id, data) => {
    const res = await productApi.update(id, data);
    await refreshData();
    showToast(`Đã cập nhật sản phẩm: ${data.name}`);
    return res;
  };

  const updateProductStatus = async (id, status) => {
    const res = await productApi.updateStatus(id, status);
    await refreshData();
    showToast('Đã đổi trạng thái sản phẩm');
    return res;
  };

  const createSupplier = async (data) => {
    const res = await supplierApi.create(data);
    await refreshData();
    showToast(`Đã thêm nhà cung cấp: ${data.name}`);
    return res;
  };

  const deleteSupplier = async (id) => {
    const res = await supplierApi.delete(id);
    await refreshData();
    showToast('Đã xóa nhà cung cấp');
    return res;
  };

  const createReceipt = async (data) => {
    const res = await receiptApi.create(data);
    await refreshData();
    showToast('Tạo phiếu kho thành công và đã lưu vào cơ sở dữ liệu!');
    return res;
  };

  const approveReceipt = async (id, note) => {
    const res = await receiptApi.approve(id, note);
    await refreshData();
    showToast('Đã phê duyệt phiếu kho thành công!');
    return res;
  };

  const rejectReceipt = async (id, note) => {
    const res = await receiptApi.reject(id, note);
    await refreshData();
    showToast('Đã từ chối phiếu kho!');
    return res;
  };

  const deleteReceipt = async (id) => {
    const res = await receiptApi.delete(id);
    await refreshData();
    showToast('Đã xóa phiếu kho');
    return res;
  };

  const lockMonth = async (year, month) => {
    const res = await monthLockApi.lock(year, month);
    await refreshData();
    showToast(`Đã chốt sổ kho tháng ${month}/${year}`);
    return res;
  };

  const unlockMonth = async (year, month) => {
    const res = await monthLockApi.unlock(year, month);
    await refreshData();
    showToast(`Đã mở lại sổ kho tháng ${month}/${year}`);
    return res;
  };

  const toggleUserActive = async (id) => {
    const res = await userApi.toggleActive(id);
    await refreshData();
    showToast('Đã cập nhật trạng thái nhân viên');
    return res;
  };

  const createUser = async (data) => {
    const res = await userApi.create(data);
    await refreshData();
    showToast(`Đã tạo tài khoản cho nhân viên: ${data.fullName}`);
    return res;
  };

  // Khởi chạy đồng bộ dữ liệu khi người dùng đăng nhập
  useEffect(() => {
    if (currentUser) {
      refreshData();
    }
  }, [currentUser, refreshData]);

  // Bắt sự kiện buộc logout từ HTTP client (401)
  useEffect(() => {
    const handleLogoutEvent = () => {
      setCurrentUser(null);
      showToast('Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại!', 'warning');
    };
    window.addEventListener('techwms_logout', handleLogoutEvent);
    return () => window.removeEventListener('techwms_logout', handleLogoutEvent);
  }, [showToast]);

  // Chuyển đổi dữ liệu phiếu từ Database thành cấu trúc approvals cho giao diện
  const approvals = useMemo(() => {
    return receipts.map(r => {
      const isImport = r.type === 'NHAP_KHO';
      let displayStatus = 'Chờ duyệt';
      if (r.status === 'DA_DUYET') {
        displayStatus = isImport ? 'Đã nhập kho' : 'Đã xuất kho';
      } else if (r.status === 'TU_CHOI') {
        displayStatus = 'Từ chối';
      } else {
        displayStatus = isImport ? 'Chờ duyệt số lượng' : 'Chờ duyệt';
      }

      return {
        id: r.code || `#REC-${r.id}`,
        dbId: r.id,
        type: isImport ? 'Nhập kho' : 'Xuất kho',
        creator: r.createdByName || 'Nhân viên kho',
        summary: `${r.totalQuantity || 0} chiếc (${r.supplierName || 'Kho trung tâm'})`,
        status: displayStatus,
        rawStatus: r.status,
        createdAt: r.createdAt ? new Date(r.createdAt).toLocaleString('vi-VN') : '',
        approvedBy: r.approvedByName,
        approvedAt: r.approvedAt ? new Date(r.approvedAt).toLocaleString('vi-VN') : null,
        items: (r.details || []).map(d => ({
          sku: d.productSku,
          name: d.productName,
          qty: d.quantity,
          price: d.unitPrice,
          imeis: d.imeiSerials || []
        }))
      };
    });
  }, [receipts]);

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
      approvals,
      devices, setDevices,
      staffList, setStaffList,
      auditLogs, setAuditLogs,
      monthLocks, setMonthLocks,
      dashboardStats, setDashboardStats,
      inventoryReports, setInventoryReports,
      isMonthLocked, setIsMonthLocked,
      refreshData,
      createProduct,
      updateProduct,
      updateProductStatus,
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
    }}>
      {children}
    </AppContext.Provider>
  );
}
