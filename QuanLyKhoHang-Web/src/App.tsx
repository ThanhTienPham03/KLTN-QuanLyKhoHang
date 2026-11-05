import React, { useState, useMemo, useCallback, lazy, Suspense } from 'react';
import { Routes, Route, Navigate, useNavigate, useLocation, Link } from 'react-router-dom';
import { useApp } from './context/AppContext';
import {
  Boxes,
  LayoutDashboard,
  Cpu,
  ClipboardCheck,
  FileSpreadsheet,
  Users,
  LogOut,
  Search,
  Bell,
  ShieldCheck,
  Lock,
  History,
  ArrowDownRight,
  ArrowUpRight,
  Building2,
  ArrowLeftRight,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  Menu,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Info,
  Sparkles,
  LucideIcon,
} from 'lucide-react';

// Pages / Views — lazy loaded để tối ưu bundle size
const ImportPage = lazy(() => import('./views/ImportPage'));
const ExportPage = lazy(() => import('./views/ExportPage'));
const InventoryPage = lazy(() => import('./views/InventoryPage'));
const ApprovalsPage = lazy(() => import('./views/ApprovalsPage'));
const SuppliersPage = lazy(() => import('./views/SuppliersPage'));
const ReportsPage = lazy(() => import('./views/ReportsPage'));
const MonthLockPage = lazy(() => import('./views/MonthLockPage'));
const StaffPage = lazy(() => import('./views/StaffPage'));
const AuditLogPage = lazy(() => import('./views/AuditLogPage'));

// Components — giữ eager load vì cần ngay lập tức
import LoginPage from './components/LoginPage';
import DashboardTab from './components/DashboardTab';
import ProductsTab from './components/ProductsTab';
import SerialTraceModal from './components/SerialTraceModal';

// Custom Hooks
import { useReceiptHandlers } from './hooks/useReceiptHandlers';
import { useStaffHandlers } from './hooks/useStaffHandlers';

interface NavItem {
  key: string;
  label: string;
  icon: LucideIcon;
  color?: string;
  managerOnly?: boolean;
}

interface NavGroup {
  title: string;
  managerOnly?: boolean;
  items: NavItem[];
}

/** Cấu hình menu điều hướng sidebar */
const NAV_GROUPS: NavGroup[] = [
  {
    title: 'Tổng quan',
    items: [
      { key: 'dashboard', label: 'Tổng quan (Dashboard)', icon: LayoutDashboard },
      { key: 'products', label: 'Danh mục Sản phẩm', icon: Cpu, color: 'text-blue-400' },
    ],
  },
  {
    title: 'Nghiệp vụ kho',
    items: [
      { key: 'import', label: 'Phiếu Nhập kho', icon: ArrowDownRight, color: 'text-emerald-400' },
      { key: 'export', label: 'Phiếu Xuất kho', icon: ArrowUpRight, color: 'text-blue-400' },
      { key: 'inventory', label: 'Báo cáo tồn kho', icon: Boxes, color: 'text-indigo-400' },
      { key: 'approvals', label: 'Duyệt phiếu', icon: ClipboardCheck, color: 'text-amber-400', managerOnly: true },
      { key: 'suppliers', label: 'Nhà cung cấp', icon: Building2, color: 'text-sky-400' },
    ],
  },
  {
    title: 'Báo cáo & Kế toán',
    managerOnly: true,
    items: [
      { key: 'reports', label: 'Báo cáo', icon: FileSpreadsheet, color: 'text-purple-400', managerOnly: true },
      { key: 'monthlock', label: 'Chốt sổ', icon: Lock, color: 'text-orange-400', managerOnly: true },
    ],
  },
  {
    title: 'Quản trị',
    managerOnly: true,
    items: [
      { key: 'staff', label: 'Nhân viên', icon: Users, color: 'text-rose-400', managerOnly: true },
      { key: 'auditlog', label: 'Nhật ký thao tác', icon: History, color: 'text-indigo-400', managerOnly: true },
    ],
  },
];

/** Metadata tiêu đề & breadcrumb các phân hệ */
const PAGE_META: Record<string, { title: string; category: string; description: string }> = {
  dashboard: { title: 'Tổng quan Hệ thống Kho', category: 'Trang chủ', description: 'Theo dõi lưu lượng, công suất và chứng từ kho theo thời gian thực' },
  products: { title: 'Danh mục Sản phẩm & SKU', category: 'Hàng hóa', description: 'Quản lý thiết bị điện tử, thông tin kỹ thuật và định mức tồn' },
  import: { title: 'Quản lý Phiếu Nhập Kho', category: 'Nghiệp vụ kho', description: 'Tạo và xử lý chứng từ nhập kho, nạp mã IMEI/Serial thiết bị' },
  export: { title: 'Quản lý Phiếu Xuất Kho', category: 'Nghiệp vụ kho', description: 'Lập phiếu xuất kho phân phối, quét IMEI xuất bán hoặc điều chuyển' },
  inventory: { title: 'Báo cáo Tồn Kho & IMEI', category: 'Kiểm soát kho', description: 'Truy cứu danh sách máy tồn, tra cứu nguồn gốc và tình trạng thiết bị' },
  approvals: { title: 'Phê duyệt Phiếu & Điều phối', category: 'Quy trình kiểm duyệt', description: 'Ban Giám đốc & Quản lý duyệt lệnh xuất nhập và số lượng thực tế' },
  suppliers: { title: 'Đối tác & Nhà Cung Cấp', category: 'Đối tác', description: 'Hồ sơ danh bạ nhà cung cấp thiết bị và thông tin liên hệ' },
  reports: { title: 'Báo cáo & Phân tích Dữ liệu', category: 'Kế toán & Thống kê', description: 'Thống kê luân chuyển hàng hóa, biểu đồ nhập xuất và đối soát tồn' },
  monthlock: { title: 'Khóa Sổ Kỳ Kế Toán', category: 'Kế toán & Kiểm soát', description: 'Chốt số liệu tồn kỳ, ngăn chặn chỉnh sửa dữ liệu kho quá hạn' },
  staff: { title: 'Quản lý Nhân sự & Phân quyền', category: 'Hệ thống', description: 'Danh sách thủ kho, phân quyền Quản lý và kích hoạt tài khoản' },
  auditlog: { title: 'Nhật ký Hoạt động (Audit Log)', category: 'Bảo mật & Giám sát', description: 'Lịch sử thao tác tạo, sửa, xóa, duyệt chứng từ của toàn bộ nhân viên' },
};

export default function App() {
  const {
    currentUser,
    isManager,
    logout,
    toast,
    showToast,
    products,
    suppliers,
    devices,
    staffList,
    auditLogs,
    approvals,
    isMonthLocked, setIsMonthLocked,
    lockMonth,
    unlockMonth,
    refreshData,
  } = useApp();

  // ─── Navigation State (React Router DOM) ──────────────────────────

  const navigate = useNavigate();
  const location = useLocation();

  const activeTab = useMemo(() => {
    const segment = location.pathname.replace(/^\//, '').split('/')[0];
    return segment || 'dashboard';
  }, [location.pathname]);

  const setActiveTab = useCallback((tab: string) => {
    const cleanTab = tab.replace(/^\//, '');
    navigate(`/${cleanTab}`);
  }, [navigate]);

  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [isTraceModalOpen, setIsTraceModalOpen] = useState(false);

  const toggleGroup = (title: string) =>
    setCollapsedGroups(prev => ({ ...prev, [title]: !prev[title] }));

  // ─── Computed Metrics for Navigation Badges ───────────────────────
  const pendingApprovalsCount = useMemo(() => {
    return approvals.filter(
      a => a.status === 'Chờ duyệt' || a.status === 'Chờ duyệt số lượng' || a.rawStatus === 'CHO_DUYET'
    ).length;
  }, [approvals]);

  const outOfStockCount = useMemo(() => {
    return products.filter(p => (p.stock || p.currentStock || 0) <= 0).length;
  }, [products]);

  const currentPageInfo = PAGE_META[activeTab] || {
    title: 'Hệ Thống Quản Lý Kho',
    category: 'Vận hành',
    description: '',
  };

  // ─── Custom Hooks ─────────────────────────────────────────────────

  const {
    handleSaveReceipt,
    handleSubmitTicketImeis,
    handleApproval,
    handleAddSupplier,
    handleUpdateSupplier,
    handleDeleteSupplier,
  } = useReceiptHandlers({ setActiveTab, showAlert: showToast });

  const {
    toggleStaffStatus,
    handleCreateStaff,
    handleQuickToggleRole,
  } = useStaffHandlers({ showAlert: showToast });

  // ─── Month Lock Handler ───────────────────────────────────────────

  const handleToggleMonthLock = async () => {
    const year = new Date().getFullYear();
    const month = new Date().getMonth() + 1;
    try {
      if (isMonthLocked) {
        await unlockMonth(year, month);
      } else {
        await lockMonth(year, month);
      }
      if (refreshData) refreshData();
    } catch (err: any) {
      showToast(`Lỗi khi thao tác khóa sổ: ${err?.message || err}`, 'error');
    }
  };

  // ─── Early Return: Login ──────────────────────────────────────────

  if (!currentUser) return <LoginPage />;

  // ─── Helpers ──────────────────────────────────────────────────────

  const getUserInitials = (user: any) =>
    (user?.fullName
      ? user.fullName.split(' ').map((w: string) => w[0]).join('').slice(-2)
      : user?.username?.slice(0, 2) || 'QL'
    ).toUpperCase();

  // ─── Render ───────────────────────────────────────────────────────

  return (
    <div className="bg-slate-50 font-sans text-slate-800 antialiased flex h-screen overflow-hidden">

      {/* ── Sidebar ──────────────────────────────────────────────── */}
      <aside className={`${isSidebarCollapsed ? 'w-20' : 'w-72'} bg-slate-950 text-slate-300 flex flex-col justify-between shrink-0 shadow-2xl z-20 transition-all duration-300 ease-in-out border-r border-slate-800/80`}>
        <div className="flex-1 overflow-y-auto">

          {/* Brand Header */}
          <div className={`p-4 flex items-center ${isSidebarCollapsed ? 'justify-center' : 'justify-between'} border-b border-slate-800/80 transition-all`}>
            {!isSidebarCollapsed ? (
              <>
                <Link to="/dashboard" className="flex items-center space-x-3 text-white font-bold text-lg overflow-hidden group">
                  <div className="w-10 h-10 bg-gradient-to-tr from-blue-600 via-indigo-600 to-blue-500 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/25 ring-1 ring-blue-400/30 shrink-0 group-hover:scale-105 transition-transform">
                    <Boxes className="w-5 h-5 text-white" />
                  </div>
                  <div className="truncate">
                    <div className="flex items-center space-x-1.5">
                      <span className="leading-tight font-extrabold tracking-tight text-white">TechWMS</span>
                      <span className="text-[10px] font-black uppercase px-1.5 py-0.5 rounded-md bg-blue-500/20 text-blue-400 border border-blue-400/30">PRO</span>
                    </div>
                    <span className="text-[11px] text-slate-400 font-normal">Quản lý kho thông minh</span>
                  </div>
                </Link>
                <button
                  id="btn-collapse-sidebar"
                  onClick={() => setIsSidebarCollapsed(true)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-900 transition-colors shrink-0 cursor-pointer"
                  title="Thu gọn menu"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
              </>
            ) : (
              <button
                id="btn-expand-sidebar"
                onClick={() => setIsSidebarCollapsed(false)}
                className="w-10 h-10 bg-gradient-to-tr from-blue-600 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/25 text-white hover:opacity-90 transition-all group relative cursor-pointer"
                title="Mở rộng menu"
              >
                <Boxes className="w-5 h-5" />
                <span className="absolute -bottom-1 -right-1 bg-slate-900 text-slate-300 rounded-full p-0.5 border border-slate-700">
                  <ChevronRight className="w-3 h-3" />
                </span>
              </button>
            )}
          </div>

          {/* Navigation Menu */}
          <nav className="p-3 space-y-3 text-sm">
            {NAV_GROUPS.map((group) => {
              // Phía nhân viên kho: ẩn hoàn toàn các nhóm/mục managerOnly (Duyệt phiếu, Báo cáo & Kế toán, Quản trị)
              if (group.managerOnly && !isManager) return null;

              const visibleItems = group.items.filter(item => isManager || !item.managerOnly);
              if (visibleItems.length === 0) return null;

              const isGroupCollapsed = collapsedGroups[group.title];
              return (
                <div key={group.title} className="space-y-1">
                  {!isSidebarCollapsed ? (
                    <button
                      onClick={() => toggleGroup(group.title)}
                      className="w-full flex items-center justify-between px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400 hover:text-slate-200 transition-colors rounded-lg hover:bg-slate-900/60"
                    >
                      <span>{group.title}</span>
                      {isGroupCollapsed
                        ? <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                        : <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                      }
                    </button>
                  ) : (
                    <div className="w-8 h-px bg-slate-800/80 mx-auto my-2" />
                  )}

                  {/* Expanded group items */}
                  {!isSidebarCollapsed && !isGroupCollapsed && (
                    <div className="space-y-1">
                      {visibleItems.map(({ key, label, icon: Icon, color }) => {
                        const isApprovals = key === 'approvals';
                        const isInventory = key === 'inventory';
                        const isProducts = key === 'products';

                        return (
                          <Link
                            key={key}
                            id={`nav-${key}`}
                            to={`/${key}`}
                            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl transition-all cursor-pointer ${
                              activeTab === key
                                ? 'bg-blue-600 text-white font-medium shadow-md shadow-blue-600/30'
                                : 'hover:bg-slate-900 hover:text-white text-slate-300'
                            }`}
                          >
                            <div className="flex items-center space-x-3 overflow-hidden">
                              <Icon className={`w-4 h-4 shrink-0 ${activeTab === key ? 'text-white' : color}`} />
                              <span className="truncate">{label}</span>
                            </div>

                            <div className="flex items-center space-x-1.5 shrink-0">
                              {/* Pending badge on Approvals */}
                              {isApprovals && pendingApprovalsCount > 0 && (
                                <span className="text-[10px] bg-amber-500/20 text-amber-300 font-bold px-2 py-0.5 rounded-full border border-amber-500/30 animate-pulse">
                                  {pendingApprovalsCount}
                                </span>
                              )}

                              {/* Alert badge on Inventory / Products */}
                              {(isInventory || isProducts) && outOfStockCount > 0 && (
                                <span className="text-[10px] bg-rose-500/20 text-rose-300 font-bold px-1.5 py-0.5 rounded-full border border-rose-500/30" title={`${outOfStockCount} sản phẩm hết hàng`}>
                                  {outOfStockCount}
                                </span>
                              )}
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  )}

                  {/* Collapsed mini items */}
                  {isSidebarCollapsed && (
                    <div className="space-y-1.5">
                      {visibleItems.map(({ key, label, icon: Icon, color }) => {
                        const isApprovals = key === 'approvals';
                        return (
                          <Link
                            key={key}
                            id={`nav-${key}`}
                            to={`/${key}`}
                            className={`w-full flex items-center justify-center p-3 rounded-xl transition-all relative group cursor-pointer ${
                              activeTab === key
                                ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                                : 'hover:bg-slate-900 hover:text-white text-slate-400'
                            }`}
                            title={label}
                          >
                            <Icon className={`w-5 h-5 ${activeTab === key ? 'text-white' : color}`} />

                            {/* Dot badges for collapsed */}
                            {isApprovals && pendingApprovalsCount > 0 && (
                              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-amber-400 ring-2 ring-slate-950 animate-pulse" />
                            )}

                            {/* Floating Tooltip */}
                            <div className="absolute left-full ml-3 px-3 py-1.5 bg-slate-900 text-white text-xs rounded-xl whitespace-nowrap shadow-xl opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-50 border border-slate-700 font-medium">
                              {label}
                            </div>
                          </Link>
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
        <div className="p-3 border-t border-slate-800/80 bg-slate-900/60">
          {!isSidebarCollapsed ? (
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3 overflow-hidden">
                <div className="relative shrink-0">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs border ${
                    isManager
                      ? 'bg-blue-600/20 text-blue-400 border-blue-500/30'
                      : 'bg-emerald-600/20 text-emerald-400 border-emerald-500/30'
                  }`}>
                    {getUserInitials(currentUser)}
                  </div>
                  <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-slate-950" />
                </div>
                <div className="truncate">
                  <p className="text-xs font-bold text-white truncate">
                    {currentUser?.fullName || currentUser?.username || 'Người dùng'}
                  </p>
                  <p className={`text-[11px] font-medium truncate ${isManager ? 'text-blue-400' : 'text-emerald-400'}`}>
                    {isManager ? 'Quản lý kho' : 'Nhân viên kho'}
                  </p>
                </div>
              </div>
              <button
                onClick={logout}
                title="Đăng xuất"
                className="text-slate-400 hover:text-rose-400 p-2 rounded-xl hover:bg-slate-850 transition-colors shrink-0 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center space-y-2">
              <div className="relative">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs border ${
                    isManager
                      ? 'bg-blue-600/20 text-blue-400 border-blue-500/30'
                      : 'bg-emerald-600/20 text-emerald-400 border-emerald-500/30'
                  }`}
                  title={`${currentUser?.fullName || currentUser?.username} (${isManager ? 'Quản lý kho' : 'Nhân viên kho'})`}
                >
                  {getUserInitials(currentUser)}
                </div>
                <span className="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-slate-950" />
              </div>
              <button
                onClick={logout}
                title="Đăng xuất"
                className="text-slate-400 hover:text-rose-400 p-2 rounded-xl hover:bg-slate-850 transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* ── Main Content ──────────────────────────────────────────── */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden">

        {/* Top Header */}
        <header className="bg-white/90 backdrop-blur-md border-b border-slate-200/80 h-16 flex items-center justify-between px-6 lg:px-8 z-10 sticky top-0 shrink-0">
          <div className="flex items-center space-x-4">
            <button
              id="btn-toggle-sidebar"
              onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
              className="p-2 rounded-xl text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors shrink-0 cursor-pointer"
              title={isSidebarCollapsed ? 'Mở rộng menu' : 'Thu gọn menu'}
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* Breadcrumb Navigation */}
            <div className="hidden sm:block">
              <div className="flex items-center space-x-2 text-xs text-slate-600">
                <span className="font-semibold">{currentPageInfo.category}</span>
                <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
                <span className="font-bold text-slate-800">{currentPageInfo.title}</span>
              </div>
            </div>
          </div>

          {/* Search & Actions */}
          <div className="flex items-center space-x-3">
            {/* Quick Command search */}
            <div className="relative w-44 md:w-72">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Tìm mã phiếu, SKU..."
                className="w-full pl-9 pr-12 py-1.5 bg-slate-100 border border-transparent rounded-xl text-xs focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none transition-all placeholder:text-slate-400"
              />
              <div className="absolute right-2.5 top-2 hidden md:flex items-center pointer-events-none">
                <kbd className="text-[10px] bg-slate-200 text-slate-500 font-mono font-semibold px-1.5 py-0.5 rounded">⌘K</kbd>
              </div>
            </div>

            {/* Warehouse Online Status */}
            <div className="hidden xl:flex items-center space-x-1.5 px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold border border-emerald-200">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>Kho Trực Tuyến</span>
            </div>

            {/* Tra cứu nguồn gốc thiết bị IMEI (NCC) */}
            <button
              onClick={() => setIsTraceModalOpen(true)}
              className="text-xs bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-semibold px-3 py-1.5 rounded-xl border border-indigo-200 flex items-center space-x-1.5 transition-all shadow-xs cursor-pointer active:scale-95"
              title="Tra cứu nguồn gốc xuất xứ thiết bị qua mã IMEI/Serial"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-indigo-600" />
              <span className="hidden sm:inline">Truy vết IMEI (NCC)</span>
            </button>

            {/* Quick role toggle */}
            <button
              onClick={handleQuickToggleRole}
              className="text-xs bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-slate-700 font-semibold px-3 py-1.5 rounded-xl border border-slate-200 hover:border-blue-300 flex items-center space-x-1.5 transition-all shadow-xs cursor-pointer active:scale-95"
              title="Chuyển nhanh giữa Quản lý kho và Nhân viên kho để kiểm tra phân quyền"
            >
              <ArrowLeftRight className="w-3.5 h-3.5 text-blue-600" />
              <span className="hidden md:inline">Đổi quyền: <b>{isManager ? 'Sang NV' : 'Sang Quản lý'}</b></span>
            </button>

            {/* Notification Bell */}
            <button
              onClick={() => {
                if (pendingApprovalsCount > 0) {
                  setActiveTab('approvals');
                  showToast(`Có ${pendingApprovalsCount} chứng từ đang chờ phê duyệt!`, 'info');
                } else {
                  showToast('Không có chứng từ tồn đọng.', 'info');
                }
              }}
              className="relative p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              title="Thông báo chứng từ chờ duyệt"
            >
              <Bell className="w-4 h-4" />
              {pendingApprovalsCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-rose-500 rounded-full ring-2 ring-white animate-ping" />
              )}
              {pendingApprovalsCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-rose-500 rounded-full ring-2 ring-white" />
              )}
            </button>

            <div className="h-5 w-px bg-slate-200 hidden sm:block" />

            {/* Current Role Badge */}
            <span className={`hidden sm:flex text-xs font-semibold px-3 py-1.5 rounded-xl border items-center space-x-1.5 shadow-xs ${
              isManager
                ? 'bg-blue-50 text-blue-700 border-blue-200'
                : 'bg-emerald-50 text-emerald-700 border-emerald-200'
            }`}>
              <ShieldCheck className={`w-3.5 h-3.5 ${isManager ? 'text-blue-600' : 'text-emerald-600'}`} />
              <span>{isManager ? 'Quản lý' : 'Nhân viên'}</span>
            </span>
          </div>
        </header>

        {/* Enterprise Toast Notification Dock */}
        {toast && (
          <div className="fixed bottom-6 right-6 z-50 max-w-sm animate-fade-in shadow-2xl rounded-2xl border bg-slate-900/95 backdrop-blur-md text-white p-4 flex items-start space-x-3 border-slate-700/80">
            <div className="mt-0.5 shrink-0">
              {toast.type === 'error' && <AlertCircle className="w-5 h-5 text-rose-400" />}
              {toast.type === 'warning' && <AlertTriangle className="w-5 h-5 text-amber-400" />}
              {toast.type === 'info' && <Info className="w-5 h-5 text-blue-400" />}
              {(!toast.type || toast.type === 'success') && <CheckCircle2 className="w-5 h-5 text-emerald-400" />}
            </div>
            <div className="flex-1 pr-2">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                {toast.type === 'error' ? 'Lỗi' : toast.type === 'warning' ? 'Cảnh báo' : toast.type === 'info' ? 'Thông tin' : 'Thành công'}
              </p>
              <p className="text-xs font-medium text-slate-100 mt-0.5 leading-snug">{toast.msg}</p>
            </div>
          </div>
        )}

        {/* ── Page Content (React Router DOM) ──────────────────── */}
        <div className="flex-1 overflow-y-auto p-6 md:p-8 bg-slate-50/70">
          <Suspense
            fallback={
              <div className="flex items-center justify-center h-full">
                <div className="flex flex-col items-center space-y-3 text-slate-400">
                  <div className="w-10 h-10 border-3 border-blue-500 border-t-transparent rounded-full animate-spin" />
                  <span className="text-xs font-semibold">Đang tải phân hệ...</span>
                </div>
              </div>
            }
          >
            <Routes>
              <Route path="/" element={<Navigate to="/dashboard" replace />} />

              <Route
                path="/dashboard"
                element={
                  <DashboardTab
                    approvals={approvals}
                    onNavigate={setActiveTab}
                    onOpenTraceModal={() => setIsTraceModalOpen(true)}
                  />
                }
              />

              <Route
                path="/products"
                element={<ProductsTab showAlert={showToast} />}
              />

              <Route
                path="/import"
                element={
                  <ImportPage
                    products={products}
                    suppliers={suppliers}
                    devices={devices}
                    approvals={approvals}
                    onSaveReceipt={handleSaveReceipt}
                    onSubmitTicketImeis={handleSubmitTicketImeis}
                    showAlert={showToast}
                    isMonthLocked={isMonthLocked}
                    goTo={setActiveTab}
                    currentUser={currentUser}
                    isManager={isManager}
                  />
                }
              />

              <Route
                path="/export"
                element={
                  <ExportPage
                    products={products}
                    devices={devices}
                    approvals={approvals}
                    onSaveReceipt={handleSaveReceipt}
                    showAlert={showToast}
                    isMonthLocked={isMonthLocked}
                    goTo={setActiveTab}
                    currentUser={currentUser}
                  />
                }
              />

              <Route
                path="/inventory"
                element={
                  <InventoryPage
                    products={products}
                    devices={devices}
                    approvals={approvals}
                    showAlert={showToast}
                    goTo={setActiveTab}
                    currentUser={currentUser}
                    isManager={isManager}
                  />
                }
              />

              <Route
                path="/approvals"
                element={
                  isManager ? (
                    <ApprovalsPage
                      approvals={approvals}
                      onApproval={handleApproval}
                      isManager={isManager}
                      isMonthLocked={isMonthLocked}
                    />
                  ) : (
                    <Navigate to="/dashboard" replace />
                  )
                }
              />

              <Route
                path="/suppliers"
                element={
                  <SuppliersPage
                    suppliers={suppliers}
                    onAddSupplier={handleAddSupplier}
                    onUpdateSupplier={handleUpdateSupplier}
                    onDeleteSupplier={handleDeleteSupplier}
                    showAlert={showToast}
                    isManager={isManager}
                  />
                }
              />

              <Route
                path="/reports"
                element={
                  isManager ? (
                    <ReportsPage
                      showAlert={showToast}
                      products={products}
                      approvals={approvals}
                    />
                  ) : (
                    <Navigate to="/dashboard" replace />
                  )
                }
              />

              <Route
                path="/monthlock"
                element={
                  isManager ? (
                    <MonthLockPage
                      isMonthLocked={isMonthLocked}
                      setIsMonthLocked={setIsMonthLocked}
                      onToggleLock={handleToggleMonthLock}
                      onToggleMonthLock={handleToggleMonthLock}
                      showAlert={showToast}
                      isManager={isManager}
                      currentUser={currentUser}
                      onSwitchRole={handleQuickToggleRole}
                      onGoHome={() => setActiveTab('dashboard')}
                    />
                  ) : (
                    <Navigate to="/dashboard" replace />
                  )
                }
              />

              <Route
                path="/staff"
                element={
                  isManager ? (
                    <StaffPage
                      staffList={staffList}
                      onToggleStaff={toggleStaffStatus}
                      onCreateStaff={handleCreateStaff}
                      showAlert={showToast}
                      isManager={isManager}
                      currentUser={currentUser}
                      onSwitchRole={handleQuickToggleRole}
                      onGoHome={() => setActiveTab('dashboard')}
                    />
                  ) : (
                    <Navigate to="/dashboard" replace />
                  )
                }
              />

              <Route
                path="/auditlog"
                element={
                  isManager ? (
                    <AuditLogPage auditLogs={auditLogs} showAlert={showToast} />
                  ) : (
                    <Navigate to="/dashboard" replace />
                  )
                }
              />

              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </Suspense>
        </div>
      </main>

      {/* Modal Truy Vết Nguồn Gốc Thiết Bị / IMEI */}
      <SerialTraceModal
        isOpen={isTraceModalOpen}
        onClose={() => setIsTraceModalOpen(false)}
      />
    </div>
  );
}
