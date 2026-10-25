import React, { useState, useMemo, useEffect } from 'react';
import { useApp } from './context/AppContext';
import {
  Boxes,
  LayoutDashboard,
  Cpu,
  Keyboard,
  ClipboardCheck,
  FileSpreadsheet,
  Users,
  LogOut,
  Search,
  Bell,
  ShieldCheck,
  TrendingUp,
  Clock,
  AlertTriangle,
  UserCheck,
  Plus,
  Pen,
  FileText,
  Save,
  Check,
  X,
  Lock,
  Unlock,
  History,
  CheckCircle2,
  Trash2,
  Building2,
  LogIn,
  ArrowLeftRight,
  ArrowDownRight,
  ArrowUpRight,
  ScanBarcode,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  Menu
} from 'lucide-react';
import ImportPage from './views/ImportPage';
import ExportPage from './views/ExportPage';
import InventoryPage from './views/InventoryPage';
import ImeiPage from './views/ImeiPage';
import ApprovalsPage from './views/ApprovalsPage';
import SuppliersPage from './views/SuppliersPage';
import ReportsPage from './views/ReportsPage';
import MonthLockPage from './views/MonthLockPage';
import StaffPage from './views/StaffPage';
import AuditLogPage from './views/AuditLogPage';

const NAV_GROUPS = [
  {
    title: 'Tổng quan',
    items: [
      { key: 'dashboard', label: 'Tổng quan (Dashboard)', icon: LayoutDashboard, color: '' },
      { key: 'products', label: 'Danh mục Sản phẩm', icon: Cpu, color: 'text-blue-400' }
    ]
  },
  {
    title: 'Nghiệp vụ kho',
    items: [
      { key: 'import', label: 'Phiếu Nhập kho', icon: ArrowDownRight, color: 'text-emerald-400' },
      { key: 'export', label: 'Phiếu Xuất kho', icon: ArrowUpRight, color: 'text-blue-400' },
      { key: 'imei', label: 'Quản lý IMEI / Serial', icon: ScanBarcode, color: 'text-cyan-400' },
      { key: 'approvals', label: 'Duyệt phiếu', icon: ClipboardCheck, color: 'text-amber-400', managerOnly: true },
      { key: 'suppliers', label: 'Nhà cung cấp', icon: Building2, color: 'text-sky-400' }
    ]
  },
  {
    title: 'Báo cáo & Kế toán',
    items: [
      { key: 'reports', label: 'Báo cáo', icon: FileSpreadsheet, color: 'text-purple-400' },
      { key: 'monthlock', label: 'Chốt sổ', icon: Lock, color: 'text-orange-400', managerOnly: true }
    ]
  },
  {
    title: 'Quản trị',
    items: [
      { key: 'staff', label: 'Nhân viên', icon: Users, color: 'text-rose-400', managerOnly: true },
      { key: 'auditlog', label: 'Nhật ký thao tác', icon: History, color: 'text-indigo-400', managerOnly: true }
    ]
  }
];

export default function App() {
  const {
    currentUser,
    login,
    logout,
    products,
    categories,
    suppliers,
    setSuppliers,
    receipts,
    approvals,
    devices,
    setDevices,
    staffList,
    setStaffList,
    auditLogs,
    isMonthLocked,
    setIsMonthLocked,
    refreshData,
    createProduct,
    updateProduct,
    updateProductStatus,
    createSupplier,
    deleteSupplier,
    createReceipt,
    approveReceipt,
    rejectReceipt,
    lockMonth,
    unlockMonth,
    toggleUserActive,
    createUser,
    loading
  } = useApp();

  const isLoggedIn = !!currentUser;
  const isManager = currentUser?.role === 'QUAN_LY_KHO' || currentUser?.role === 'Quản lý kho';

  const [activeTab, setActiveTab] = useState('dashboard');
  const [toastMsg, setToastMsg] = useState(null);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [collapsedGroups, setCollapsedGroups] = useState({});

  const toggleGroup = (title) => {
    setCollapsedGroups(prev => ({
      ...prev,
      [title]: !prev[title]
    }));
  };

  // State cho Tìm kiếm & Danh mục sản phẩm
  const [productSearch, setProductSearch] = useState('');
  const [productCategoryFilter, setProductCategoryFilter] = useState('ALL');

  // Nghiệp vụ: mỗi máy chỉ có duy nhất 1 mã IMEI/Serial -> mỗi bản ghi là 1 máy
  const [receiptType, setReceiptType] = useState('import');
  const [imeiInput, setImeiInput] = useState('');
  const [selectedSku, setSelectedSku] = useState(products[0]?.sku || '');

  // State cho Nhà cung cấp
  const [newSupplierName, setNewSupplierName] = useState('');
  const [newSupplierPhone, setNewSupplierPhone] = useState('');

  // State cho form Đăng nhập (Mặc định tài khoản database admin/123456)
  const [loginUsername, setLoginUsername] = useState('admin');
  const [loginPassword, setLoginPassword] = useState('123456');
  const [loginError, setLoginError] = useState('');

  // State cho Modal Thêm / Chỉnh sửa Sản phẩm
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProductSku, setEditingProductSku] = useState(null);
  const [productForm, setProductForm] = useState({
    sku: '',
    name: '',
    category: 'Smartphone',
    status: 'active',
    imeiRequired: true,
    price: ''
  });
  const [productFormError, setProductFormError] = useState('');

  const showAlert = (msg) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg(null);
    }, 3500);
  };

  const handleAddImei = (e, supplierName, customImei, customProduct) => {
    e?.preventDefault?.();
    let val = (customImei !== undefined ? customImei : imeiInput).trim().replace(/\s+/g, '').toUpperCase();
    let product = customProduct || products.find(p => p.sku === selectedSku) || products[0];

    if (!val) {
      showAlert('Vui lòng tự nhập mã Serial / IMEI cho thiết bị!');
      return;
    }

    const isImeiFormat =
      product?.category === 'Smartphone' ||
      product?.name?.toLowerCase().includes('lte') ||
      product?.name?.toLowerCase().includes('imei') ||
      product?.name?.toLowerCase().includes('cellular') ||
      product?.name?.toLowerCase().includes('phone') ||
      product?.name?.toLowerCase().includes('galaxy') ||
      product?.name?.toLowerCase().includes('iphone');

    if (isImeiFormat && !/^\d{15}$/.test(val)) {
      showAlert('Mã IMEI thiết bị phải gồm đúng 15 chữ số!');
      return;
    }
    if (!isImeiFormat && !/^[A-Z0-9\-_]{6,25}$/.test(val)) {
      showAlert('Số Serial (S/N) phải gồm 6-25 ký tự chữ/số/dấu gạch!');
      return;
    }

    const existed = devices.find(d => d.imei === val);
    if (existed) {
      showAlert(`Mã ${val} đã tồn tại trong danh sách kho (Thiết bị: ${existed.sku})!`);
      return;
    }

    const sup = supplierName || (suppliers[0]?.name || 'Kho trung tâm');
    setDevices(prev => [...prev, { imei: val, sku: product?.sku || 'SP', supplier: sup, status: 'Trong kho' }]);
    setImeiInput('');
    showAlert(`Đã thêm thiết bị "${product?.name || product?.sku}" vào danh sách! Mã: ${val}`);
  };

  const handleRemoveImei = (code) => {
    setDevices(prev => prev.filter(d => d.imei !== code));
    showAlert(`Đã xóa thiết bị có mã: ${code}`);
  };

  const handleSaveReceipt = async (receiptInfo) => {
    if (isMonthLocked) {
      showAlert('Kỳ tháng hiện tại đang bị KHÓA SỔ! Không thể tạo phiếu mới khi sổ đang chốt.');
      return;
    }

    const { type = 'import', supplierName = '', items: incomingItems, selectedDevices = [] } = receiptInfo || {};
    let finalItems = [];

    if (incomingItems && incomingItems.length > 0) {
      finalItems = incomingItems.map(it => ({
        sku: it.sku,
        qty: Number(it.qty) || 1,
        imeis: it.imeis || []
      }));
    } else if (selectedDevices.length > 0) {
      const skuMap = {};
      selectedDevices.forEach(d => {
        if (!skuMap[d.sku]) {
          skuMap[d.sku] = { sku: d.sku, qty: 0, imeis: [] };
        }
        skuMap[d.sku].qty += 1;
        if (d.imei) skuMap[d.sku].imeis.push(d.imei);
      });
      finalItems = Object.values(skuMap);
    } else {
      showAlert('Phiếu chưa có sản phẩm nào. Vui lòng thêm mặt hàng và số lượng trước khi gửi duyệt!');
      return;
    }

    const isImport = type === 'import';
    const matchedSupplier = suppliers.find(s => s.name === supplierName) || suppliers[0];

    const details = finalItems.map(it => {
      const prod = products.find(p => p.sku === it.sku);
      return {
        productId: prod?.id || prod?.dbId || 1,
        quantity: it.qty,
        unitPrice: prod?.price || 0,
        imeiSerials: it.imeis || []
      };
    });

    try {
      await createReceipt({
        type: isImport ? 'NHAP_KHO' : 'XUAT_KHO',
        supplierId: matchedSupplier?.dbId || matchedSupplier?.id || null,
        note: receiptInfo.note || `${isImport ? 'Nhập kho' : 'Xuất kho'} từ giao diện TechWMS`,
        details
      });
      showAlert(`Đã tạo phiếu ${isImport ? 'Nhập kho' : 'Xuất kho'} và lưu vào Cơ sở dữ liệu thành công!`);
      setActiveTab('approvals');
    } catch (err) {
      showAlert(`Lỗi khi tạo phiếu kho: ${err.message}`);
    }
  };

  const handleSubmitTicketImeis = (ticketId, updatedItems) => {
    showAlert(`Đã nạp mã IMEI cho phiếu ${ticketId} thành công - Bước 3: Gửi Quản lý duyệt lại lần 2!`);
    setActiveTab('approvals');
  };

  const toggleProductStatus = async (sku) => {
    const currentProd = products.find(p => p.sku === sku);
    if (!currentProd) return;
    let nextStatus = 'DANG_BAN';
    let statusLabel = 'Đã mở bán';
    if (currentProd.status === 'active' || currentProd.rawStatus === 'DANG_BAN') {
      nextStatus = 'NGUNG_BAN';
      statusLabel = 'Đã ngừng bán';
    } else if (currentProd.status === 'new' || currentProd.rawStatus === 'MOI') {
      nextStatus = 'DANG_BAN';
      statusLabel = 'Đã mở bán';
    } else {
      nextStatus = 'DANG_BAN';
      statusLabel = 'Đã mở bán lại';
    }
    try {
      await updateProductStatus(currentProd.id || currentProd.dbId, nextStatus);
      showAlert(`${statusLabel} sản phẩm ${sku}`);
    } catch (err) {
      showAlert(`Lỗi khi đổi trạng thái: ${err.message}`);
    }
  };

  const handleOpenAddProduct = () => {
    setEditingProductSku(null);
    setProductForm({
      sku: '',
      name: '',
      category: categories[0]?.name || 'Điện thoại',
      status: 'MOI',
      imeiRequired: true,
      price: ''
    });
    setProductFormError('');
    setIsProductModalOpen(true);
  };

  const handleOpenEditProduct = (p) => {
    setEditingProductSku(p.sku);
    setProductForm({
      sku: p.sku,
      name: p.name,
      category: p.category || (categories[0]?.name || 'Điện thoại'),
      status: p.rawStatus || (p.status === 'new' ? 'MOI' : (p.status === 'active' ? 'DANG_BAN' : 'NGUNG_BAN')),
      imeiRequired: p.imeiRequired !== false,
      price: p.price !== undefined ? p.price : ''
    });
    setProductFormError('');
    setIsProductModalOpen(true);
  };

  const handleCloseProductModal = () => {
    setIsProductModalOpen(false);
    setEditingProductSku(null);
    setProductFormError('');
  };

  const handleSaveProductForm = async (e) => {
    e.preventDefault();
    const cleanSku = (productForm.sku || '').trim().toUpperCase();
    const cleanName = (productForm.name || '').trim();

    if (!cleanSku) {
      setProductFormError('Vui lòng nhập Mã cho sản phẩm!');
      return;
    }
    if (!cleanName) {
      setProductFormError('Vui lòng nhập Tên sản phẩm!');
      return;
    }

    try {
      const selectedCat = categories.find(c => c.name === productForm.category) || categories[0];
      const catId = selectedCat?.id || 1;

      if (!editingProductSku) {
        const exists = products.some(p => p.sku.toUpperCase() === cleanSku);
        if (exists) {
          setProductFormError(`Mã "${cleanSku}" đã tồn tại trong danh mục! Vui lòng chọn mã khác.`);
          return;
        }

        await createProduct({
          sku: cleanSku,
          name: cleanName,
          categoryId: catId,
          requireImei: productForm.imeiRequired !== false,
          importPrice: productForm.price !== '' ? Number(productForm.price) || 0 : 0,
          status: 'MOI',
          description: cleanName
        });
        showAlert(`Đã thêm sản phẩm mới ở trạng thái Mới vào Database: ${cleanSku} - ${cleanName}`);
      } else {
        const currentProd = products.find(p => p.sku === editingProductSku);
        if (currentProd) {
          let updateStatusVal = productForm.status;
          if (updateStatusVal === 'active') updateStatusVal = 'DANG_BAN';
          if (updateStatusVal === 'stopped') updateStatusVal = 'NGUNG_BAN';
          if (updateStatusVal === 'new') updateStatusVal = 'MOI';

          await updateProduct(currentProd.id || currentProd.dbId, {
            sku: cleanSku,
            name: cleanName,
            categoryId: catId,
            requireImei: productForm.imeiRequired !== false,
            importPrice: productForm.price !== '' ? Number(productForm.price) || 0 : 0,
            status: updateStatusVal || 'DANG_BAN',
            description: cleanName
          });
          showAlert(`Đã cập nhật sản phẩm trong Database: ${editingProductSku} - ${cleanName}`);
        }
      }
      setIsProductModalOpen(false);
      setEditingProductSku(null);
    } catch (err) {
      setProductFormError(err.message || 'Lỗi khi lưu sản phẩm vào Database');
    }
  };

  const handleApproval = async (id, decision) => {
    if (!isManager) {
      showAlert('Chỉ Quản lý kho mới có quyền phê duyệt phiếu nhập/xuất kho!');
      return;
    }

    if (isMonthLocked) {
      showAlert('Kỳ tháng đang bị KHÓA SỔ! Vui lòng mở khóa sổ tháng trước khi phê duyệt phiếu!');
      return;
    }

    const targetTicket = approvals.find(a => a.id === id);
    if (!targetTicket) return;

    try {
      if (decision === 'Từ chối') {
        await rejectReceipt(targetTicket.dbId || targetTicket.id, 'Quản lý kho từ chối');
        showAlert(`Đã TỪ CHỐI phiếu ${id} trên cơ sở dữ liệu.`);
      } else {
        await approveReceipt(targetTicket.dbId || targetTicket.id, 'Quản lý kho phê duyệt');
        showAlert(`Đã DUYỆT thành công phiếu ${id} và cập nhật tồn kho trong Database!`);
      }
    } catch (err) {
      showAlert(`Lỗi khi phê duyệt phiếu: ${err.message}`);
    }
  };

  const handleAddSupplier = async (e) => {
    e.preventDefault();
    if (!newSupplierName.trim()) {
      showAlert('Vui lòng nhập tên nhà cung cấp!');
      return;
    }
    try {
      await createSupplier({
        name: newSupplierName.trim(),
        phone: newSupplierPhone || '028 3999 8888',
        address: 'TP. Hồ Chí Minh'
      });
      setNewSupplierName('');
      setNewSupplierPhone('');
      showAlert(`Đã thêm nhà cung cấp vào Database: ${newSupplierName.trim()}`);
    } catch (err) {
      showAlert(`Lỗi khi thêm nhà cung cấp: ${err.message}`);
    }
  };

  const handleDeleteSupplier = async (id, name) => {
    try {
      const target = suppliers.find(s => s.id === id || s.dbId === id);
      await deleteSupplier(target?.dbId || id);
      showAlert(`Đã xóa nhà cung cấp "${name}" khỏi Database!`);
    } catch (err) {
      showAlert(`Lỗi khi xóa nhà cung cấp: ${err.message}`);
    }
  };

  const handleToggleMonthLock = async () => {
    const year = new Date().getFullYear();
    const month = new Date().getMonth() + 1;
    try {
      if (isMonthLocked) {
        await unlockMonth(year, month);
        showAlert(`Đã mở khóa sổ tháng ${month}/${year} trên Database!`);
      } else {
        await lockMonth(year, month);
        showAlert(`Đã chốt khóa sổ tháng ${month}/${year} trên Database thành công!`);
      }
    } catch (err) {
      showAlert(`Lỗi khi thao tác khóa sổ: ${err.message}`);
    }
  };

  const toggleStaffStatus = async (id) => {
    try {
      await toggleUserActive(id);
      showAlert(`Đã cập nhật trạng thái hoạt động của nhân viên ID #${id} trong Database`);
    } catch (err) {
      showAlert(`Lỗi khi cập nhật nhân viên: ${err.message}`);
    }
  };

  const handleCreateStaff = async (staffData) => {
    try {
      await createUser({
        username: staffData.username,
        password: staffData.password || '123456',
        fullName: staffData.fullName,
        email: staffData.email,
        role: staffData.role === 'Quản lý kho' ? 'QUAN_LY_KHO' : 'NHAN_VIEN_KHO',
        active: true
      });
      showAlert(`Đã tạo tài khoản nhân viên "${staffData.fullName}" vào Database thành công!`);
    } catch (err) {
      showAlert(`Lỗi khi tạo nhân viên: ${err.message}`);
    }
  };

  // Xử lý đăng nhập thực tế với Database
  const handleLogin = async (e) => {
    e?.preventDefault?.();
    setLoginError('');
    try {
      await login(loginUsername.trim(), loginPassword);
      showAlert(`Đăng nhập thành công với tài khoản: ${loginUsername.trim()}`);
    } catch (err) {
      setLoginError(err.message || 'Tài khoản hoặc mật khẩu không chính xác!');
    }
  };

  // Chọn nhanh tài khoản database để kiểm thử phân quyền
  const handleSelectDemoAccount = async (u, p) => {
    setLoginUsername(u);
    setLoginPassword(p);
    setLoginError('');
    try {
      await login(u, p);
      showAlert(`Đăng nhập thành công tài khoản: ${u}`);
    } catch (err) {
      setLoginError(err.message || 'Lỗi đăng nhập');
    }
  };

  // Chuyển đổi nhanh vai trò Quản lý ⇋ Nhân viên trên thanh Header bằng tài khoản Database
  const handleQuickToggleRole = async () => {
    try {
      if (isManager) {
        await login('nhanvien', '123456');
        showAlert('Đã chuyển quyền sang Nhân viên kho (nhanvien)');
      } else {
        await login('admin', '123456');
        showAlert('Đã chuyển quyền sang Quản lý kho (admin)');
      }
    } catch (err) {
      showAlert(`Lỗi chuyển tài khoản: ${err.message}`);
    }
  };

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-6 font-sans">
        <div className="bg-white rounded-3xl shadow-2xl flex flex-col lg:flex-row max-w-5xl w-full overflow-hidden border border-slate-800/20">
          {/* CỘT TRÁI: GIỚI THIỆU HỆ THỐNG */}
          <div className="lg:w-5/12 bg-gradient-to-br from-blue-700 via-indigo-800 to-slate-900 p-8 lg:p-10 text-white flex flex-col justify-between">
            <div>
              <div className="flex items-center space-x-3 text-2xl font-bold">
                <div className="w-11 h-11 bg-white/20 backdrop-blur-md rounded-2xl flex items-center justify-center border border-white/30 shadow-lg">
                  <Boxes className="w-6 h-6 text-white" />
                </div>
                <span>TechWMS Pro</span>
              </div>
              <p className="mt-3 text-blue-100 text-xs leading-relaxed">
                Hệ thống Quản lý Kho hàng Điện tử & Công nghệ thông minh. Kiểm soát Serial/IMEI, luồng duyệt phiếu đa cấp và bảo vệ an toàn dữ liệu.
              </p>
            </div>

            <div className="space-y-3 my-8">
              <div className="bg-white/10 backdrop-blur-sm p-3.5 rounded-2xl border border-white/10 text-xs flex items-center space-x-3">
                <ShieldCheck className="w-5 h-5 text-amber-300 shrink-0" />
                <div>
                  <p className="font-bold text-white">Phân quyền 2 cấp độc lập</p>
                  <p className="text-[11px] text-blue-200">Quản lý kho (Toàn quyền) &amp; Nhân viên kho (Nghiệp vụ)</p>
                </div>
              </div>
              <div className="bg-white/10 backdrop-blur-sm p-3.5 rounded-2xl border border-white/10 text-xs flex items-center space-x-3">
                <ScanBarcode className="w-5 h-5 text-cyan-300 shrink-0" />
                <div>
                  <p className="font-bold text-white">Quản lý IMEI &amp; Serial (S/N)</p>
                  <p className="text-[11px] text-blue-200">Tự nhập tay từng thiết bị, chuẩn hóa dữ liệu kho</p>
                </div>
              </div>
              <div className="bg-white/10 backdrop-blur-sm p-3.5 rounded-2xl border border-white/10 text-xs flex items-center space-x-3">
                <Lock className="w-5 h-5 text-emerald-300 shrink-0" />
                <div>
                  <p className="font-bold text-white">Khóa / Mở sổ &amp; Duyệt phiếu</p>
                  <p className="text-[11px] text-blue-200">Chỉ cấp quản lý mới được phê duyệt và chốt sổ</p>
                </div>
              </div>
            </div>

            <div className="text-[11px] text-blue-300 border-t border-white/10 pt-3 flex justify-between items-center">
              <span>Khóa luận tốt nghiệp KLTN</span>
              <span className="font-semibold text-white">v2.5 Pro Active</span>
            </div>
          </div>

          {/* CỘT PHẢI: FORM ĐĂNG NHẬP & CHỌN VAI TRÒ NHANH */}
          <div className="lg:w-7/12 p-8 lg:p-10 flex flex-col justify-center bg-slate-50/50">
            <div>
              <h2 className="text-2xl font-bold text-slate-800">Đăng nhập hệ thống</h2>
              <p className="text-xs text-slate-500 mt-1 mb-5">
                Chọn tài khoản demo để kiểm thử phân quyền ngay, hoặc tự nhập tài khoản.
              </p>
            </div>

            {/* CHỌN NHANH TÀI KHOẢN THEO QUYỀN (DEMO ACCOUNTS) */}
            <div className="space-y-2 mb-5">
              <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                ⚡ Chọn nhanh vai trò để kiểm thử phân quyền:
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {/* Account 1: Quản lý kho */}
                <button
                  type="button"
                  onClick={() => handleSelectDemoAccount('admin', '123456')}
                  className="p-3 bg-white hover:bg-blue-50/60 border-2 border-blue-200 hover:border-blue-500 rounded-2xl text-left transition-all shadow-sm group cursor-pointer"
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full border border-blue-200">
                      👔 Quản lý kho
                    </span>
                    <span className="text-[11px] font-semibold text-blue-600 group-hover:underline flex items-center">
                      Đăng nhập →
                    </span>
                  </div>
                  <p className="text-xs font-bold text-slate-800">Quản Lý Kho (admin)</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">Toàn quyền duyệt phiếu, chốt sổ, quản lý nhân viên</p>
                </button>

                {/* Account 2: Nhân viên kho */}
                <button
                  type="button"
                  onClick={() => handleSelectDemoAccount('nhanvien', '123456')}
                  className="p-3 bg-white hover:bg-emerald-50/60 border-2 border-emerald-200 hover:border-emerald-500 rounded-2xl text-left transition-all shadow-sm group cursor-pointer"
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full border border-emerald-200">
                      📦 Nhân viên kho
                    </span>
                    <span className="text-[11px] font-semibold text-emerald-600 group-hover:underline flex items-center">
                      Đăng nhập →
                    </span>
                  </div>
                  <p className="text-xs font-bold text-slate-800">Nhân Viên Kho (nhanvien)</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">Nghiệp vụ kho, nhập Serial/IMEI, tạo phiếu</p>
                </button>
              </div>
            </div>

            {/* FORM NHẬP TÀI KHOẢN THỦ CÔNG */}
            <form onSubmit={handleLogin} className="space-y-3.5 border-t border-slate-200 pt-4">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  Hoặc đăng nhập bằng tài khoản Database:
                </span>
                <span className="text-[11px] text-slate-400">Mật khẩu mặc định: <b>123456</b></span>
              </div>

              {loginError && (
                <div className="bg-rose-50 border border-rose-200 text-rose-700 p-2.5 rounded-xl text-xs flex items-center space-x-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
                  <span>{loginError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Tài khoản đăng nhập</label>
                <input
                  type="text"
                  value={loginUsername}
                  onChange={(e) => setLoginUsername(e.target.value)}
                  placeholder="admin hoặc nhanvien..."
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs font-semibold focus:border-blue-600 focus:ring-1 focus:ring-blue-100 outline-none transition"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Mật khẩu</label>
                <input
                  type="password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Nhập mật khẩu (123456)"
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs font-semibold focus:border-blue-600 focus:ring-1 focus:ring-blue-100 outline-none transition"
                  required
                />
              </div>

              <button
                type="submit"
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 rounded-xl shadow-lg shadow-blue-600/20 transition flex items-center justify-center space-x-2 text-xs cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                <span>Đăng nhập vào Hệ thống Kho</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  const filteredProducts = products.filter(p => {
    const matchSearch = p.name.toLowerCase().includes(productSearch.toLowerCase()) || p.sku.toLowerCase().includes(productSearch.toLowerCase());
    const matchCat = productCategoryFilter === 'ALL' || p.category === productCategoryFilter;
    return matchSearch && matchCat;
  });

  return (
    <div className="bg-slate-100 font-sans text-slate-800 antialiased flex h-screen overflow-hidden">
      {/* Sidebar */}
      <aside className={`${isSidebarCollapsed ? 'w-20' : 'w-72'} bg-slate-900 text-slate-300 flex flex-col justify-between shrink-0 shadow-xl z-20 transition-all duration-300 ease-in-out`}>
        <div className="flex-1 overflow-y-auto">
          {/* Header Brand */}
          <div className={`p-4 flex items-center ${isSidebarCollapsed ? 'justify-center' : 'justify-between'} border-b border-slate-800 transition-all`}>
            {!isSidebarCollapsed ? (
              <>
                <div className="flex items-center space-x-3 text-white font-bold text-lg overflow-hidden">
                  <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center shadow-md shadow-blue-500/30 shrink-0">
                    <Boxes className="w-5 h-5 text-white" />
                  </div>
                  <div className="truncate">
                    <h1 className="leading-tight">TechWMS Pro</h1>
                    <span className="text-xs text-slate-400 font-normal">Quản lý kho công nghệ</span>
                  </div>
                </div>
                <button
                  id="btn-collapse-sidebar"
                  onClick={() => setIsSidebarCollapsed(true)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors shrink-0"
                  title="Thu gọn menu"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
              </>
            ) : (
              <button
                id="btn-expand-sidebar"
                onClick={() => setIsSidebarCollapsed(false)}
                className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center shadow-md shadow-blue-500/30 text-white hover:bg-blue-500 transition-all group relative"
                title="Mở rộng menu"
              >
                <Boxes className="w-5 h-5" />
                <span className="absolute -bottom-1 -right-1 bg-slate-800 text-slate-300 rounded-full p-0.5 border border-slate-700">
                  <ChevronRight className="w-3 h-3" />
                </span>
              </button>
            )}
          </div>

          {/* Navigation Menu */}
          <nav className="p-3 space-y-3 text-sm">
            {NAV_GROUPS.map((group) => {
              const isGroupCollapsed = collapsedGroups[group.title];
              return (
                <div key={group.title} className="space-y-1">
                  {!isSidebarCollapsed ? (
                    <button
                      onClick={() => toggleGroup(group.title)}
                      className="w-full flex items-center justify-between px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400 hover:text-slate-200 transition-colors group rounded-lg hover:bg-slate-800/40"
                      title={isGroupCollapsed ? `Mở rộng ${group.title}` : `Thu gọn ${group.title}`}
                    >
                      <span>{group.title}</span>
                      {isGroupCollapsed ? (
                        <ChevronRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-slate-300 transition-transform" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5 text-slate-500 group-hover:text-slate-300 transition-transform" />
                      )}
                    </button>
                  ) : (
                    <div className="w-8 h-px bg-slate-800 mx-auto my-2" />
                  )}

                  {/* Expanded group items */}
                  {(!isSidebarCollapsed && !isGroupCollapsed) && (
                    <div className="space-y-1 transition-all">
                      {group.items.map(({ key, label, icon: Icon, color, managerOnly }) => {
                        const isRestricted = managerOnly && !isManager;
                        return (
                          <button
                            key={key}
                            id={`nav-${key}`}
                            onClick={() => setActiveTab(key)}
                            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl transition-all cursor-pointer ${
                              activeTab === key
                                ? 'bg-blue-600 text-white font-medium shadow-lg shadow-blue-600/20'
                                : 'hover:bg-slate-800 hover:text-white text-slate-300'
                            }`}
                          >
                            <div className="flex items-center space-x-3 overflow-hidden">
                              <Icon className={`w-4 h-4 shrink-0 ${activeTab === key ? '' : color}`} />
                              <span className="truncate">{label}</span>
                            </div>
                            {isRestricted && (
                              <span className="text-[9px] bg-slate-800 text-amber-400 font-bold px-1.5 py-0.5 rounded border border-amber-400/30 shrink-0">
                                🔒 Quản lý
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Collapsed sidebar mini items */}
                  {isSidebarCollapsed && (
                    <div className="space-y-1.5">
                      {group.items.map(({ key, label, icon: Icon, color, managerOnly }) => {
                        const isRestricted = managerOnly && !isManager;
                        return (
                          <button
                            key={key}
                            id={`nav-${key}`}
                            onClick={() => setActiveTab(key)}
                            className={`w-full flex items-center justify-center p-3 rounded-xl transition-all relative group cursor-pointer ${
                              activeTab === key
                                ? 'bg-blue-600 text-white font-medium shadow-lg shadow-blue-600/20'
                                : 'hover:bg-slate-800 hover:text-white text-slate-400'
                            }`}
                            title={`${label}${isRestricted ? ' (Yêu cầu quyền Quản lý)' : ''}`}
                          >
                            <Icon className={`w-5 h-5 ${activeTab === key ? '' : color}`} />
                            {isRestricted && (
                              <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-amber-400 ring-2 ring-slate-900" />
                            )}
                            <div className="absolute left-full ml-3 px-3 py-1.5 bg-slate-950 text-white text-xs rounded-lg whitespace-nowrap shadow-xl opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-50 border border-slate-700 font-medium flex items-center space-x-1.5">
                              <span>{label}</span>
                              {isRestricted && <span className="text-amber-400 text-[10px]">(🔒 Quản lý)</span>}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </nav>
        </div>

        {/* User Footer */}
        <div className="p-3 border-t border-slate-800 bg-slate-950/40">
          {!isSidebarCollapsed ? (
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3 overflow-hidden">
                <div className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm shrink-0 border ${
                  isManager
                    ? 'bg-blue-600/20 text-blue-400 border-blue-500/30'
                    : 'bg-emerald-600/20 text-emerald-400 border-emerald-500/30'
                }`}>
                  {(currentUser?.fullName ? currentUser.fullName.split(' ').map(w => w[0]).join('').slice(-2) : (currentUser?.username?.slice(0, 2) || 'QL')).toUpperCase()}
                </div>
                <div className="truncate">
                  <p className="text-sm font-semibold text-white truncate">{currentUser?.fullName || currentUser?.username || 'Người dùng'}</p>
                  <p className={`text-xs font-medium truncate ${isManager ? 'text-blue-400' : 'text-emerald-400'}`}>
                    ● {isManager ? 'Quản lý kho' : 'Nhân viên kho'}
                  </p>
                </div>
              </div>
              <button
                onClick={logout}
                title="Đăng xuất khỏi hệ thống"
                className="text-slate-400 hover:text-rose-400 p-2 rounded-lg transition-colors shrink-0 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center space-y-2">
              <div
                className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs cursor-pointer border ${
                  isManager
                    ? 'bg-blue-600/20 text-blue-400 border-blue-500/30'
                    : 'bg-emerald-600/20 text-emerald-400 border-emerald-500/30'
                }`}
                title={`${currentUser?.fullName || currentUser?.username} (${isManager ? 'Quản lý kho' : 'Nhân viên kho'})`}
              >
                {(currentUser?.fullName ? currentUser.fullName.split(' ').map(w => w[0]).join('').slice(-2) : (currentUser?.username?.slice(0, 2) || 'QL')).toUpperCase()}
              </div>
              <button
                onClick={logout}
                title="Đăng xuất khỏi hệ thống"
                className="text-slate-400 hover:text-rose-400 p-2 rounded-lg transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden">
        {/* Top Header */}
        <header className="bg-white border-b border-slate-200 h-16 flex items-center justify-between px-8 z-10 shadow-sm shrink-0">
          <div className="flex items-center space-x-3 w-96">
            <button
              id="btn-toggle-sidebar"
              onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
              className="p-2 rounded-xl text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors shrink-0 cursor-pointer"
              title={isSidebarCollapsed ? "Mở rộng thanh menu" : "Thu gọn thanh menu"}
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="relative w-full">
              <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
              <input
                type="text"
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                placeholder="Tìm kiếm nhanh mã phiếu, sản phẩm, SKU..."
                className="w-full pl-10 pr-4 py-2 bg-slate-100 border-transparent rounded-xl text-sm focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none transition-all"
              />
            </div>
          </div>
          <div className="flex items-center space-x-3">
            {/* Nút chuyển nhanh vai trò demo */}
            <button
              onClick={handleQuickToggleRole}
              className="text-xs bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-slate-700 font-semibold px-3 py-1.5 rounded-xl border border-slate-200 hover:border-blue-300 flex items-center space-x-1.5 transition-all shadow-sm cursor-pointer"
              title="Chuyển nhanh qua lại giữa Quản lý kho và Nhân viên kho để kiểm tra phân quyền tức thì"
            >
              <ArrowLeftRight className="w-3.5 h-3.5 text-blue-600" />
              <span>Đổi quyền test: <b>{isManager ? 'Sang NV kho' : 'Sang Quản lý'}</b></span>
            </button>

            <button
              onClick={() => showAlert('Bạn có 2 phiếu nhập/xuất đang chờ phê duyệt!')}
              className="relative p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors cursor-pointer"
            >
              <Bell className="w-5 h-5" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-rose-500 rounded-full ring-2 ring-white"></span>
            </button>
            <div className="h-6 w-px bg-slate-200"></div>
            <span className={`text-xs font-semibold px-3 py-1.5 rounded-xl border flex items-center space-x-1.5 shadow-sm ${
              isManager
                ? 'bg-blue-50 text-blue-700 border-blue-200'
                : 'bg-emerald-50 text-emerald-700 border-emerald-200'
            }`}>
              <ShieldCheck className={`w-4 h-4 ${isManager ? 'text-blue-600' : 'text-emerald-600'}`} />
              <span>Quyền: <b>{isManager ? 'Quản lý kho' : 'Nhân viên kho'}</b></span>
            </span>
          </div>
        </header>

        {/* Viewport Content */}
        <div className="flex-1 overflow-y-auto p-8 bg-slate-50 relative">
          {/* Toast Notification */}
          {toastMsg && (
            <div className="fixed top-20 right-8 bg-slate-900 text-white px-5 py-3 rounded-xl shadow-2xl z-50 flex items-center space-x-3 border border-slate-800 animate-bounce">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
              <span className="text-sm font-medium">{toastMsg}</span>
            </div>
          )}

          {/* TAB: DASHBOARD */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <div>
                  <h2 className="text-2xl font-bold text-slate-800">Tổng quan hệ thống kho</h2>
                  <p className="text-sm text-slate-500 mt-0.5">Số liệu cập nhật theo thời gian thực tại kho trung tâm.</p>
                </div>
                <button
                  onClick={() => setActiveTab('import')}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 rounded-xl text-sm font-semibold shadow-lg shadow-emerald-600/20 transition-all flex items-center space-x-2 cursor-pointer"
                >
                  <ArrowDownRight className="w-4 h-4" />
                  <span>Tạo phiếu nhập kho</span>
                </button>
              </div>

              {/* Stat Cards */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Tổng tồn kho</p>
                    <h3 className="text-2xl font-bold text-slate-800 mt-1">
                      {products.reduce((acc, p) => acc + (p.stock || 0), 0)} chiếc
                    </h3>
                    <p className="text-xs text-emerald-600 font-semibold mt-1.5 flex items-center">
                      <TrendingUp className="w-3.5 h-3.5 mr-1" /> Cập nhật theo thời gian thực
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center">
                    <Boxes className="w-6 h-6" />
                  </div>
                </div>

                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Chờ duyệt phiếu</p>
                    <h3 className="text-2xl font-bold text-slate-800 mt-1">
                      {approvals.filter(a => a.status === 'Chờ duyệt').length} phiếu
                    </h3>
                    <p className="text-xs text-amber-600 font-semibold mt-1.5 flex items-center">
                      <Clock className="w-3.5 h-3.5 mr-1" /> Cần Quản lý duyệt
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-amber-50 text-amber-600 rounded-2xl flex items-center justify-center">
                    <ClipboardCheck className="w-6 h-6" />
                  </div>
                </div>

                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Cảnh báo tồn thấp</p>
                    <h3 className="text-2xl font-bold text-slate-800 mt-1">
                      {products.filter(p => (p.stock || 0) <= 0).length} SP
                    </h3>
                    <p className="text-xs text-rose-600 font-semibold mt-1.5 flex items-center">
                      <AlertTriangle className="w-3.5 h-3.5 mr-1" /> Chưa có hàng tồn
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-rose-50 text-rose-600 rounded-2xl flex items-center justify-center">
                    <Bell className="w-6 h-6" />
                  </div>
                </div>

                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Nhân sự kho</p>
                    <h3 className="text-2xl font-bold text-slate-800 mt-1">{staffList.length} người</h3>
                    <p className="text-xs text-blue-600 font-semibold mt-1.5 flex items-center">
                      <UserCheck className="w-3.5 h-3.5 mr-1" /> Hoạt động tốt
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center">
                    <Users className="w-6 h-6" />
                  </div>
                </div>
              </div>

              {/* Recent Activity Table - Dữ liệu thực từ approvals */}
              <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="p-6 border-b border-slate-200 flex justify-between items-center">
                  <h3 className="font-bold text-slate-800">Hoạt động xuất nhập kho gần đây</h3>
                  <button
                    onClick={() => setActiveTab('import')}
                    className="text-xs font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
                  >
                    Xem tất cả
                  </button>
                </div>
                <table className="w-full text-left text-sm border-collapse">
                  <thead className="bg-slate-50 text-slate-500 uppercase text-xs font-semibold">
                    <tr>
                      <th className="p-4">Mã phiếu</th>
                      <th className="p-4">Loại</th>
                      <th className="p-4">Người tạo &amp; Tóm tắt</th>
                      <th className="p-4">Số lượng &amp; IMEI</th>
                      <th className="p-4">Trạng thái</th>
                      <th className="p-4 text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {approvals.slice(0, 5).map((item) => {
                      const totalImeis = (item.items || []).reduce(
                        (sum, it) => sum + (it.imeis?.length || it.qty || 1),
                        0
                      );
                      const isImport = item.type === 'Nhập kho';

                      return (
                        <tr key={item.id} className="hover:bg-slate-50/80">
                          <td className="p-4 font-mono font-bold text-blue-600">{item.id}</td>
                          <td className="p-4">
                            <span
                              className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${
                                isImport
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : 'bg-blue-50 text-blue-700 border border-blue-200'
                              }`}
                            >
                              {item.type}
                            </span>
                          </td>
                          <td className="p-4">
                            <p className="font-semibold text-slate-800 text-xs">{item.summary}</p>
                            <p className="text-[11px] text-slate-400 mt-0.5">{item.creator}</p>
                          </td>
                          <td className="p-4 font-mono text-xs font-bold text-slate-700">
                            {totalImeis} máy
                          </td>
                          <td className="p-4">
                            <span
                              className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                                item.status === 'Chờ duyệt'
                                  ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                  : item.status === 'Đã duyệt'
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : 'bg-rose-50 text-rose-700 border border-rose-200'
                              }`}
                            >
                              {item.status}
                            </span>
                          </td>
                          <td className="p-4 text-right">
                            <button
                              onClick={() => setActiveTab('approvals')}
                              className="text-blue-600 hover:underline font-semibold text-xs cursor-pointer"
                            >
                              Phê duyệt &rarr;
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                    {approvals.length === 0 && (
                      <tr>
                        <td colSpan={6} className="p-8 text-center text-slate-400 text-xs">
                          Hiện chưa có phiếu xuất nhập kho nào. Hãy vào <b>Phiếu Nhập kho</b> để tạo phiếu đầu tiên!
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB: PRODUCTS */}
          {activeTab === 'products' && (
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <div>
                  <h2 className="text-2xl font-bold text-slate-800">Quản lý Danh mục Sản phẩm Công nghệ</h2>
                </div>
                <button
                  onClick={handleOpenAddProduct}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl text-sm font-semibold shadow-lg shadow-blue-600/20 transition-all flex items-center space-x-2 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Thêm sản phẩm</span>
                </button>
              </div>

              <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 flex gap-4">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-400" />
                  <input
                    type="text"
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    placeholder="Tìm theo mã SKU, tên sản phẩm..."
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:border-blue-500 outline-none"
                  />
                </div>
                <select
                  value={productCategoryFilter}
                  onChange={(e) => setProductCategoryFilter(e.target.value)}
                  className="border border-slate-200 rounded-xl px-4 py-2.5 text-sm bg-slate-50 text-slate-700 font-medium outline-none focus:bg-white focus:border-blue-500"
                >
                  <option value="ALL">Tất cả nhóm hàng ({categories.length} nhóm)</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.name}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                <table className="w-full text-left text-sm border-collapse">
                  <thead className="bg-slate-50 text-slate-500 uppercase text-xs font-semibold">
                    <tr>
                      <th className="p-4">Mã</th>
                      <th className="p-4">Tên sản phẩm</th>
                      <th className="p-4">Nhóm hàng</th>
                      <th className="p-4">Trạng thái</th>
                      <th className="p-4 text-right">Giá</th>
                      <th className="p-4 text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-slate-700">
                    {filteredProducts.map((p) => (
                      <tr key={p.sku} className="hover:bg-slate-50/80 transition-colors">
                        <td className={`p-4 font-mono font-bold text-xs ${p.status === 'new' || p.rawStatus === 'MOI' ? 'text-indigo-600' : p.status === 'active' || p.rawStatus === 'DANG_BAN' ? 'text-blue-600' : 'text-slate-400'}`}>
                          {p.sku}
                        </td>
                        <td className={`p-4 font-semibold ${p.status === 'stopped' || p.rawStatus === 'NGUNG_BAN' ? 'text-slate-400 line-through' : 'text-slate-800'}`}>
                          {p.name}
                        </td>
                        <td className="p-4">
                          <span className="px-2.5 py-1 bg-slate-100 text-slate-700 rounded-lg text-xs font-medium border border-slate-200">
                            {p.category}
                          </span>
                        </td>
                        <td className="p-4">
                          {p.status === 'new' || p.rawStatus === 'MOI' ? (
                            <span className="inline-flex items-center gap-1.5 bg-blue-50 text-blue-700 border border-blue-200 px-3 py-1 rounded-full text-xs font-semibold">
                              <span className="w-1.5 h-1.5 rounded-full bg-blue-600 animate-pulse"></span>
                              Mới
                            </span>
                          ) : p.status === 'active' || p.rawStatus === 'DANG_BAN' ? (
                            <span className="inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-700 border border-emerald-200 px-3 py-1 rounded-full text-xs font-semibold">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                              Đang bán
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 bg-rose-50 text-rose-700 border border-rose-200 px-3 py-1 rounded-full text-xs font-semibold">
                              <span className="w-1.5 h-1.5 rounded-full bg-rose-500"></span>
                              Ngừng bán
                            </span>
                          )}
                        </td>
                        <td className="p-4 text-right font-semibold">
                          {p.price ? (
                            <span className="text-slate-900 font-bold">
                              {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(p.price)}
                            </span>
                          ) : (
                            <span className="text-slate-400 text-xs italic">Chưa có giá</span>
                          )}
                        </td>
                        <td className="p-4 text-right space-x-2">
                          <button
                            onClick={() => handleOpenEditProduct(p)}
                            title="Chỉnh sửa sản phẩm"
                            className="p-2 bg-slate-100 hover:bg-blue-50 text-blue-600 rounded-lg transition-colors inline-flex items-center cursor-pointer"
                          >
                            <Pen className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => toggleProductStatus(p.sku)}
                            className={`px-3 py-1.5 rounded-lg font-medium text-xs cursor-pointer transition-colors ${
                              p.status === 'new' || p.rawStatus === 'MOI'
                                ? 'bg-blue-50 hover:bg-blue-100 text-blue-700 font-semibold'
                                : p.status === 'active' || p.rawStatus === 'DANG_BAN'
                                ? 'bg-amber-50 hover:bg-amber-100 text-amber-700'
                                : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700'
                            }`}
                          >
                            {p.status === 'new' || p.rawStatus === 'MOI'
                              ? 'Mở bán'
                              : p.status === 'active' || p.rawStatus === 'DANG_BAN'
                              ? 'Ngừng bán'
                              : 'Mở bán lại'}
                          </button>
                        </td>
                      </tr>
                    ))}
                    {filteredProducts.length === 0 && (
                      <tr>
                        <td colSpan={6} className="p-8 text-center text-slate-400 text-xs">
                          Không tìm thấy sản phẩm nào phù hợp với bộ lọc tìm kiếm.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* MODAL: Thêm / Chỉnh sửa Sản phẩm */}
              {isProductModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-150">
                  <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden flex flex-col max-h-[92vh]">
                    {/* Modal Header */}
                    <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-slate-50 to-blue-50/40">
                      <div>
                        <h3 className="text-lg font-bold text-slate-800">
                          {editingProductSku ? 'Chỉnh sửa sản phẩm' : 'Thêm sản phẩm mới'}
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {editingProductSku
                            ? `Cập nhật thông tin mã hàng ${editingProductSku}`
                            : 'Nhập mã, tên sản phẩm, chọn nhóm hàng và giá'}
                        </p>
                      </div>
                      <button
                        onClick={handleCloseProductModal}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>

                    {/* Modal Form */}
                    <form onSubmit={handleSaveProductForm} className="p-6 space-y-4 overflow-y-auto">
                      {productFormError && (
                        <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs font-semibold flex items-center space-x-2">
                          <AlertTriangle className="w-4 h-4 shrink-0" />
                          <span>{productFormError}</span>
                        </div>
                      )}

                      {/* Mã SKU */}
                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                          Mã sản phẩm <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={productForm.sku}
                          disabled={!!editingProductSku}
                          onChange={(e) => setProductForm({ ...productForm, sku: e.target.value.toUpperCase().replace(/\s+/g, '-') })}
                          placeholder="Ví dụ: SP-IP16-128-BLK"
                          className={`w-full px-3.5 py-2.5 rounded-xl border font-mono text-sm uppercase transition-all ${
                            editingProductSku
                              ? 'bg-slate-100 border-slate-200 text-slate-500 cursor-not-allowed'
                              : 'bg-slate-50 border-slate-200 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none text-slate-800'
                          }`}
                        />
                        <p className="text-[11px] text-slate-400 mt-1">
                          {editingProductSku
                            ? 'Mã sản phẩm là mã định danh không thể thay đổi khi đang sửa.'
                            : 'Mã định danh sản phẩm (viết hoa, không khoảng trắng).'}
                        </p>
                      </div>

                      {/* Tên sản phẩm */}
                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                          Tên sản phẩm <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={productForm.name}
                          onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                          placeholder="Ví dụ: iPhone 16 Pro Max 256GB Titan Tự Nhiên"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none text-sm text-slate-800 transition-all font-medium"
                        />
                      </div>

                      {/* Nhóm hàng & Giá (và Trạng thái khi chỉnh sửa) */}
                      {!editingProductSku ? (
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                              Nhóm hàng <span className="text-rose-500">*</span>
                            </label>
                            <select
                              value={productForm.category}
                              onChange={(e) => setProductForm({ ...productForm, category: e.target.value })}
                              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-blue-500 outline-none text-sm text-slate-700 font-medium cursor-pointer"
                            >
                              {categories.length > 0 ? (
                                categories.map((cat) => (
                                  <option key={cat.id} value={cat.name}>
                                    {cat.name}
                                  </option>
                                ))
                              ) : (
                                <option value="Điện thoại">Điện thoại</option>
                              )}
                            </select>
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                              Giá (₫)
                            </label>
                            <input
                              type="number"
                              value={productForm.price}
                              onChange={(e) => setProductForm({ ...productForm, price: e.target.value })}
                              placeholder="0 ₫"
                              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none text-sm text-slate-800 transition-all font-medium"
                            />
                          </div>
                        </div>
                      ) : (
                        <div className="grid grid-cols-3 gap-3">
                          <div>
                            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                              Nhóm hàng <span className="text-rose-500">*</span>
                            </label>
                            <select
                              value={productForm.category}
                              onChange={(e) => setProductForm({ ...productForm, category: e.target.value })}
                              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-blue-500 outline-none text-sm text-slate-700 font-medium cursor-pointer"
                            >
                              {categories.length > 0 ? (
                                categories.map((cat) => (
                                  <option key={cat.id} value={cat.name}>
                                    {cat.name}
                                  </option>
                                ))
                              ) : (
                                <option value="Điện thoại">Điện thoại</option>
                              )}
                            </select>
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                              Giá (₫)
                            </label>
                            <input
                              type="number"
                              value={productForm.price}
                              onChange={(e) => setProductForm({ ...productForm, price: e.target.value })}
                              placeholder="0 ₫"
                              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none text-sm text-slate-800 transition-all font-medium"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                              Trạng thái <span className="text-rose-500">*</span>
                            </label>
                            <select
                              value={productForm.status}
                              onChange={(e) => setProductForm({ ...productForm, status: e.target.value })}
                              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-blue-500 outline-none text-sm text-slate-700 font-medium cursor-pointer"
                            >
                              <option value="MOI">✨ Mới</option>
                              <option value="DANG_BAN">🟢 Đang bán</option>
                              <option value="NGUNG_BAN">🔴 Ngừng bán</option>
                            </select>
                          </div>
                        </div>
                      )}

                      {/* Trạng thái mặc định khi thêm mới */}
                      {!editingProductSku && (
                        <div className="p-3 bg-blue-50/70 border border-blue-200/60 rounded-xl flex items-center justify-between text-xs text-blue-900">
                          <span className="font-medium text-slate-600">Trạng thái khởi tạo:</span>
                          <span className="inline-flex items-center gap-1.5 bg-blue-100 text-blue-800 font-bold px-3 py-1 rounded-full text-xs">
                            <span className="w-1.5 h-1.5 rounded-full bg-blue-600"></span>
                            Mới
                          </span>
                        </div>
                      )}

                      {/* Quản lý IMEI khi chỉnh sửa */}
                      {editingProductSku && (
                        <div className="pt-1">
                          <label className="flex items-center space-x-3 p-3 bg-slate-50 border border-slate-200 rounded-xl cursor-pointer hover:bg-slate-100/70 transition-colors">
                            <input
                              type="checkbox"
                              checked={productForm.imeiRequired}
                              onChange={(e) => setProductForm({ ...productForm, imeiRequired: e.target.checked })}
                              className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500 cursor-pointer"
                            />
                            <div className="text-xs">
                              <span className="font-semibold text-slate-800 block">Quản lý theo mã IMEI / Serial</span>
                              <span className="text-slate-500">Bắt buộc nạp và kiểm tra từng số IMEI khi nhập - xuất kho</span>
                            </div>
                          </label>
                        </div>
                      )}

                      {/* Thông tin quy trình */}
                      <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-[11px] text-slate-600 leading-relaxed">
                        💡 <span className="font-semibold">Quy trình:</span> Sản phẩm mới tạo sẽ ở trạng thái <strong>Mới</strong> với tồn kho ban đầu = 0. Bạn có thể bấm <strong>Mở bán</strong> trong bảng thao tác bất cứ lúc nào.
                      </div>

                      {/* Action buttons */}
                      <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={handleCloseProductModal}
                          className="px-4 py-2 text-sm font-semibold text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                        >
                          Hủy
                        </button>
                        <button
                          type="submit"
                          className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold shadow-md shadow-blue-600/20 transition-all flex items-center space-x-1.5 cursor-pointer"
                        >
                          <Check className="w-4 h-4" />
                          <span>{editingProductSku ? 'Lưu thay đổi' : 'Thêm sản phẩm mới'}</span>
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}
            </div>
          )}

          {(activeTab === 'import' || activeTab === 'inventory') && (
            <ImportPage
              products={products}
              suppliers={suppliers}
              approvals={approvals}
              onSaveReceipt={handleSaveReceipt}
              onSubmitTicketImeis={handleSubmitTicketImeis}
              showAlert={showAlert}
              isMonthLocked={isMonthLocked}
              goTo={setActiveTab}
              currentUser={currentUser}
              isManager={isManager}
            />
          )}

          {activeTab === 'export' && (
            <ExportPage
              products={products}
              devices={devices}
              approvals={approvals}
              onSaveReceipt={handleSaveReceipt}
              showAlert={showAlert}
              isMonthLocked={isMonthLocked}
              goTo={setActiveTab}
              currentUser={currentUser}
            />
          )}

          {activeTab === 'imei' && (
            <ImeiPage
              imeiInput={imeiInput}
              setImeiInput={setImeiInput}
              selectedSku={selectedSku}
              setSelectedSku={setSelectedSku}
              products={products}
              setProducts={setProducts}
              suppliers={suppliers}
              devices={devices}
              onAddImei={handleAddImei}
              onRemoveImei={handleRemoveImei}
              showAlert={showAlert}
            />
          )}

          {activeTab === 'approvals' && (
            <ApprovalsPage
              approvals={approvals}
              onApproval={handleApproval}
              isManager={isManager}
              isMonthLocked={isMonthLocked}
            />
          )}

          {activeTab === 'suppliers' && (
            <SuppliersPage
              suppliers={suppliers}
              setSuppliers={setSuppliers}
              newSupplierName={newSupplierName}
              setNewSupplierName={setNewSupplierName}
              newSupplierPhone={newSupplierPhone}
              setNewSupplierPhone={setNewSupplierPhone}
              onAddSupplier={handleAddSupplier}
              onDeleteSupplier={handleDeleteSupplier}
              showAlert={showAlert}
            />
          )}

          {activeTab === 'reports' && (
            <ReportsPage showAlert={showAlert} products={products} approvals={approvals} />
          )}

          {activeTab === 'monthlock' && (
            <MonthLockPage
              isMonthLocked={isMonthLocked}
              setIsMonthLocked={setIsMonthLocked}
              onToggleLock={handleToggleMonthLock}
              showAlert={showAlert}
              isManager={isManager}
              currentUser={currentUser}
              onSwitchRole={handleQuickToggleRole}
              onGoHome={() => setActiveTab('dashboard')}
            />
          )}

          {activeTab === 'staff' && (
            <StaffPage
              staffList={staffList}
              setStaffList={setStaffList}
              onToggleStaff={toggleStaffStatus}
              onCreateStaff={handleCreateStaff}
              showAlert={showAlert}
              isManager={isManager}
              currentUser={currentUser}
              onSwitchRole={handleQuickToggleRole}
              onGoHome={() => setActiveTab('dashboard')}
            />
          )}

          {activeTab === 'auditlog' && (
            isManager ? (
              <AuditLogPage auditLogs={auditLogs} showAlert={showAlert} />
            ) : (
              <div className="bg-white rounded-2xl p-10 max-w-xl mx-auto mt-8 shadow-sm border border-slate-200 text-center space-y-4">
                <div className="w-16 h-16 bg-amber-50 text-amber-600 rounded-2xl flex items-center justify-center mx-auto border border-amber-200">
                  <History className="w-8 h-8" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-slate-800">Giới hạn quyền xem nhật ký</h3>
                  <p className="text-xs text-amber-600 font-semibold mt-1">Yêu cầu quyền: Quản lý kho</p>
                </div>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Nhật ký thao tác hệ thống (Audit Log) chỉ dành cho <b>Quản lý kho</b> kiểm tra và giám sát lịch sử xuất/nhập/sửa dữ liệu của nhân viên.
                </p>
                <div className="pt-3 flex flex-col sm:flex-row justify-center gap-3">
                  <button
                    onClick={() => setActiveTab('dashboard')}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50 transition cursor-pointer"
                  >
                    Về trang Tổng quan (Dashboard)
                  </button>
                  <button
                    onClick={handleQuickToggleRole}
                    className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-md shadow-blue-500/20 transition flex items-center justify-center space-x-1.5 cursor-pointer"
                  >
                    <ArrowLeftRight className="w-3.5 h-3.5" />
                    <span>Chuyển sang Quản lý kho</span>
                  </button>
                </div>
              </div>
            )
          )}
        </div>
      </main>
    </div>
  );
}
