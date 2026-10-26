import React, { useState, useMemo } from 'react';
import {
  Boxes,
  Search,
  FileText,
  AlertTriangle,
  ScanBarcode,
  ArrowDownRight,
  TrendingUp,
  Package,
  Layers,
  Download,
  X,
} from 'lucide-react';
import { Product, DeviceItem, Receipt, User } from '../types';

interface InventoryPageProps {
  products?: Product[];
  devices?: DeviceItem[];
  approvals?: Receipt[];
  showAlert?: (msg: string) => void;
  goTo?: (tab: string) => void;
  currentUser?: User | null;
  isManager?: boolean;
}

export default function InventoryPage({
  products = [],
  devices = [],
  showAlert,
  goTo,
}: InventoryPageProps) {
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [stockStatusFilter, setStockStatusFilter] = useState<string>('ALL'); // ALL | OUT_OF_STOCK | LOW_STOCK | IN_STOCK
  const [sortBy, setSortBy] = useState<string>('STOCK_DESC'); // STOCK_DESC | STOCK_ASC | NAME_ASC

  // State cho Modal xem danh sách IMEI/Serial của 1 sản phẩm
  const [selectedProductForImei, setSelectedProductForImei] = useState<any>(null);
  const [imeiSearch, setImeiSearch] = useState<string>('');

  // Lọc và tính toán số liệu tồn kho
  const filteredReport = useMemo(() => {
    return products
      .map((p) => {
        const stock = Number(p.stock || p.currentStock) || 0;
        const pSku = p.sku || p.productCode || '';
        // Đếm số lượng thiết bị có mã IMEI trong hệ thống thuộc SKU này
        const matchedDevices = devices.filter((d) => (d.productCode || (d as any).sku) === pSku);
        const imeiCount = matchedDevices.length;

        // Trạng thái tồn
        let statusKey = 'IN_STOCK';
        let statusLabel = 'An toàn';
        let statusColor = 'bg-emerald-50 text-emerald-700 border-emerald-200';
        if (stock === 0) {
          statusKey = 'OUT_OF_STOCK';
          statusLabel = 'Hết hàng';
          statusColor = 'bg-rose-50 text-rose-700 border-rose-200';
        } else if (stock <= 10) {
          statusKey = 'LOW_STOCK';
          statusLabel = 'Sắp hết hàng';
          statusColor = 'bg-amber-50 text-amber-700 border-amber-200';
        }

        return {
          ...p,
          sku: pSku,
          stock,
          imeiCount,
          devices: matchedDevices,
          statusKey,
          statusLabel,
          statusColor,
        };
      })
      .filter((p) => {
        // Tìm kiếm
        const pName = p.name || p.productName || '';
        const matchSearch =
          !searchTerm.trim() ||
          pName.toLowerCase().includes(searchTerm.toLowerCase()) ||
          p.sku.toLowerCase().includes(searchTerm.toLowerCase());

        // Lọc danh mục
        const pCat = p.category || p.categoryName || '';
        const matchCategory = categoryFilter === 'ALL' || pCat === categoryFilter;

        // Lọc trạng thái tồn
        const matchStatus = stockStatusFilter === 'ALL' || p.statusKey === stockStatusFilter;

        return matchSearch && matchCategory && matchStatus;
      })
      .sort((a, b) => {
        if (sortBy === 'STOCK_DESC') return b.stock - a.stock;
        if (sortBy === 'STOCK_ASC') return a.stock - b.stock;
        if (sortBy === 'NAME_ASC') return (a.name || a.productName || '').localeCompare(b.name || b.productName || '');
        return 0;
      });
  }, [products, devices, searchTerm, categoryFilter, stockStatusFilter, sortBy]);

  // Các chỉ số KPI tổng hợp
  const totalStock = useMemo(() => {
    return products.reduce((sum, p) => sum + (Number(p.stock || p.currentStock) || 0), 0);
  }, [products]);

  const totalSkus = products.length;

  const lowStockCount = useMemo(() => {
    return products.filter((p) => (Number(p.stock || p.currentStock) || 0) <= 10).length;
  }, [products]);

  const totalImeisRegistered = devices.length;

  // Xuất file CSV (tương thích Excel tiếng Việt UTF-8 BOM)
  const handleExportCSV = () => {
    if (filteredReport.length === 0) {
      if (showAlert) showAlert('Không có dữ liệu tồn kho để xuất file!');
      return;
    }

    const headers = ['STT', 'Mã SKU', 'Tên sản phẩm', 'Danh mục', 'Tồn kho thực tế (chiếc)', 'Tình trạng', 'Mã IMEI đã nạp'];
    const rows = filteredReport.map((p, idx) => [
      idx + 1,
      `"${p.sku}"`,
      `"${(p.name || p.productName)?.replace(/"/g, '""') || ''}"`,
      `"${p.category || p.categoryName || ''}"`,
      p.stock,
      `"${p.statusLabel}"`,
      p.imeiCount,
    ]);

    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Bao_Cao_Ton_Kho_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    if (showAlert) showAlert('Đã tải xuống file CSV Báo cáo tồn kho thành công!');
  };

  // Lọc IMEI trong Modal
  const productImeisFiltered = useMemo(() => {
    if (!selectedProductForImei) return [];
    const list = selectedProductForImei.devices || [];
    if (!imeiSearch.trim()) return list;
    return list.filter((d: any) => d.imei?.toLowerCase().includes(imeiSearch.trim().toLowerCase()));
  }, [selectedProductForImei, imeiSearch]);

  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      {/* HEADER BÁO CÁO */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center space-x-3.5">
          <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-lg shadow-indigo-600/20 shrink-0">
            <Boxes className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-800">Báo Cáo Tồn Kho Hàng Hóa</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Theo dõi định mức tồn kho, quản lý mã Serial/IMEI thực tế và lên kế hoạch luân chuyển hàng hóa.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportCSV}
            className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold shadow-md shadow-emerald-600/20 transition-all flex items-center space-x-1.5 cursor-pointer active:scale-95"
            title="Tải bảng báo cáo định dạng Excel/CSV"
          >
            <Download className="w-4 h-4" />
            <span>Xuất Excel / CSV</span>
          </button>

          <button
            type="button"
            onClick={() => showAlert && showAlert('Đã gửi lệnh in Báo cáo tồn kho ra máy in văn phòng!')}
            className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold border border-slate-200 transition-all flex items-center space-x-1.5 cursor-pointer"
          >
            <FileText className="w-4 h-4 text-slate-500" />
            <span>In báo cáo</span>
          </button>

          {goTo && (
            <button
              type="button"
              onClick={() => goTo('import')}
              className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-md shadow-blue-600/20 transition-all flex items-center space-x-1.5 cursor-pointer active:scale-95"
            >
              <ArrowDownRight className="w-4 h-4" />
              <span>Lập phiếu nhập</span>
            </button>
          )}
        </div>
      </div>

      {/* 4 THẺ CHỈ SỐ KPI TỒN KHO */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Tổng thiết bị tồn kho</p>
            <h3 className="text-2xl font-bold text-slate-800 mt-1">{totalStock} chiếc</h3>
            <p className="text-[11px] text-emerald-600 font-semibold mt-1 flex items-center">
              <TrendingUp className="w-3.5 h-3.5 mr-1" /> Cập nhật tức thời
            </p>
          </div>
          <div className="w-11 h-11 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center shrink-0">
            <Package className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Mặt hàng quản lý</p>
            <h3 className="text-2xl font-bold text-slate-800 mt-1">{totalSkus} mã SKU</h3>
            <p className="text-[11px] text-indigo-600 font-semibold mt-1">
              Đầy đủ danh mục thiết bị
            </p>
          </div>
          <div className="w-11 h-11 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center shrink-0">
            <Layers className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Cảnh báo sắp hết</p>
            <h3 className={`text-2xl font-bold mt-1 ${lowStockCount > 0 ? 'text-amber-600' : 'text-slate-800'}`}>
              {lowStockCount} sản phẩm
            </h3>
            <p className="text-[11px] text-amber-600 font-semibold mt-1 flex items-center">
              <AlertTriangle className="w-3.5 h-3.5 mr-1" /> Định mức &le; 10 chiếc
            </p>
          </div>
          <div className="w-11 h-11 bg-amber-50 text-amber-600 rounded-2xl flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Định danh IMEI / Serial</p>
            <h3 className="text-2xl font-bold text-slate-800 mt-1">{totalImeisRegistered} máy</h3>
            <p className="text-[11px] text-cyan-600 font-semibold mt-1 flex items-center">
              <ScanBarcode className="w-3.5 h-3.5 mr-1" /> Đã nạp mã vào kho
            </p>
          </div>
          <div className="w-11 h-11 bg-cyan-50 text-cyan-600 rounded-2xl flex items-center justify-center shrink-0">
            <ScanBarcode className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* THANH TÌM KIẾM & BỘ LỌC */}
      <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 flex flex-col md:flex-row items-stretch md:items-center gap-3">
        {/* Tìm kiếm */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Tìm theo mã SKU, tên sản phẩm..."
            className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:bg-white focus:border-indigo-500 outline-none transition"
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              className="absolute right-3 top-3 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Lọc danh mục */}
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="border border-slate-200 rounded-xl px-3 py-2.5 text-xs bg-slate-50 text-slate-700 font-semibold outline-none focus:bg-white focus:border-indigo-500 cursor-pointer"
        >
          <option value="ALL">📦 Tất cả danh mục</option>
          <option value="Smartphone">📱 Smartphone</option>
          <option value="Laptop / MacBook">💻 Laptop / MacBook</option>
          <option value="Ổ cứng (SSD / HDD)">💾 Ổ cứng (SSD / HDD)</option>
          <option value="Card màn hình (VGA)">🎮 Card VGA (GPU)</option>
          <option value="Thiết bị khác (Smartwatch, Router...)">⌚ Thiết bị khác</option>
        </select>

        {/* Lọc trạng thái tồn */}
        <select
          value={stockStatusFilter}
          onChange={(e) => setStockStatusFilter(e.target.value)}
          className="border border-slate-200 rounded-xl px-3 py-2.5 text-xs bg-slate-50 text-slate-700 font-semibold outline-none focus:bg-white focus:border-indigo-500 cursor-pointer"
        >
          <option value="ALL">📊 Tất cả mức tồn</option>
          <option value="IN_STOCK">🟢 Còn hàng an toàn (&gt; 10)</option>
          <option value="LOW_STOCK">🟡 Cảnh báo sắp hết (&le; 10)</option>
          <option value="OUT_OF_STOCK">🔴 Hết hàng (0 chiếc)</option>
        </select>

        {/* Sắp xếp */}
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          className="border border-slate-200 rounded-xl px-3 py-2.5 text-xs bg-slate-50 text-slate-700 font-semibold outline-none focus:bg-white focus:border-indigo-500 cursor-pointer"
        >
          <option value="STOCK_DESC">⬇ Tồn kho: Nhiều &rarr; Ít</option>
          <option value="STOCK_ASC">⬆ Tồn kho: Ít &rarr; Nhiều</option>
          <option value="NAME_ASC">🔤 Tên sản phẩm A &rarr; Z</option>
        </select>
      </div>

      {/* BẢNG BÁO CÁO TỒN KHO CHI TIẾT */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
          <div>
            <h3 className="font-bold text-slate-800 text-sm uppercase tracking-wider">
              Bảng Chi Tiết Tồn Kho Theo Từng Mã Hàng
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Hiển thị <b>{filteredReport.length}</b> / {products.length} sản phẩm
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead className="bg-slate-50 text-slate-600 text-xs uppercase font-bold tracking-wider">
              <tr>
                <th className="p-4 w-12 text-center">STT</th>
                <th className="p-4">Mã SKU</th>
                <th className="p-4">Tên sản phẩm &amp; Cấu hình</th>
                <th className="p-4">Danh mục</th>
                <th className="p-4 text-center">Tồn kho thực tế</th>
                <th className="p-4 text-center">Định mức tồn</th>
                <th className="p-4 text-center">Mã IMEI trong kho</th>
                <th className="p-4 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs">
              {filteredReport.map((p, idx) => (
                <tr key={p.sku} className="hover:bg-slate-50/80 transition-colors">
                  <td className="p-4 text-center text-slate-400 font-mono font-medium">{idx + 1}</td>
                  <td className="p-4 font-mono font-bold text-blue-600">{p.sku}</td>
                  <td className="p-4">
                    <p className="font-bold text-slate-800 text-xs">{p.name || p.productName}</p>
                    <div className="flex items-center space-x-2 text-[11px] text-slate-400 mt-0.5">
                      {(p as any).storage && <span>Dung lượng: {(p as any).storage}</span>}
                      {(p as any).color && <span>• Màu: {(p as any).color}</span>}
                    </div>
                  </td>
                  <td className="p-4">
                    <span className="text-[10px] uppercase font-bold tracking-wider text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
                      {p.category || p.categoryName}
                    </span>
                  </td>
                  <td className="p-4 text-center">
                    <span className="text-sm font-bold font-mono text-slate-800">
                      {p.stock}
                    </span>
                    <span className="text-[11px] text-slate-400 ml-1">chiếc</span>
                  </td>
                  <td className="p-4 text-center">
                    <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${p.statusColor}`}>
                      {p.statusLabel}
                    </span>
                  </td>
                  <td className="p-4 text-center">
                    {p.imeiCount > 0 ? (
                      <button
                        type="button"
                        onClick={() => setSelectedProductForImei(p)}
                        className="inline-flex items-center space-x-1 px-2.5 py-1 bg-cyan-50 hover:bg-cyan-100 text-cyan-800 border border-cyan-200 rounded-lg text-xs font-bold transition cursor-pointer"
                        title="Bấm để xem danh sách mã IMEI đã nạp"
                      >
                        <ScanBarcode className="w-3.5 h-3.5 text-cyan-600" />
                        <span>{p.imeiCount} mã</span>
                      </button>
                    ) : (
                      <span className="text-slate-400 italic text-[11px]">Chưa nạp</span>
                    )}
                  </td>
                  <td className="p-4 text-right">
                    <div className="inline-flex items-center space-x-1.5">
                      {goTo && (
                        <button
                          type="button"
                          onClick={() => goTo('import')}
                          className="px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-lg text-xs font-semibold transition cursor-pointer flex items-center space-x-1"
                          title="Lập phiếu nhập thêm mặt hàng này"
                        >
                          <ArrowDownRight className="w-3.5 h-3.5" />
                          <span>Nhập thêm</span>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}

              {filteredReport.length === 0 && (
                <tr>
                  <td colSpan={8} className="p-12 text-center text-slate-400">
                    <Boxes className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                    <p className="font-semibold text-slate-600">Không tìm thấy sản phẩm nào phù hợp với bộ lọc!</p>
                    <p className="text-xs text-slate-400 mt-1">Hãy thử xóa từ khóa tìm kiếm hoặc đổi danh mục bộ lọc.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL: XEM DANH SÁCH MÃ IMEI/SERIAL CỦA MẶT HÀNG */}
      {selectedProductForImei && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full shadow-2xl border border-slate-200 p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150 max-h-[85vh] flex flex-col">
            <div className="flex justify-between items-start border-b border-slate-100 pb-3">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-xl bg-cyan-600 text-white flex items-center justify-center shadow-md shadow-cyan-600/20">
                  <ScanBarcode className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-800 text-base">Danh Sách Mã Serial / IMEI</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Sản phẩm: <b className="text-slate-800">{selectedProductForImei.name || selectedProductForImei.productName}</b> ({selectedProductForImei.sku})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedProductForImei(null);
                  setImeiSearch('');
                }}
                className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-rose-100 hover:text-rose-600 text-slate-500 flex items-center justify-center cursor-pointer transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Ô tìm IMEI trong Modal */}
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
              <input
                type="text"
                value={imeiSearch}
                onChange={(e) => setImeiSearch(e.target.value)}
                placeholder="Tìm nhanh mã IMEI / Serial trong danh sách này..."
                className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:bg-white focus:border-cyan-500"
              />
            </div>

            {/* Danh sách IMEI */}
            <div className="flex-1 overflow-y-auto space-y-2 pr-1 max-h-80">
              {productImeisFiltered.map((d: any, index: number) => (
                <div
                  key={d.id || d.imei || index}
                  className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex justify-between items-center text-xs"
                >
                  <div className="flex items-center space-x-2">
                    <span className="w-6 text-center text-slate-400 font-mono">{index + 1}</span>
                    <span className="font-mono font-bold text-slate-800 text-sm tracking-wide">
                      {d.imei}
                    </span>
                  </div>
                  <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded-full border border-emerald-300">
                    Trong kho
                  </span>
                </div>
              ))}

              {productImeisFiltered.length === 0 && (
                <div className="p-8 text-center text-slate-400 text-xs">
                  Không tìm thấy mã IMEI nào phù hợp.
                </div>
              )}
            </div>

            <div className="border-t border-slate-100 pt-3 flex justify-between items-center text-xs text-slate-500">
              <span>Tổng số mã: <b>{selectedProductForImei.imeiCount}</b> máy</span>
              <button
                type="button"
                onClick={() => {
                  setSelectedProductForImei(null);
                  setImeiSearch('');
                }}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold cursor-pointer transition"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
