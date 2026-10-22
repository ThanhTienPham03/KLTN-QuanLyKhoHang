import React, { useState } from 'react';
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
  LogIn
} from 'lucide-react';

export default function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(true);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [toastMsg, setToastMsg] = useState(null);

  // State cho Tìm kiếm & Danh mục sản phẩm
  const [productSearch, setProductSearch] = useState('');
  const [products, setProducts] = useState([
    {
      sku: 'SP-IP16PM',
      name: 'iPhone 16 Pro Max 256GB Titan Tự Nhiên',
      category: 'Smartphone',
      imeiRequired: true,
      stock: 42,
      status: 'active'
    },
    {
      sku: 'SP-MBPM3',
      name: 'MacBook Pro 16 inch M3 Max 1TB',
      category: 'Laptop / MacBook',
      imeiRequired: true,
      stock: 15,
      status: 'active'
    },
    {
      sku: 'SP-ZFLIP6',
      name: 'Samsung Galaxy Z Flip6 512GB Mint',
      category: 'Smartphone',
      imeiRequired: true,
      stock: 4,
      status: 'active'
    },
    {
      sku: 'SP-IP12P',
      name: 'iPhone 12 Pro 128GB Graphite',
      category: 'Smartphone',
      imeiRequired: true,
      stock: 0,
      status: 'stopped'
    }
  ]);

  // State cho Nhập/Xuất kho & Nhập mã IMEI thủ công
  const [receiptType, setReceiptType] = useState('import');
  const [imeiInput, setImeiInput] = useState('');
  const [imeiList, setImeiList] = useState([
    '356982110482910',
    '356982110482911',
    '356982110482912'
  ]);

  // State cho Duyệt phiếu
  const [approvals, setApprovals] = useState([
    {
      id: '#PNK-2026-089',
      type: 'Nhập kho',
      creator: 'Nguyễn Quang Thạch',
      summary: '50 máy (1.25 Tỷ ₫)',
      status: 'Chờ duyệt'
    },
    {
      id: '#PXK-2026-104',
      type: 'Xuất kho',
      creator: 'Trần Văn B',
      summary: '12 máy (310 Triệu ₫)',
      status: 'Chờ duyệt'
    }
  ]);

  // State cho Nhà cung cấp
  const [suppliers, setSuppliers] = useState([
    { id: 'NCC-001', name: 'Công ty TNHH Apple Việt Nam', phone: '028 3823 9999', address: 'Quận 1, TP. Hồ Chí Minh' },
    { id: 'NCC-002', name: 'FPT Synnex Distribution', phone: '028 7300 6666', address: 'Quận 7, TP. Hồ Chí Minh' }
  ]);
  const [newSupplierName, setNewSupplierName] = useState('');
  const [newSupplierPhone, setNewSupplierPhone] = useState('');

  // State cho Chốt sổ tháng
  const [isMonthLocked, setIsMonthLocked] = useState(false);

  // State cho Nhân viên & Nhật ký thao tác
  const [staffList, setStaffList] = useState([
    { id: 1, name: 'Nguyễn Quang Thạch', email: 'thach.nq@techwms.vn', role: 'Quản lý kho', active: true },
    { id: 2, name: 'Trần Văn B', email: 'b.tv@techwms.vn', role: 'Nhân viên kho', active: true },
    { id: 3, name: 'Lê Hoàng Nam', email: 'nam.lh@techwms.vn', role: 'Nhân viên kho', active: false }
  ]);

  const [auditLogs, setAuditLogs] = useState([
    { user: 'Nguyễn Quang Thạch', time: '10:25', action: 'Đã duyệt phiếu nhập #PNK-2026-088' },
    { user: 'Trần Văn B', time: '09:40', action: 'Tạo yêu cầu phiếu xuất kho #PXK-2026-104' },
    { user: 'Nguyễn Quang Thạch', time: 'Hôm qua', action: 'Đã khóa tài khoản nhân viên Lê Hoàng Nam' }
  ]);

  const showAlert = (msg) => {
    setToastMsg(msg);
    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    setAuditLogs(prev => [{ user: 'Nguyễn Quang Thạch', time: timeStr, action: msg }, ...prev.slice(0, 6)]);
    setTimeout(() => {
      setToastMsg(null);
    }, 3000);
  };

  const handleAddImei = (e) => {
    e.preventDefault();
    const val = imeiInput.trim();
    if (!val) {
      showAlert('Vui lòng nhập mã Serial / IMEI hợp lệ!');
      return;
    }
    if (imeiList.includes(val)) {
      showAlert('Mã Serial / IMEI này đã tồn tại trong phiếu!');
      return;
    }
    setImeiList([...imeiList, val]);
    setImeiInput('');
    showAlert(`Đã thêm mã Serial/IMEI: ${val}`);
  };

  const handleRemoveImei = (code) => {
    setImeiList(imeiList.filter(item => item !== code));
    showAlert(`Đã xóa mã IMEI: ${code}`);
  };

  const toggleProductStatus = (sku) => {
    setProducts(products.map(p => {
      if (p.sku === sku) {
        const nextStatus = p.status === 'active' ? 'stopped' : 'active';
        showAlert(`${nextStatus === 'stopped' ? 'Đã ngừng bán' : 'Đã mở bán lại'} sản phẩm ${sku}`);
        return { ...p, status: nextStatus };
      }
      return p;
    }));
  };

  const handleAddProduct = () => {
    const randomNum = Math.floor(100 + Math.random() * 900);
    const newSku = `SP-TECH${randomNum}`;
    const newProd = {
      sku: newSku,
      name: `Thiết bị Công nghệ Mới #${randomNum}`,
      category: 'Linh kiện & Phụ kiện',
      imeiRequired: true,
      stock: 20,
      status: 'active'
    };
    setProducts([newProd, ...products]);
    showAlert(`Đã thêm sản phẩm mới: ${newSku}`);
  };

  const handleApproval = (id, decision) => {
    setApprovals(approvals.map(item =>
      item.id === id ? { ...item, status: decision } : item
    ));
    showAlert(`Đã ${decision.toLowerCase()} phiếu ${id}`);
  };

  const handleAddSupplier = (e) => {
    e.preventDefault();
    if (!newSupplierName.trim()) {
      showAlert('Vui lòng nhập tên nhà cung cấp!');
      return;
    }
    const newSup = {
      id: `NCC-00${suppliers.length + 1}`,
      name: newSupplierName,
      phone: newSupplierPhone || '028 3999 8888',
      address: 'TP. Hồ Chí Minh'
    };
    setSuppliers([...suppliers, newSup]);
    setNewSupplierName('');
    setNewSupplierPhone('');
    showAlert(`Đã thêm nhà cung cấp: ${newSup.name}`);
  };

  const toggleStaffStatus = (id) => {
    setStaffList(staffList.map(s => {
      if (s.id === id) {
        const nextState = !s.active;
        showAlert(`${nextState ? 'Đã mở khóa' : 'Đã khóa'} tài khoản của ${s.name}`);
        return { ...s, active: nextState };
      }
      return s;
    }));
  };

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-6 font-sans">
        <div className="bg-white rounded-2xl shadow-2xl flex flex-col md:flex-row max-w-4xl w-full overflow-hidden">
          <div className="md:w-1/2 bg-gradient-to-br from-blue-600 to-indigo-900 p-10 text-white flex flex-col justify-between">
            <div>
              <div className="flex items-center space-x-3 text-2xl font-bold">
                <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
                  <Boxes className="w-6 h-6 text-white" />
                </div>
                <span>TechWMS Pro</span>
              </div>
              <p className="mt-4 text-blue-100 text-sm leading-relaxed">
                Hệ thống Quản lý Kho hàng Điện tử & Công nghệ thông minh. Kiểm soát chặt chẽ từng mã Serial/IMEI, phê duyệt phiếu và chốt sổ tự động.
              </p>
            </div>
            <div className="space-y-3 mt-8">
              <div className="bg-white/10 p-3.5 rounded-xl text-xs flex items-center space-x-3">
                <Keyboard className="w-5 h-5 text-emerald-300 shrink-0" />
                <span>Nhập mã Serial / IMEI trực tiếp chính xác cho từng thiết bị</span>
              </div>
              <div className="bg-white/10 p-3.5 rounded-xl text-xs flex items-center space-x-3">
                <ShieldCheck className="w-5 h-5 text-amber-300 shrink-0" />
                <span>Phân quyền Quản lý kho & Nhân viên kho chặt chẽ</span>
              </div>
            </div>
          </div>

          <div className="md:w-1/2 p-10 flex flex-col justify-center">
            <h2 className="text-2xl font-bold text-slate-800">Đăng nhập hệ thống</h2>
            <p className="text-sm text-slate-500 mt-1 mb-6">Đăng nhập tài khoản để tiếp tục</p>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase mb-1.5">Tài khoản đăng nhập</label>
                <input
                  type="text"
                  defaultValue="quanly_thachnq"
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:bg-white focus:border-blue-600 outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase mb-1.5">Mật khẩu</label>
                <input
                  type="password"
                  defaultValue="••••••••"
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:bg-white focus:border-blue-600 outline-none"
                />
              </div>
              <button
                onClick={() => {
                  setIsLoggedIn(true);
                  showAlert('Đăng nhập hệ thống thành công!');
                }}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-xl shadow-lg shadow-blue-600/20 transition flex items-center justify-center space-x-2"
              >
                <LogIn className="w-4 h-4" />
                <span>Đăng nhập vào Hệ thống Kho</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const filteredProducts = products.filter(
    p => p.name.toLowerCase().includes(productSearch.toLowerCase()) || p.sku.toLowerCase().includes(productSearch.toLowerCase())
  );

  return (
    <div className="bg-slate-100 font-sans text-slate-800 antialiased flex h-screen overflow-hidden">
      {/* Sidebar */}
      <aside className="w-72 bg-slate-900 text-slate-300 flex flex-col justify-between shrink-0 shadow-xl z-20">
        <div>
          <div className="p-6 flex items-center space-x-3 text-white font-bold text-lg border-b border-slate-800">
            <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center shadow-md shadow-blue-500/30">
              <Boxes className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="leading-tight">TechWMS Pro</h1>
              <span className="text-xs text-slate-400 font-normal">Quản lý kho công nghệ</span>
            </div>
          </div>

          <nav className="p-4 space-y-1.5 text-sm">
            <p className="px-3 pb-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">Chức năng hệ thống</p>
            
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-all ${
                activeTab === 'dashboard'
                  ? 'bg-blue-600 text-white font-medium shadow-lg shadow-blue-600/20'
                  : 'hover:bg-slate-800 hover:text-white text-slate-300'
              }`}
            >
              <LayoutDashboard className="w-4 h-4" />
              <span>Tổng quan (Dashboard)</span>
            </button>

            <button
              onClick={() => setActiveTab('products')}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-all ${
                activeTab === 'products'
                  ? 'bg-blue-600 text-white font-medium shadow-lg shadow-blue-600/20'
                  : 'hover:bg-slate-800 hover:text-white text-slate-300'
              }`}
            >
              <Cpu className="w-4 h-4 text-blue-400" />
              <span>Danh mục Sản phẩm</span>
            </button>

            <button
              onClick={() => setActiveTab('inventory')}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-all ${
                activeTab === 'inventory'
                  ? 'bg-blue-600 text-white font-medium shadow-lg shadow-blue-600/20'
                  : 'hover:bg-slate-800 hover:text-white text-slate-300'
              }`}
            >
              <Keyboard className="w-4 h-4 text-emerald-400" />
              <span>Nhập/Xuất & Nhập Mã</span>
            </button>

            <button
              onClick={() => setActiveTab('approvals')}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-all ${
                activeTab === 'approvals'
                  ? 'bg-blue-600 text-white font-medium shadow-lg shadow-blue-600/20'
                  : 'hover:bg-slate-800 hover:text-white text-slate-300'
              }`}
            >
              <ClipboardCheck className="w-4 h-4 text-amber-400" />
              <span>Duyệt phiếu & NCC</span>
            </button>

            <button
              onClick={() => setActiveTab('reports')}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-all ${
                activeTab === 'reports'
                  ? 'bg-blue-600 text-white font-medium shadow-lg shadow-blue-600/20'
                  : 'hover:bg-slate-800 hover:text-white text-slate-300'
              }`}
            >
              <FileSpreadsheet className="w-4 h-4 text-purple-400" />
              <span>Báo cáo & Chốt sổ</span>
            </button>

            <button
              onClick={() => setActiveTab('staff')}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-all ${
                activeTab === 'staff'
                  ? 'bg-blue-600 text-white font-medium shadow-lg shadow-blue-600/20'
                  : 'hover:bg-slate-800 hover:text-white text-slate-300'
              }`}
            >
              <Users className="w-4 h-4 text-rose-400" />
              <span>Nhân viên & Nhật ký</span>
            </button>
          </nav>
        </div>

        {/* User Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/40">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-9 h-9 rounded-full bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400 font-bold text-sm">
                NT
              </div>
              <div>
                <p className="text-sm font-semibold text-white">Nguyễn Quang Thạch</p>
                <p className="text-xs text-emerald-400 font-medium">● Quản lý Kho</p>
              </div>
            </div>
            <button
              onClick={() => setIsLoggedIn(false)}
              title="Đăng xuất"
              className="text-slate-400 hover:text-rose-400 p-2 rounded-lg transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden">
        {/* Top Header */}
        <header className="bg-white border-b border-slate-200 h-16 flex items-center justify-between px-8 z-10 shadow-sm shrink-0">
          <div className="flex items-center space-x-4 w-96">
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
          <div className="flex items-center space-x-4">
            <button
              onClick={() => showAlert('Bạn có 2 phiếu nhập/xuất đang chờ phê duyệt!')}
              className="relative p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors"
            >
              <Bell className="w-5 h-5" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-rose-500 rounded-full ring-2 ring-white"></span>
            </button>
            <div className="h-6 w-px bg-slate-200"></div>
            <span className="text-xs bg-blue-50 text-blue-700 font-semibold px-3 py-1.5 rounded-lg border border-blue-100 flex items-center space-x-1.5">
              <ShieldCheck className="w-4 h-4" />
              <span>Quyền: Quản lý kho</span>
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
                  onClick={() => setActiveTab('inventory')}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl text-sm font-semibold shadow-lg shadow-blue-600/20 transition-all flex items-center space-x-2"
                >
                  <Keyboard className="w-4 h-4" />
                  <span>Nhập mã nhập kho</span>
                </button>
              </div>

              {/* Stat Cards */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Tổng tồn kho</p>
                    <h3 className="text-2xl font-bold text-slate-800 mt-1">12,450</h3>
                    <p className="text-xs text-emerald-600 font-semibold mt-1.5 flex items-center">
                      <TrendingUp className="w-3.5 h-3.5 mr-1" /> +5.2% tháng này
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
                      <Clock className="w-3.5 h-3.5 mr-1" /> Cần xử lý gấp
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-amber-50 text-amber-600 rounded-2xl flex items-center justify-center">
                    <ClipboardCheck className="w-6 h-6" />
                  </div>
                </div>

                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Cảnh báo tồn thấp</p>
                    <h3 className="text-2xl font-bold text-slate-800 mt-1">14 SP</h3>
                    <p className="text-xs text-rose-600 font-semibold mt-1.5 flex items-center">
                      <AlertTriangle className="w-3.5 h-3.5 mr-1" /> Dưới định mức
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

              {/* Recent Activity Table */}
              <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="p-6 border-b border-slate-200 flex justify-between items-center">
                  <h3 className="font-bold text-slate-800">Hoạt động xuất nhập kho gần đây</h3>
                  <button
                    onClick={() => setActiveTab('inventory')}
                    className="text-xs font-semibold text-blue-600 hover:text-blue-700"
                  >
                    Xem tất cả
                  </button>
                </div>
                <table className="w-full text-left text-sm border-collapse">
                  <thead className="bg-slate-50 text-slate-500 uppercase text-xs font-semibold">
                    <tr>
                      <th className="p-4">Mã phiếu</th>
                      <th className="p-4">Loại</th>
                      <th className="p-4">Sản phẩm / Chi tiết</th>
                      <th className="p-4">Số lượng & IMEI</th>
                      <th className="p-4">Trạng thái</th>
                      <th className="p-4 text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    <tr className="hover:bg-slate-50/80">
                      <td className="p-4 font-mono font-semibold text-blue-600">#PNK-2026-089</td>
                      <td className="p-4">
                        <span className="bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded-lg text-xs font-semibold">
                          Nhập kho
                        </span>
                      </td>
                      <td className="p-4 font-medium text-slate-800">iPhone 16 Pro Max 256GB</td>
                      <td className="p-4 font-mono text-xs">50 chiếc (Kèm Serial)</td>
                      <td className="p-4">
                        <span className="bg-amber-50 text-amber-700 px-2.5 py-1 rounded-full text-xs font-semibold">
                          Chờ duyệt
                        </span>
                      </td>
                      <td className="p-4 text-right">
                        <button
                          onClick={() => setActiveTab('approvals')}
                          className="text-blue-600 hover:underline font-medium text-xs"
                        >
                          Phê duyệt
                        </button>
                      </td>
                    </tr>
                    <tr className="hover:bg-slate-50/80">
                      <td className="p-4 font-mono font-semibold text-indigo-600">#PXK-2026-104</td>
                      <td className="p-4">
                        <span className="bg-indigo-50 text-indigo-700 px-2.5 py-1 rounded-lg text-xs font-semibold">
                          Xuất kho
                        </span>
                      </td>
                      <td className="p-4 font-medium text-slate-800">MacBook Pro M3 Max</td>
                      <td className="p-4 font-mono text-xs">12 chiếc (Kèm Serial)</td>
                      <td className="p-4">
                        <span className="bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded-full text-xs font-semibold">
                          Đã duyệt
                        </span>
                      </td>
                      <td className="p-4 text-right">
                        <button
                          onClick={() => showAlert('Đang tải xuống file PDF phiếu xuất #PXK-2026-104...')}
                          className="text-rose-600 hover:underline font-medium text-xs inline-flex items-center"
                        >
                          <FileText className="w-3.5 h-3.5 mr-1" /> PDF
                        </button>
                      </td>
                    </tr>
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
                  onClick={handleAddProduct}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl text-sm font-semibold shadow-lg shadow-blue-600/20 transition-all flex items-center space-x-2"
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
                <select className="border border-slate-200 rounded-xl px-4 py-2.5 text-sm bg-slate-50 text-slate-700 font-medium outline-none">
                  <option>Tất cả danh mục</option>
                  <option>Smartphone</option>
                  <option>Laptop / MacBook</option>
                  <option>Linh kiện & Phụ kiện</option>
                </select>
              </div>

              <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                <table className="w-full text-left text-sm border-collapse">
                  <thead className="bg-slate-50 text-slate-500 uppercase text-xs font-semibold">
                    <tr>
                      <th className="p-4">Mã SKU</th>
                      <th className="p-4">Tên sản phẩm</th>
                      <th className="p-4">Danh mục</th>
                      <th className="p-4">Quản lý IMEI</th>
                      <th className="p-4">Tồn kho</th>
                      <th className="p-4">Trạng thái</th>
                      <th className="p-4 text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-slate-700">
                    {filteredProducts.map((p) => (
                      <tr key={p.sku} className="hover:bg-slate-50/80">
                        <td className={`p-4 font-mono font-bold ${p.status === 'active' ? 'text-blue-600' : 'text-slate-400'}`}>
                          {p.sku}
                        </td>
                        <td className={`p-4 font-semibold ${p.status === 'active' ? 'text-slate-800' : 'text-slate-400 line-through'}`}>
                          {p.name}
                        </td>
                        <td className="p-4">{p.category}</td>
                        <td className="p-4">
                          <span className="bg-indigo-50 text-indigo-700 px-2.5 py-1 rounded-lg text-xs font-medium">
                            Bắt buộc IMEI
                          </span>
                        </td>
                        <td className="p-4 font-bold">{p.stock} chiếc</td>
                        <td className="p-4">
                          {p.status === 'active' ? (
                            <span className="bg-emerald-50 text-emerald-700 px-3 py-1 rounded-full text-xs font-semibold">
                              Đang bán
                            </span>
                          ) : (
                            <span className="bg-rose-50 text-rose-700 px-3 py-1 rounded-full text-xs font-semibold">
                              Ngừng bán
                            </span>
                          )}
                        </td>
                        <td className="p-4 text-right space-x-2">
                          <button
                            onClick={() => showAlert(`Mở chỉnh sửa sản phẩm ${p.sku}`)}
                            className="p-2 bg-slate-100 hover:bg-blue-50 text-blue-600 rounded-lg transition-colors inline-flex items-center"
                          >
                            <Pen className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => toggleProductStatus(p.sku)}
                            className={`px-3 py-1.5 rounded-lg font-medium text-xs ${
                              p.status === 'active'
                                ? 'bg-amber-50 hover:bg-amber-100 text-amber-700'
                                : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700'
                            }`}
                          >
                            {p.status === 'active' ? 'Ngừng bán' : 'Mở bán lại'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB: INVENTORY & IMEI */}
          {activeTab === 'inventory' && (
            <div className="space-y-6">
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex justify-between items-center">
                <div>
                  <h2 className="text-xl font-bold text-slate-800">
                    Lập Phiếu Nhập / Xuất Kho & Nhập Mã IMEI Thủ Công
                  </h2>
                </div>
                <div className="flex gap-3">
                  <button
                    onClick={() => showAlert('Đã xuất file PDF phiếu kho thành công!')}
                    className="px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold rounded-xl text-sm border border-rose-200 transition-all flex items-center space-x-1.5"
                  >
                    <FileText className="w-4 h-4" />
                    <span>Xuất PDF</span>
                  </button>
                  <button
                    onClick={() => showAlert('Đã lưu phiếu và gửi chờ Quản lý kho phê duyệt!')}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl text-sm shadow-lg shadow-blue-600/20 transition-all flex items-center space-x-1.5"
                  >
                    <Save className="w-4 h-4" />
                    <span>Lưu & Gửi duyệt</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 space-y-6">
                  <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
                    <h3 className="font-bold text-slate-800 mb-4 text-xs uppercase tracking-wider">Thông tin nghiệp vụ</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                      <div>
                        <label className="block text-slate-500 mb-1 font-medium">Loại phiếu</label>
                        <select
                          value={receiptType}
                          onChange={(e) => setReceiptType(e.target.value)}
                          className="w-full border border-slate-200 bg-slate-50 rounded-xl p-3 font-semibold text-blue-700 outline-none"
                        >
                          <option value="import">Phiếu Nhập Kho (Từ Nhà Cung Cấp)</option>
                          <option value="export">Yêu cầu Phiếu Xuất Kho (Xuất bán)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-slate-500 mb-1 font-medium">Nhà cung cấp / Đối tác</label>
                        <select className="w-full border border-slate-200 bg-slate-50 rounded-xl p-3 outline-none">
                          {suppliers.map(s => (
                            <option key={s.id}>{s.name}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>

                  <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
                    <h3 className="font-bold text-slate-800 mb-4 text-xs uppercase tracking-wider">
                      Danh sách hàng hóa & Mã Serial/IMEI đã nhập
                    </h3>
                    <table className="w-full text-left text-sm border-collapse">
                      <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
                        <tr>
                          <th className="p-3">Sản phẩm</th>
                          <th className="p-3">Số lượng</th>
                          <th className="p-3">Danh sách IMEI / Serial đã nạp</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        <tr>
                          <td className="p-3 font-medium text-slate-800">iPhone 16 Pro Max 256GB</td>
                          <td className="p-3 font-bold text-blue-600 text-base">{imeiList.length}</td>
                          <td className="p-3">
                            <div className="flex flex-wrap gap-1.5 font-mono text-xs">
                              {imeiList.map((code) => (
                                <span
                                  key={code}
                                  className="bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-lg inline-flex items-center space-x-1.5"
                                >
                                  <span>IMEI: {code}</span>
                                  <button
                                    onClick={() => handleRemoveImei(code)}
                                    className="text-slate-400 hover:text-rose-500"
                                  >
                                    <X className="w-3 h-3" />
                                  </button>
                                </span>
                              ))}
                            </div>
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Manual Code Input Box */}
                <div className="bg-slate-900 text-white p-6 rounded-2xl shadow-xl flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-4">
                      <div className="flex items-center space-x-2">
                        <Keyboard className="w-5 h-5 text-blue-400" />
                        <h3 className="font-bold text-sm">Nhập mã Serial / IMEI</h3>
                      </div>
                      <span className="bg-blue-500/20 text-blue-300 text-xs px-2.5 py-1 rounded-full font-medium">
                        Nhập mã thủ công
                      </span>
                    </div>

                    <form onSubmit={handleAddImei} className="bg-slate-800 border border-slate-700 rounded-xl p-4 mb-4 space-y-3">
                      <p className="text-xs text-slate-300">
                        Nhập hoặc dán mã Serial / IMEI của thiết bị vào ô bên dưới rồi nhấn <b>Thêm mã</b>:
                      </p>
                      <input
                        type="text"
                        value={imeiInput}
                        onChange={(e) => setImeiInput(e.target.value)}
                        placeholder="VD: 356982110482915..."
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm font-mono text-blue-400 focus:outline-none focus:border-blue-400"
                      />
                      <button
                        type="submit"
                        className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-2.5 rounded-xl text-sm transition-all shadow-lg shadow-blue-600/20"
                      >
                        + Thêm mã vào phiếu
                      </button>
                    </form>
                  </div>

                  <div className="text-xs text-slate-400 border-t border-slate-800 pt-4 mt-6">
                    Tính năng nhập mã giúp kiểm soát chính xác từng thiết bị điện tử theo đúng số lượng thực tế nhập/xuất kho.
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB: APPROVALS & SUPPLIERS */}
          {activeTab === 'approvals' && (
            <div className="space-y-6">
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
                <div className="flex justify-between items-center mb-6">
                  <div>
                    <h2 className="text-xl font-bold text-slate-800">Phê duyệt Phiếu Nhập - Xuất Kho</h2>
                  </div>
                </div>
                <table className="w-full text-left text-sm border-collapse">
                  <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
                    <tr>
                      <th className="p-3.5">Mã phiếu</th>
                      <th className="p-3.5">Loại</th>
                      <th className="p-3.5">Người tạo</th>
                      <th className="p-3.5">Giá trị / SL</th>
                      <th className="p-3.5">Trạng thái</th>
                      <th className="p-3.5 text-right">Hành động phê duyệt</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {approvals.map((item) => (
                      <tr key={item.id}>
                        <td className="p-3.5 font-mono font-bold text-blue-600">{item.id}</td>
                        <td className="p-3.5">
                          <span className="bg-blue-50 text-blue-700 px-2.5 py-1 rounded-lg text-xs font-semibold">
                            {item.type}
                          </span>
                        </td>
                        <td className="p-3.5">{item.creator}</td>
                        <td className="p-3.5">{item.summary}</td>
                        <td className="p-3.5">
                          <span
                            className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                              item.status === 'Chờ duyệt'
                                ? 'bg-amber-50 text-amber-700'
                                : item.status === 'Đã duyệt'
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-rose-50 text-rose-700'
                            }`}
                          >
                            {item.status}
                          </span>
                        </td>
                        <td className="p-3.5 text-right space-x-2">
                          <button
                            onClick={() => handleApproval(item.id, 'Đã duyệt')}
                            className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold shadow-md shadow-emerald-600/20 inline-flex items-center"
                          >
                            <Check className="w-3.5 h-3.5 mr-1" /> Duyệt
                          </button>
                          <button
                            onClick={() => handleApproval(item.id, 'Từ chối')}
                            className="px-3.5 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-semibold inline-flex items-center"
                          >
                            <X className="w-3.5 h-3.5 mr-1" /> Từ chối
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
                <div className="flex justify-between items-center mb-4">
                  <div className="flex items-center space-x-2">
                    <Building2 className="w-5 h-5 text-blue-600" />
                    <h2 className="text-xl font-bold text-slate-800">Quản lý Nhà Cung Cấp</h2>
                  </div>
                </div>

                <form onSubmit={handleAddSupplier} className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-6 bg-slate-50 p-4 rounded-xl border border-slate-200">
                  <input
                    type="text"
                    value={newSupplierName}
                    onChange={(e) => setNewSupplierName(e.target.value)}
                    placeholder="Tên nhà cung cấp mới..."
                    className="bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-sm outline-none"
                  />
                  <input
                    type="text"
                    value={newSupplierPhone}
                    onChange={(e) => setNewSupplierPhone(e.target.value)}
                    placeholder="Số điện thoại liên hệ..."
                    className="bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-sm outline-none"
                  />
                  <button
                    type="submit"
                    className="bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl px-4 py-2 text-sm"
                  >
                    + Thêm Nhà Cung Cấp
                  </button>
                </form>

                <table className="w-full text-left text-sm border-collapse">
                  <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
                    <tr>
                      <th className="p-3">Mã NCC</th>
                      <th className="p-3">Tên Nhà cung cấp</th>
                      <th className="p-3">Số điện thoại</th>
                      <th className="p-3">Địa chỉ</th>
                      <th className="p-3 text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {suppliers.map((sup) => (
                      <tr key={sup.id}>
                        <td className="p-3 font-mono font-semibold">{sup.id}</td>
                        <td className="p-3 font-semibold text-slate-800">{sup.name}</td>
                        <td className="p-3">{sup.phone}</td>
                        <td className="p-3">{sup.address}</td>
                        <td className="p-3 text-right space-x-2">
                          <button
                            onClick={() => showAlert(`Đã mở chỉnh sửa ${sup.name}`)}
                            className="text-blue-600 hover:underline font-medium text-xs"
                          >
                            Sửa
                          </button>
                          <button
                            onClick={() => {
                              setSuppliers(suppliers.filter(s => s.id !== sup.id));
                              showAlert(`Đã xóa nhà cung cấp ${sup.name}`);
                            }}
                            className="text-rose-600 hover:underline font-medium text-xs"
                          >
                            Xóa
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB: REPORTS & MONTH LOCK */}
          {activeTab === 'reports' && (
            <div className="space-y-6">
              <div className="bg-slate-900 text-white p-6 rounded-2xl shadow-lg flex flex-col md:flex-row justify-between items-center gap-4">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-amber-500/20 text-amber-400 rounded-2xl flex items-center justify-center">
                    {isMonthLocked ? <Lock className="w-6 h-6" /> : <Unlock className="w-6 h-6" />}
                  </div>
                  <div>
                    <h2 className="text-lg font-bold">
                      Chốt sổ tồn kho kỳ tháng 10/2026 ({isMonthLocked ? 'ĐÃ KHÓA SỔ' : 'ĐANG MỞ SỔ'})
                    </h2>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Khóa / Mở tháng. Ngăn chặn chỉnh sửa phiếu trái phép khi kế toán kiểm toán.
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    const nextLock = !isMonthLocked;
                    setIsMonthLocked(nextLock);
                    showAlert(nextLock ? 'Đã khóa sổ tháng 10/2026 thành công!' : 'Đã mở khóa sổ tháng 10/2026!');
                  }}
                  className={`font-bold px-5 py-2.5 rounded-xl text-sm transition-all shadow-lg ${
                    isMonthLocked
                      ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                      : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                  }`}
                >
                  {isMonthLocked ? 'Mở khóa sổ tháng này' : 'Khóa sổ tháng này'}
                </button>
              </div>

              <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
                <div className="flex justify-between items-center mb-6">
                  <div>
                    <h2 className="text-xl font-bold text-slate-800">Báo cáo Nhập - Xuất - Tồn</h2>
                    <p className="text-xs text-slate-500">Xuất báo cáo tổng hợp chi tiết theo tháng (PDF)</p>
                  </div>
                  <button
                    onClick={() => showAlert('Đã tải xuống file PDF Báo cáo Nhập-Xuất-Tồn!')}
                    className="bg-rose-600 hover:bg-rose-700 text-white px-4 py-2.5 rounded-xl text-sm font-semibold shadow-md shadow-rose-600/20 flex items-center space-x-2"
                  >
                    <FileText className="w-4 h-4" />
                    <span>Xuất báo cáo PDF</span>
                  </button>
                </div>
                <table className="w-full text-left text-sm border-collapse">
                  <thead className="bg-slate-50 text-slate-700 uppercase text-xs font-bold">
                    <tr>
                      <th className="p-3.5 border">Mã SKU</th>
                      <th className="p-3.5 border">Tên sản phẩm</th>
                      <th className="p-3.5 border text-center">Tồn đầu kỳ</th>
                      <th className="p-3.5 border text-center text-emerald-700">Nhập trong kỳ</th>
                      <th className="p-3.5 border text-center text-amber-700">Xuất trong kỳ</th>
                      <th className="p-3.5 border text-center text-blue-700 bg-blue-50/50">Tồn cuối kỳ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    <tr>
                      <td className="p-3.5 border font-mono">SP-IP16PM</td>
                      <td className="p-3.5 border font-medium text-slate-800">iPhone 16 Pro Max 256GB</td>
                      <td className="p-3.5 border text-center">15</td>
                      <td className="p-3.5 border text-center font-bold text-emerald-600">+40</td>
                      <td className="p-3.5 border text-center font-bold text-amber-600">-13</td>
                      <td className="p-3.5 border text-center font-bold text-blue-700 bg-blue-50/50">42</td>
                    </tr>
                    <tr>
                      <td className="p-3.5 border font-mono">SP-MBPM3</td>
                      <td className="p-3.5 border font-medium text-slate-800">MacBook Pro 16 inch M3 Max</td>
                      <td className="p-3.5 border text-center">8</td>
                      <td className="p-3.5 border text-center font-bold text-emerald-600">+12</td>
                      <td className="p-3.5 border text-center font-bold text-amber-600">-5</td>
                      <td className="p-3.5 border text-center font-bold text-blue-700 bg-blue-50/50">15</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB: STAFF & AUDIT LOGS */}
          {activeTab === 'staff' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
                <div className="flex justify-between items-center mb-6">
                  <div>
                    <h2 className="text-xl font-bold text-slate-800">Quản lý Tài khoản & Phân quyền</h2>
                    <p className="text-sm text-slate-500 mt-0.5">
                      Tạo, khóa/mở tài khoản và cấp quyền cho nhân viên kho.
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      const newId = staffList.length + 1;
                      setStaffList([
                        ...staffList,
                        {
                          id: newId,
                          name: `Nhân viên Kho Mới #${newId}`,
                          email: `nv${newId}@techwms.vn`,
                          role: 'Nhân viên kho',
                          active: true
                        }
                      ]);
                      showAlert('Đã tạo tài khoản nhân viên kho mới!');
                    }}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl text-sm font-semibold"
                  >
                    + Thêm nhân viên
                  </button>
                </div>
                <table className="w-full text-left text-sm border-collapse">
                  <thead className="bg-slate-50 text-slate-500 uppercase text-xs">
                    <tr>
                      <th className="p-3">Nhân viên</th>
                      <th className="p-3">Vai trò (Cấp quyền)</th>
                      <th className="p-3">Trạng thái</th>
                      <th className="p-3 text-right">Khóa / Mở TK</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {staffList.map((st) => (
                      <tr key={st.id}>
                        <td className="p-3">
                          <p className="font-semibold text-slate-800">{st.name}</p>
                          <p className="text-xs text-slate-400">{st.email}</p>
                        </td>
                        <td className="p-3">
                          <select
                            defaultValue={st.role}
                            onChange={(e) => showAlert(`Đã đổi quyền ${st.name} thành ${e.target.value}`)}
                            className="border border-indigo-200 bg-indigo-50 text-indigo-700 rounded-lg px-3 py-1.5 text-xs font-semibold outline-none"
                          >
                            <option>Quản lý kho</option>
                            <option>Nhân viên kho</option>
                          </select>
                        </td>
                        <td className="p-3">
                          {st.active ? (
                            <span className="bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded-full text-xs font-semibold">
                              Hoạt động
                            </span>
                          ) : (
                            <span className="bg-rose-50 text-rose-700 px-2.5 py-1 rounded-full text-xs font-semibold">
                              Đã khóa
                            </span>
                          )}
                        </td>
                        <td className="p-3 text-right">
                          <button
                            onClick={() => toggleStaffStatus(st.id)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                              st.active
                                ? 'bg-amber-50 hover:bg-amber-100 text-amber-700'
                                : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700'
                            }`}
                          >
                            {st.active ? 'Khóa TK' : 'Mở TK'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Audit Log View */}
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
                    <h3 className="font-bold text-slate-800 text-sm">Nhật ký thao tác (Audit Log)</h3>
                    <History className="w-4 h-4 text-blue-600" />
                  </div>
                  <div className="space-y-4 text-xs">
                    {auditLogs.map((log, index) => (
                      <div key={index} className="border-l-2 border-blue-500 pl-3 py-1">
                        <div className="flex justify-between text-slate-400 mb-0.5">
                          <span className="font-semibold text-slate-700">{log.user}</span>
                          <span>{log.time}</span>
                        </div>
                        <p className="text-slate-600">{log.action}</p>
                      </div>
                    ))}
                  </div>
                </div>
                <button
                  onClick={() => showAlert('Đã tải toàn bộ lịch sử nhật ký thao tác!')}
                  className="w-full mt-6 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-colors"
                >
                  Xem toàn bộ nhật ký
                </button>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
