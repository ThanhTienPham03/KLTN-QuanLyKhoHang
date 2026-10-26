import React, { useState, useMemo, useCallback } from 'react';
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
} from 'lucide-react';

// Pages / Views
import ImportPage from './views/ImportPage';
import ExportPage from './views/ExportPage';
import InventoryPage from './views/InventoryPage';
import ApprovalsPage from './views/ApprovalsPage';
import SuppliersPage from './views/SuppliersPage';
import ReportsPage from './views/ReportsPage';
import MonthLockPage from './views/MonthLockPage';
import StaffPage from './views/StaffPage';
import AuditLogPage from './views/AuditLogPage';

// Components
import LoginPage from './components/LoginPage';
import DashboardTab from './components/DashboardTab';
import ProductsTab from './components/ProductsTab';

// Custom Hooks
import { useReceiptHandlers } from './hooks/useReceiptHandlers';
import { useStaffHandlers } from './hooks/useStaffHandlers';

/** Cấu hình menu điều hướng sidebar */
const NAV_GROUPS = [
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
    items: [
      { key: 'reports', label: 'Báo cáo', icon: FileSpreadsheet, color: 'text-purple-400' },
      { key: 'monthlock', label: 'Chốt sổ', icon: Lock, color: 'text-orange-400', managerOnly: true },
    ],
  },
  {
    title: 'Quản trị',
    items: [
      { key: 'staff', label: 'Nhân viên', icon: Users, color: 'text-rose-400', managerOnly: true },
      { key: 'auditlog', label: 'Nhật ký thao tác', icon: History, color: 'text-indigo-400', managerOnly: true },
    ],
  },
];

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

  const toggleGroup = (title) =>
    setCollapsedGroups(prev => ({ ...prev, [title]: !prev[title] }));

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
    } catch (err) {
      showToast(`Lỗi khi thao tác khóa sổ: ${err.message}`, 'error');
    }
  };

  // ─── Early Return: Login ──────────────────────────────────────────

  if (!currentUser) return <LoginPage />;

  // ─── Helpers ──────────────────────────────────────────────────────

  const getUserInitials = (user) =>
    (user?.fullName
      ? user.fullName.split(' ').map(w => w[0]).join('').slice(-2)
      : user?.username?.slice(0, 2) || 'QL'
    ).toUpperCase();

  // ─── Render ───────────────────────────────────────────────────────

  return (
    <div className="bg-slate-100 font-sans text-slate-800 antialiased flex h-screen overflow-hidden">

      {/* ── Sidebar ──────────────────────────────────────────────── */}
      <aside className={`${isSidebarCollapsed ? 'w-20' : 'w-72'} bg-slate-900 text-slate-300 flex flex-col justify-between shrink-0 shadow-xl z-20 transition-all duration-300 ease-in-out`}>
        <div className="flex-1 overflow-y-auto">

          {/* Brand Header */}
          <div className={`p-4 flex items-center ${isSidebarCollapsed ? 'justify-center' : 'justify-between'} border-b border-slate-800 transition-all`}>
            {!isSidebarCollapsed ? (
              <>
                <Link to="/dashboard" className="flex items-center space-x-3 text-white font-bold text-lg overflow-hidden hover:opacity-90 transition-opacity">
                  <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center shadow-md shadow-blue-500/30 shrink-0">
                    <Boxes className="w-5 h-5 text-white" />
                  </div>
                  <div className="truncate">
                    <h1 className="leading-tight">TechWMS Pro</h1>
                    <span className="text-xs text-slate-400 font-normal">Quản lý kho công nghệ</span>
                  </div>
                </Link>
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
                      className="w-full flex items-center justify-between px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400 hover:text-slate-200 transition-colors rounded-lg hover:bg-slate-800/40"
                    >
                      <span>{group.title}</span>
                      {isGroupCollapsed
                        ? <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
                        : <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
                      }
                    </button>
                  ) : (
                    <div className="w-8 h-px bg-slate-800 mx-auto my-2" />
                  )}

                  {/* Expanded group items */}
                  {!isSidebarCollapsed && !isGroupCollapsed && (
                    <div className="space-y-1">
                      {group.items.map(({ key, label, icon: Icon, color, managerOnly }) => {
                        const isRestricted = managerOnly && !isManager;
                        return (
                          <Link
                            key={key}
                            id={`nav-${key}`}
                            to={`/${key}`}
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
                                🔒
                              </span>
                            )}
                          </Link>
                        );
                      })}
                    </div>
                  )}

                  {/* Collapsed mini items */}
                  {isSidebarCollapsed && (
                    <div className="space-y-1.5">
                      {group.items.map(({ key, label, icon: Icon, color, managerOnly }) => {
                        const isRestricted = managerOnly && !isManager;
                        return (
                          <Link
                            key={key}
                            id={`nav-${key}`}
                            to={`/${key}`}
                            className={`w-full flex items-center justify-center p-3 rounded-xl transition-all relative group cursor-pointer ${
                              activeTab === key
                                ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20'
                                : 'hover:bg-slate-800 hover:text-white text-slate-400'
                            }`}
                            title={`${label}${isRestricted ? ' (Yêu cầu quyền Quản lý)' : ''}`}
                          >
                            <Icon className={`w-5 h-5 ${activeTab === key ? '' : color}`} />
                            {isRestricted && (
                              <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-amber-400 ring-2 ring-slate-900" />
                            )}
                            {/* Tooltip */}
                            <div className="absolute left-full ml-3 px-3 py-1.5 bg-slate-950 text-white text-xs rounded-lg whitespace-nowrap shadow-xl opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-50 border border-slate-700 font-medium">
                              {label}
                              {isRestricted && <span className="text-amber-400 ml-1">(🔒)</span>}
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
        <div className="p-3 border-t border-slate-800 bg-slate-950/40">
          {!isSidebarCollapsed ? (
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3 overflow-hidden">
                <div className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm shrink-0 border ${
                  isManager
                    ? 'bg-blue-600/20 text-blue-400 border-blue-500/30'
                    : 'bg-emerald-600/20 text-emerald-400 border-emerald-500/30'
                }`}>
                  {getUserInitials(currentUser)}
                </div>
                <div className="truncate">
                  <p className="text-sm font-semibold text-white truncate">
                    {currentUser?.fullName || currentUser?.username || 'Người dùng'}
                  </p>
                  <p className={`text-xs font-medium truncate ${isManager ? 'text-blue-400' : 'text-emerald-400'}`}>
                    ● {isManager ? 'Quản lý kho' : 'Nhân viên kho'}
                  </p>
                </div>
              </div>
              <button
                onClick={logout}
                title="Đăng xuất"
                className="text-slate-400 hover:text-rose-400 p-2 rounded-lg transition-colors shrink-0 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center space-y-2">
              <div
                className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs border ${
                  isManager
                    ? 'bg-blue-600/20 text-blue-400 border-blue-500/30'
                    : 'bg-emerald-600/20 text-emerald-400 border-emerald-500/30'
                }`}
                title={`${currentUser?.fullName || currentUser?.username} (${isManager ? 'Quản lý kho' : 'Nhân viên kho'})`}
              >
                {getUserInitials(currentUser)}
              </div>
              <button
                onClick={logout}
                title="Đăng xuất"
                className="text-slate-400 hover:text-rose-400 p-2 rounded-lg transition-colors cursor-pointer"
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
        <header className="bg-white border-b border-slate-200 h-16 flex items-center justify-between px-8 z-10 shadow-sm shrink-0">
          <div className="flex items-center space-x-3 w-96">
            <button
              id="btn-toggle-sidebar"
              onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
              className="p-2 rounded-xl text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors shrink-0 cursor-pointer"
              title={isSidebarCollapsed ? 'Mở rộng menu' : 'Thu gọn menu'}
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="relative w-full">
              <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Tìm kiếm nhanh mã phiếu, sản phẩm, SKU..."
                className="w-full pl-10 pr-4 py-2 bg-slate-100 border-transparent rounded-xl text-sm focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none transition-all"
              />
            </div>
          </div>

          <div className="flex items-center space-x-3">
            {/* Quick role toggle — chỉ hiện trong môi trường dev/demo */}
            <button
              onClick={handleQuickToggleRole}
              className="text-xs bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-slate-700 font-semibold px-3 py-1.5 rounded-xl border border-slate-200 hover:border-blue-300 flex items-center space-x-1.5 transition-all shadow-sm cursor-pointer"
              title="Chuyển nhanh giữa Quản lý kho và Nhân viên kho để kiểm tra phân quyền"
            >
              <ArrowLeftRight className="w-3.5 h-3.5 text-blue-600" />
              <span>Đổi quyền: <b>{isManager ? 'Sang NV kho' : 'Sang Quản lý'}</b></span>
            </button>

            <button
              onClick={() => showToast('Bạn có phiếu nhập/xuất đang chờ phê duyệt!', 'info')}
              className="relative p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors cursor-pointer"
            >
              <Bell className="w-5 h-5" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-rose-500 rounded-full ring-2 ring-white" />
            </button>

            <div className="h-6 w-px bg-slate-200" />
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

        {/* Toast Notification */}
        {toast && (
          <div className={`fixed top-20 right-8 px-5 py-3 rounded-xl shadow-2xl z-50 flex items-center space-x-3 border animate-bounce ${
            toast.type === 'error'
              ? 'bg-rose-900 border-rose-700 text-white'
              : toast.type === 'warning'
              ? 'bg-amber-900 border-amber-700 text-white'
              : 'bg-slate-900 border-slate-800 text-white'
          }`}>
            <span className="text-sm font-medium">{toast.msg}</span>
          </div>
        )}

        {/* ── Page Content ─────────────────────────────────────── */}
        {/* ── Page Content (React Router DOM) ──────────────────── */}
        <div className="flex-1 overflow-y-auto p-8 bg-slate-50">
          <Routes>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />

            <Route
              path="/dashboard"
              element={
                <DashboardTab
                  approvals={approvals}
                  onNavigate={setActiveTab}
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
                <ApprovalsPage
                  approvals={approvals}
                  onApproval={handleApproval}
                  isManager={isManager}
                  isMonthLocked={isMonthLocked}
                />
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
                <ReportsPage
                  showAlert={showToast}
                  products={products}
                  approvals={approvals}
                />
              }
            />

            <Route
              path="/monthlock"
              element={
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
              }
            />

            <Route
              path="/staff"
              element={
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
              }
            />

            <Route
              path="/auditlog"
              element={
                isManager ? (
                  <AuditLogPage auditLogs={auditLogs} showAlert={showToast} />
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
                      Nhật ký thao tác chỉ dành cho <b>Quản lý kho</b> kiểm tra lịch sử hoạt động.
                    </p>
                    <div className="pt-3 flex flex-col sm:flex-row justify-center gap-3">
                      <button
                        onClick={() => setActiveTab('dashboard')}
                        className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50 transition cursor-pointer"
                      >
                        Về trang Tổng quan
                      </button>
                      <button
                        onClick={handleQuickToggleRole}
                        className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-md transition flex items-center justify-center space-x-1.5 cursor-pointer"
                      >
                        <ArrowLeftRight className="w-3.5 h-3.5" />
                        <span>Chuyển sang Quản lý kho</span>
                      </button>
                    </div>
                  </div>
                )
              }
            />

            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </div>
      </main>
    </div>
  );
}
