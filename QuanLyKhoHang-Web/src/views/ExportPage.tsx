import React, { useState, useMemo } from 'react';
import {
  ArrowUpRight,
  Plus,
  Trash2,
  Save,
  FileText,
  User as UserIcon,
  Check,
  Lock,
  ScanBarcode,
  Sparkles,
  Eye,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { Product, DeviceItem, Receipt, User } from '../types';

interface ExportPageProps {
  products?: Product[];
  devices?: DeviceItem[];
  approvals?: Receipt[];
  onSaveReceipt?: (receiptInfo: any) => Promise<void> | void;
  showAlert?: (msg: string) => void;
  isMonthLocked?: boolean;
  goTo?: (tab: string) => void;
  currentUser?: User | null;
}

interface ExportItem {
  imei: string;
  sku: string;
  productName: string;
}

export default function ExportPage({
  products = [],
  devices = [],
  approvals = [],
  onSaveReceipt,
  showAlert,
  isMonthLocked = false,
}: ExportPageProps) {
  const [subTab, setSubTab] = useState<'create' | 'history'>('create');

  // Form Lập phiếu xuất
  const [customerName, setCustomerName] = useState<string>('Khách hàng lẻ / Showroom');
  const [customerPhone, setCustomerPhone] = useState<string>('0909 888 999');
  const [exportReason, setExportReason] = useState<string>('Xuất bán cho khách hàng');
  const [selectedSku, setSelectedSku] = useState<string>(
    products.find((p) => (Number(p.stock || p.currentStock) || 0) > 0)?.sku || products[0]?.sku || ''
  );
  const [imeiInput, setImeiInput] = useState<string>('');

  // Danh sách máy được chọn xuất trong phiếu hiện tại: [{ imei, sku, productName }]
  const [selectedExportItems, setSelectedExportItems] = useState<ExportItem[]>([]);
  const [expandedTicketId, setExpandedTicketId] = useState<string | number | null>(null);

  const selectedProduct = useMemo(() => {
    return products.find((p) => (p.sku || p.productCode) === selectedSku) || products[0];
  }, [products, selectedSku]);

  // Các mã IMEI đang có sẵn trong kho (status === 'Trong kho') của SKU được chọn
  const availableInStockImeis = useMemo(() => {
    if (!selectedSku) return [];
    return devices.filter(
      (d) =>
        (d.productCode || (d as any).sku) === selectedSku &&
        (d.status || 'Trong kho') === 'Trong kho' &&
        !selectedExportItems.some((sel) => sel.imei === d.imei)
    );
  }, [devices, selectedSku, selectedExportItems]);

  // Lọc danh sách các phiếu Xuất kho (#PXK) từ approvals
  const exportTickets = useMemo(() => {
    return approvals.filter((a) => a.type === 'Xuất kho' || a.receiptType === 'XUAT_KHO' || String(a.id).startsWith('#PXK'));
  }, [approvals]);

  // Thêm mã IMEI vào danh sách xuất
  const handleAddImeiToExport = (targetImei?: string) => {
    const code = (targetImei || imeiInput).trim().toUpperCase().replace(/\s+/g, '');
    if (!code) {
      if (showAlert) showAlert('Vui lòng chọn hoặc nhập mã Serial / IMEI cần xuất!');
      return;
    }

    // Kiểm tra xem IMEI này có đang tồn kho không
    const inStockDevice = devices.find(
      (d) =>
        d.imei === code &&
        (d.productCode || (d as any).sku) === selectedSku &&
        (d.status || 'Trong kho') === 'Trong kho'
    );

    if (!inStockDevice) {
      if (showAlert)
        showAlert(
          `Mã ${code} không tồn tại hoặc không ở trạng thái "Trong kho" của sản phẩm "${selectedProduct?.name || selectedProduct?.productName}"!`
        );
      return;
    }

    if (selectedExportItems.some((it) => it.imei === code)) {
      if (showAlert) showAlert(`Mã ${code} đã được chọn vào phiếu xuất này!`);
      return;
    }

    setSelectedExportItems((prev) => [
      ...prev,
      {
        imei: code,
        sku: selectedProduct?.sku || selectedProduct?.productCode || selectedSku,
        productName: selectedProduct?.name || selectedProduct?.productName || selectedSku,
      },
    ]);

    setImeiInput('');
    if (showAlert) showAlert(`Đã thêm máy mã ${code} vào danh sách xuất!`);
  };

  // Bỏ máy khỏi danh sách xuất
  const handleRemoveItem = (code: string) => {
    setSelectedExportItems((prev) => prev.filter((it) => it.imei !== code));
    if (showAlert) showAlert(`Đã bỏ mã ${code} khỏi phiếu xuất.`);
  };

  // Gửi phiếu xuất sang Quản lý duyệt
  const handleSubmitExportReceipt = () => {
    if (isMonthLocked) {
      if (showAlert) showAlert('Kỳ tháng hiện tại đang bị KHÓA SỔ! Không thể tạo phiếu xuất.');
      return;
    }

    if (selectedExportItems.length === 0) {
      if (showAlert) showAlert('Phiếu xuất chưa có thiết bị nào. Hãy chọn mã IMEI trước khi gửi duyệt!');
      return;
    }

    if (onSaveReceipt) {
      onSaveReceipt({
        type: 'export',
        supplierName: `${customerName} (${exportReason})`,
        selectedDevices: selectedExportItems,
      });

      setSelectedExportItems([]);
      setImeiInput('');
    } else if (showAlert) {
      showAlert('Đã lưu và gửi phiếu xuất chờ Quản lý kho phê duyệt!');
    }
  };

  return (
    <div className="space-y-6">
      {/* Banner cảnh báo Khóa sổ tháng */}
      {isMonthLocked && (
        <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 flex items-center space-x-3 text-amber-900 shadow-sm">
          <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-700 flex items-center justify-center shrink-0">
            <Lock className="w-5 h-5" />
          </div>
          <div className="text-xs">
            <p className="font-bold text-sm text-amber-900">Kỳ tháng hiện tại đang ở trạng thái KHÓA SỔ</p>
            <p className="text-amber-700 mt-0.5">
              Hệ thống tạm khóa việc lập và duyệt phiếu xuất mới để bảo toàn số liệu kế toán.
            </p>
          </div>
        </div>
      )}

      {/* Header trang Xuất kho */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center space-x-2.5">
            <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-md shadow-blue-500/20">
              <ArrowUpRight className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-800">Quản Lý &amp; Lập Phiếu Xuất Kho</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Khai báo thông tin khách hàng và lựa chọn các thiết bị Serial / IMEI có sẵn trong kho để xuất.
              </p>
            </div>
          </div>
        </div>

        {/* Tab chuyển đổi: Lập phiếu mới vs Lịch sử phiếu xuất */}
        <div className="flex bg-slate-100 p-1.5 rounded-xl border border-slate-200 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setSubTab('create')}
            className={`px-3.5 py-1.5 rounded-lg transition-all cursor-pointer ${
              subTab === 'create'
                ? 'bg-white text-blue-700 shadow-sm font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            📝 Lập phiếu xuất mới {selectedExportItems.length > 0 && `(${selectedExportItems.length})`}
          </button>
          <button
            type="button"
            onClick={() => setSubTab('history')}
            className={`px-3.5 py-1.5 rounded-lg transition-all cursor-pointer ${
              subTab === 'history'
                ? 'bg-white text-blue-700 shadow-sm font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            📋 Lịch sử phiếu xuất ({exportTickets.length})
          </button>
        </div>
      </div>

      {/* NỘI DUNG 1: LẬP PHIẾU XUẤT MỚI */}
      {subTab === 'create' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* CỘT TRÁI (5 cols): KHÁCH HÀNG & CHỌN IMEI TỒN KHO */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 space-y-4">
              <h3 className="font-bold text-slate-800 text-xs uppercase tracking-wider flex items-center justify-between border-b border-slate-100 pb-3">
                <span className="flex items-center space-x-1.5">
                  <UserIcon className="w-4 h-4 text-blue-600" />
                  <span>1. Khách hàng / Đơn vị tiếp nhận</span>
                </span>
                <span className="text-[11px] font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                  - Giảm tồn kho
                </span>
              </h3>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Đơn vị nhận / Khách hàng *
                </label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="VD: Cửa hàng Chi nhánh 1, Khách hàng Nguyễn Văn A..."
                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Số điện thoại</label>
                  <input
                    type="text"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="09xx..."
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Lý do xuất kho</label>
                  <select
                    value={exportReason}
                    onChange={(e) => setExportReason(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-xl px-2.5 py-2 text-xs font-medium text-slate-800 outline-none focus:border-blue-500 cursor-pointer"
                  >
                    <option value="Xuất bán lẻ cho khách">Xuất bán lẻ cho khách</option>
                    <option value="Xuất sỉ cho đại lý">Xuất sỉ cho đại lý</option>
                    <option value="Điều chuyển nội bộ showroom">Điều chuyển nội bộ</option>
                    <option value="Xuất bảo hành / Đổi trả">Xuất bảo hành / Đổi trả</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Chọn thiết bị & chọn IMEI từ kho */}
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 space-y-4">
              <h3 className="font-bold text-slate-800 text-xs uppercase tracking-wider flex items-center space-x-1.5 border-b border-slate-100 pb-3">
                <ScanBarcode className="w-4 h-4 text-blue-600" />
                <span>2. Chọn sản phẩm &amp; Quét/Chọn mã IMEI tồn kho</span>
              </h3>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Sản phẩm cần xuất *</label>
                <select
                  value={selectedSku}
                  onChange={(e) => setSelectedSku(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-semibold text-slate-800 outline-none focus:border-blue-500 cursor-pointer"
                >
                  {products.map((p) => {
                    const currentStock = Number(p.stock || p.currentStock) || 0;
                    const pSku = p.sku || p.productCode || '';
                    return (
                      <option key={pSku} value={pSku} disabled={currentStock <= 0}>
                        {p.name || p.productName} {currentStock > 0 ? `(Tồn kho: ${currentStock} máy)` : '(HẾT HÀNG)'}
                      </option>
                    );
                  })}
                </select>
              </div>

              {/* Danh sách IMEI sẵn sàng xuất (Có trong kho) */}
              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <label className="text-xs font-bold text-slate-700">
                    Mã IMEI sẵn sàng xuất trong kho ({availableInStockImeis.length} máy):
                  </label>
                  <span className="text-[11px] text-blue-600 font-semibold">Nhấn mã để chọn nhanh</span>
                </div>

                <div className="max-h-36 overflow-y-auto p-2 bg-slate-50 border border-slate-200 rounded-xl flex flex-wrap gap-1.5">
                  {availableInStockImeis.map((dev) => (
                    <button
                      key={dev.imei}
                      type="button"
                      onClick={() => handleAddImeiToExport(dev.imei)}
                      className="font-mono text-xs font-bold bg-white hover:bg-blue-600 hover:text-white text-blue-700 border border-blue-200 px-2.5 py-1 rounded-lg transition shadow-2xs flex items-center space-x-1 cursor-pointer"
                      title="Bấm để đưa máy này vào phiếu xuất"
                    >
                      <span>+ {dev.imei}</span>
                    </button>
                  ))}
                  {availableInStockImeis.length === 0 && (
                    <p className="text-xs text-slate-400 p-2 text-center w-full">
                      Không còn mã IMEI nào khả dụng trong kho cho sản phẩm này.
                    </p>
                  )}
                </div>
              </div>

              {/* Ô nhập/quét tay mã IMEI */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleAddImeiToExport();
                }}
                className="space-y-2 pt-2 border-t border-slate-100"
              >
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={imeiInput}
                    onChange={(e) => setImeiInput(e.target.value.replace(/\s+/g, ''))}
                    placeholder="Hoặc quét mã Barcode/IMEI để xuất..."
                    className="flex-1 bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-mono text-blue-700 font-bold outline-none focus:border-blue-500"
                  />
                  <button
                    type="submit"
                    className="px-4 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs transition shadow-md shadow-blue-600/20 flex items-center justify-center space-x-1 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Chọn</span>
                  </button>
                </div>
              </form>
            </div>
          </div>

          {/* CỘT PHẢI (7 cols): DANH SÁCH MÁY TRONG PHIẾU XUẤT */}
          <div className="lg:col-span-7">
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col justify-between h-full space-y-4">
              <div>
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 border-b border-slate-100 pb-4">
                  <div>
                    <h3 className="font-bold text-slate-800 text-sm uppercase tracking-wider">
                      Danh sách thiết bị xuất kho
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Tổng số lượng: <b className="text-blue-600 text-sm">{selectedExportItems.length} máy</b>
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => showAlert && showAlert('Đã xuất phiếu xuất kho PDF!')}
                      className="px-3 py-2 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-xl text-xs font-semibold transition cursor-pointer flex items-center space-x-1"
                    >
                      <FileText className="w-3.5 h-3.5 text-slate-500" />
                      <span>In phiếu</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleSubmitExportReceipt}
                      disabled={isMonthLocked || selectedExportItems.length === 0}
                      className={`px-4 py-2 font-bold rounded-xl text-xs transition shadow-md flex items-center space-x-1.5 cursor-pointer ${
                        isMonthLocked || selectedExportItems.length === 0
                          ? 'bg-slate-200 text-slate-400 cursor-not-allowed shadow-none'
                          : 'bg-blue-600 hover:bg-blue-700 text-white shadow-blue-600/20'
                      }`}
                    >
                      <Save className="w-4 h-4" />
                      <span>Lưu &amp; Gửi Quản lý duyệt</span>
                    </button>
                  </div>
                </div>

                {/* Bảng danh sách mã IMEI đã chọn xuất */}
                <div className="overflow-x-auto mt-4">
                  <table className="w-full text-left text-sm border-collapse">
                    <thead className="bg-slate-50 text-slate-500 text-xs uppercase font-semibold">
                      <tr>
                        <th className="p-3 w-10">STT</th>
                        <th className="p-3">Sản phẩm &amp; SKU</th>
                        <th className="p-3">Mã IMEI / Serial xuất</th>
                        <th className="p-3 text-right">Xóa</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {selectedExportItems.map((item, idx) => (
                        <tr key={item.imei} className="hover:bg-slate-50/70">
                          <td className="p-3 text-xs text-slate-400 font-mono">{idx + 1}</td>
                          <td className="p-3">
                            <p className="font-bold text-slate-800 text-xs">{item.productName}</p>
                            <p className="text-[11px] font-mono text-slate-400 mt-0.5">{item.sku}</p>
                          </td>
                          <td className="p-3 font-mono font-bold text-xs text-blue-700 tracking-wider">
                            {item.imei}
                          </td>
                          <td className="p-3 text-right">
                            <button
                              type="button"
                              onClick={() => handleRemoveItem(item.imei)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                              title="Bỏ máy này khỏi danh sách xuất"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                      {selectedExportItems.length === 0 && (
                        <tr>
                          <td colSpan={4} className="p-10 text-center text-slate-400 text-xs">
                            Chưa có thiết bị nào được chọn. Hãy bấm chọn mã IMEI khả dụng ở cột bên trái.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {selectedExportItems.length > 0 && (
                <div className="border-t border-slate-100 pt-3 flex justify-between items-center text-xs text-slate-500">
                  <span>
                    Đã chuẩn bị <b>{selectedExportItems.length}</b> thiết bị xuất kho.
                  </span>
                  <span className="font-bold text-blue-600 flex items-center">
                    <Check className="w-4 h-4 mr-1" /> Tồn kho sẽ GIẢM -{selectedExportItems.length} sau khi duyệt
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* NỘI DUNG 2: LỊCH SỬ CÁC PHIẾU XUẤT KHO */}
      {subTab === 'history' && (
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="font-bold text-slate-800 text-base">Danh Sách Phiếu Xuất Kho</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Theo dõi tiến độ ký duyệt xuất kho cho khách hàng và điều chuyển showroom.
              </p>
            </div>
            <button
              onClick={() => setSubTab('create')}
              className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition shadow-sm flex items-center space-x-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Tạo phiếu xuất mới</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead className="bg-slate-50 text-slate-500 text-xs uppercase font-semibold">
                <tr>
                  <th className="p-3.5">Mã phiếu &amp; Thời gian</th>
                  <th className="p-3.5">Người tạo</th>
                  <th className="p-3.5">Khách hàng / Quy mô</th>
                  <th className="p-3.5">Trạng thái duyệt</th>
                  <th className="p-3.5">Tác động tồn kho</th>
                  <th className="p-3.5 text-right">Chi tiết</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {exportTickets.map((t) => {
                  const isExpanded = expandedTicketId === t.id;
                  const totalImeis = (t.items || t.details || []).reduce(
                    (sum, it: any) => sum + (it.imeis?.length || it.qty || it.quantity || 1),
                    0
                  );

                  return (
                    <React.Fragment key={String(t.id)}>
                      <tr className="hover:bg-slate-50/70 transition-colors">
                        <td className="p-3.5">
                          <p className="font-mono font-bold text-blue-700">{String(t.id)}</p>
                          <p className="text-[11px] text-slate-400 mt-0.5">{t.createdAt || '24/10/2026'}</p>
                        </td>
                        <td className="p-3.5 text-xs text-slate-700 font-medium">{t.creator || t.createdByName}</td>
                        <td className="p-3.5">
                          <p className="font-semibold text-slate-800 text-xs">{t.summary || t.notes}</p>
                          <p className="text-[11px] text-slate-400 mt-0.5">
                            {(t.items || t.details)?.length || 1} dòng sản phẩm • {totalImeis} máy
                          </p>
                        </td>
                        <td className="p-3.5">
                          <span
                            className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-xs font-semibold ${
                              t.status === 'Chờ duyệt' || t.status === 'CHO_DUYET'
                                ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                : t.status === 'Đã duyệt' || t.status === 'Đã xuất kho' || t.status === 'DA_DUYET'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-rose-50 text-rose-700 border border-rose-200'
                            }`}
                          >
                            {(t.status === 'Chờ duyệt' || t.status === 'CHO_DUYET') && <span>⏳ Chờ QL duyệt</span>}
                            {(t.status === 'Đã duyệt' || t.status === 'Đã xuất kho' || t.status === 'DA_DUYET') && (
                              <>
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                <span>Đã duyệt xuất</span>
                              </>
                            )}
                            {t.status === 'Từ chối' && (
                              <>
                                <XCircle className="w-3.5 h-3.5 text-rose-600" />
                                <span>Từ chối</span>
                              </>
                            )}
                          </span>
                        </td>
                        <td className="p-3.5">
                          <span
                            className={`text-xs font-bold px-2 py-0.5 rounded border ${
                              t.status === 'Đã duyệt' || t.status === 'Đã xuất kho' || t.status === 'DA_DUYET'
                                ? 'bg-blue-50 text-blue-700 border-blue-200'
                                : 'bg-slate-100 text-slate-500 border-slate-200'
                            }`}
                          >
                            {t.status === 'Đã duyệt' || t.status === 'Đã xuất kho' || t.status === 'DA_DUYET' ? `-${totalImeis} Tồn kho (Đã trừ)` : `-${totalImeis} (Chưa trừ)`}
                          </span>
                        </td>
                        <td className="p-3.5 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedTicketId(isExpanded ? null : t.id)
                            }
                            className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition inline-flex items-center space-x-1 text-xs font-semibold cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>{isExpanded ? 'Đóng' : 'Xem IMEI'}</span>
                          </button>
                        </td>
                      </tr>

                      {/* Vùng mở rộng xem chi tiết các IMEI trong phiếu xuất */}
                      {isExpanded && (t.items || t.details) && (t.items || t.details)!.length > 0 && (
                        <tr className="bg-slate-50/80">
                          <td colSpan={6} className="p-4 pl-10 border-b border-slate-200">
                            <div className="bg-white rounded-xl p-3 border border-slate-200 space-y-2">
                              <p className="text-xs font-bold text-slate-700 flex items-center space-x-1">
                                <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                                <span>Danh sách mã Serial / IMEI thuộc phiếu xuất {String(t.id)}:</span>
                              </p>
                              <div className="space-y-2 text-xs">
                                {(t.items || t.details)!.map((it: any, idx: number) => (
                                  <div
                                    key={idx}
                                    className="bg-slate-50 p-2.5 rounded-lg border border-slate-200 flex flex-col sm:flex-row justify-between sm:items-center gap-2"
                                  >
                                    <div>
                                      <span className="font-bold text-slate-800">{it.name || it.productName || it.sku}</span>
                                      <span className="text-slate-400 font-mono ml-2">({it.sku || it.productCode})</span>
                                      <span className="ml-2 font-semibold text-blue-700">
                                        SL: {it.qty || it.quantity || it.imeis?.length || 1} chiếc
                                      </span>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <span className="text-slate-500 text-[11px]">Mã IMEI xuất:</span>
                                      {(it.imeis || it.imeiSerials || []).map((code: string) => (
                                        <span
                                          key={code}
                                          className="font-mono text-[11px] font-bold bg-white text-blue-700 border border-blue-200 px-2 py-0.5 rounded shadow-2xs"
                                        >
                                          {code}
                                        </span>
                                      ))}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
                {exportTickets.length === 0 && (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-slate-400 text-xs">
                      Chưa có phiếu xuất kho nào. Hãy bấm "Tạo phiếu xuất mới" để bắt đầu.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
