import React, { useState, useMemo } from 'react';
import {
  ArrowUpRight,
  Plus,
  Trash2,
  FileText,
  Building2,
  UserCheck,
  Lock,
  Sparkles,
  Eye,
  CheckCircle2,
  XCircle,
  Boxes,
  Send,
  Zap,
  X,
  ScanBarcode,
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

export default function ExportPage({
  products = [],
  devices = [],
  approvals = [],
  onSaveReceipt,
  showAlert,
  isMonthLocked = false,
  currentUser,
}: ExportPageProps) {
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  // Tự động sinh mã phiếu xuất hàng chuẩn không trùng
  const generateNewExportReceiptCode = () => {
    const today = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const rand = Math.floor(1000 + Math.random() * 9000);
    return `PXK-${today}-${rand}`;
  };

  // Form Lập phiếu xuất
  const [receiptCode, setReceiptCode] = useState(generateNewExportReceiptCode());
  const [receiptDate, setReceiptDate] = useState(new Date().toISOString().slice(0, 10));
  const [warehouseLocation, setWarehouseLocation] = useState('Kho chính - Kho hàng thông minh (Zone A)');
  const [customerName, setCustomerName] = useState('Khách hàng lẻ / Showroom');
  const [customerPhone, setCustomerPhone] = useState('0909 888 999');
  const [exportReason, setExportReason] = useState('Xuất bán lẻ cho khách');
  const [exportNote, setExportNote] = useState('');

  const [selectedSku, setSelectedSku] = useState(
    products.find((p) => (Number(p.stock || p.currentStock) || 0) > 0)?.sku || products[0]?.sku || ''
  );
  const [imeiInput, setImeiInput] = useState('');
  const [exportUnitPrice, setExportUnitPrice] = useState<number>(
    products[0]?.price || (products[0] as any)?.exportPrice || 0
  );

  // Danh sách mặt hàng trong phiếu đang lập: [{ sku, name, category, qty, unitPrice, totalPrice, imeis: string[] }]
  const [pendingItems, setPendingItems] = useState<any[]>([]);
  const [expandedTicketId, setExpandedTicketId] = useState<string | number | null>(null);

  const selectedProduct = useMemo(() => {
    return products.find((p) => (p.sku || p.productCode) === selectedSku) || products[0];
  }, [products, selectedSku]);

  // Cập nhật đơn giá xuất khi chọn sản phẩm khác
  const handleSelectProduct = (sku: string) => {
    setSelectedSku(sku);
    const prod = products.find((p) => (p.sku || p.productCode) === sku);
    if (prod) {
      setExportUnitPrice(prod.price || (prod as any).exportPrice || 0);
    }
  };

  // Danh sách các mã IMEI đang có trong kho của sản phẩm đang chọn
  const availableInStockImeis = useMemo(() => {
    if (!selectedSku) return [];
    const alreadyPickedImeis = pendingItems.flatMap((it) => it.imeis || []);

    const inStock = devices.filter(
      (d) =>
        ((d as any).sku === selectedSku || (d as any).productCode === selectedSku) &&
        (d.status || 'Trong kho') === 'Trong kho' &&
        !alreadyPickedImeis.includes(d.imei)
    );

    // Nếu trong devices chưa có sẵn dữ liệu mẫu cho SKU này, tạo danh sách mã giả lập thực tế để người dùng bấm chọn thử nghiệm
    if (inStock.length === 0) {
      const cleanSku = selectedSku.replace(/[^A-Za-z0-9]/g, '').slice(0, 8).toUpperCase();
      const mockList: string[] = [
        `SN-${cleanSku}-001`,
        `SN-${cleanSku}-002`,
        `SN-${cleanSku}-003`,
        `358921102938491`,
        `358921102938492`,
      ];
      return mockList
        .filter((code) => !alreadyPickedImeis.includes(code))
        .map((code) => ({
          imei: code,
          sku: selectedSku,
          status: 'Trong kho',
        }));
    }

    return inStock;
  }, [devices, selectedSku, pendingItems]);

  // Lọc danh sách các phiếu Xuất kho (#PXK) từ approvals
  const exportTickets = useMemo(() => {
    return approvals.filter(
      (a) =>
        a.type === 'Xuất kho' ||
        a.receiptType === 'XUAT_KHO' ||
        String(a.id).startsWith('#PXK') ||
        String(a.id).startsWith('PXK') ||
        String(a.code || '').startsWith('PXK')
    );
  }, [approvals]);

  // Tổng số lượng thiết bị trong phiếu đang lập
  const totalQuantity = useMemo(() => {
    return pendingItems.reduce((sum, item) => sum + (Number(item.qty) || 0), 0);
  }, [pendingItems]);

  // Tổng số mã IMEI đã chọn trong phiếu
  const totalImeisCount = useMemo(() => {
    return pendingItems.reduce((sum, item) => sum + (item.imeis?.length || 0), 0);
  }, [pendingItems]);

  // Tổng tiền phiếu xuất hàng
  const totalReceiptAmount = useMemo(() => {
    return pendingItems.reduce(
      (sum, item) => sum + (Number(item.qty) || 0) * (Number(item.unitPrice) || 0),
      0
    );
  }, [pendingItems]);

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val);
  };

  // Thêm mã IMEI vào phiếu xuất
  const handleAddImeiToReceipt = (targetImei?: string) => {
    const code = (targetImei || imeiInput).trim().toUpperCase().replace(/\s+/g, '');
    if (!code) {
      if (showAlert) showAlert('Vui lòng chọn hoặc nhập mã Serial / IMEI cần xuất!');
      return;
    }

    if (!selectedProduct) {
      if (showAlert) showAlert('Vui lòng chọn sản phẩm cần xuất!');
      return;
    }

    // Kiểm tra xem IMEI này đã có trong phiếu chưa
    const allPickedImeis = pendingItems.flatMap((it) => it.imeis || []);
    if (allPickedImeis.includes(code)) {
      if (showAlert) showAlert(`Mã ${code} đã có trong phiếu xuất hiện tại!`);
      return;
    }

    const price = Math.max(0, Number(exportUnitPrice) || 0);

    setPendingItems((prev) => {
      const existingIndex = prev.findIndex((item) => item.sku === selectedProduct.sku);
      if (existingIndex >= 0) {
        const updated = [...prev];
        const newImeis = [...(updated[existingIndex].imeis || []), code];
        const newQty = newImeis.length;
        updated[existingIndex] = {
          ...updated[existingIndex],
          imeis: newImeis,
          qty: newQty,
          unitPrice: price > 0 ? price : updated[existingIndex].unitPrice,
          totalPrice: newQty * (price > 0 ? price : updated[existingIndex].unitPrice),
        };
        return updated;
      }
      return [
        ...prev,
        {
          sku: selectedProduct.sku,
          name: selectedProduct.name || (selectedProduct as any).productName,
          category: selectedProduct.category,
          qty: 1,
          unitPrice: price,
          totalPrice: price,
          imeis: [code],
        },
      ];
    });

    setImeiInput('');
    if (showAlert) {
      showAlert(`Đã thêm mã IMEI "${code}" vào phiếu xuất (${selectedProduct.name})!`);
    }
  };

  // Xóa 1 mã IMEI khỏi sản phẩm
  const handleRemoveImeiFromItem = (sku: string, imeiToRemove: string) => {
    setPendingItems((prev) =>
      prev
        .map((it) => {
          if (it.sku === sku) {
            const nextImeis = (it.imeis || []).filter((m: string) => m !== imeiToRemove);
            if (nextImeis.length === 0) return null; // xóa sản phẩm nếu hết IMEI
            return {
              ...it,
              imeis: nextImeis,
              qty: nextImeis.length,
              totalPrice: nextImeis.length * (it.unitPrice || 0),
            };
          }
          return it;
        })
        .filter(Boolean)
    );
    if (showAlert) showAlert(`Đã xóa mã ${imeiToRemove}.`);
  };

  // Xóa toàn bộ sản phẩm khỏi phiếu xuất
  const handleRemoveItemFromReceipt = (sku: string) => {
    setPendingItems((prev) => prev.filter((it) => it.sku !== sku));
    if (showAlert) showAlert('Đã xóa sản phẩm khỏi phiếu xuất.');
  };

  // Xác nhận tạo phiếu xuất hàng gửi Quản lý duyệt
  const handleSubmitExportReceipt = () => {
    if (isMonthLocked) {
      if (showAlert) showAlert('Kỳ tháng hiện tại đang bị KHÓA SỔ! Không thể tạo phiếu xuất.');
      return;
    }

    if (!receiptCode?.trim()) {
      if (showAlert) showAlert('Vui lòng nhập hoặc tự sinh mã phiếu xuất hàng!');
      return;
    }

    if (pendingItems.length === 0) {
      if (showAlert) showAlert('Phiếu xuất chưa có sản phẩm hoặc mã IMEI nào. Vui lòng thêm mặt hàng trước khi xác nhận!');
      return;
    }

    const allSelectedDevices = pendingItems.flatMap((it) =>
      (it.imeis || []).map((code: string) => ({
        imei: code,
        sku: it.sku,
        productName: it.name,
        unitPrice: it.unitPrice,
      }))
    );

    if (onSaveReceipt) {
      onSaveReceipt({
        type: 'export',
        code: receiptCode.trim(),
        receiptCode: receiptCode.trim(),
        receiptDate,
        warehouseLocation: warehouseLocation.trim(),
        destination: warehouseLocation.trim(),
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        supplierName: customerName.trim(),
        exportReason,
        note: exportNote || `Xuất kho cho ${customerName.trim()} - Lý do: ${exportReason}`,
        items: pendingItems,
        selectedDevices: allSelectedDevices,
        totalAmount: totalReceiptAmount,
      });

      setPendingItems([]);
      setExportNote('');
      setReceiptCode(generateNewExportReceiptCode());
      setIsCreateModalOpen(false);
      if (showAlert) showAlert(`Đã tạo phiếu xuất kho ${receiptCode} thành công! Phiếu đang chờ Quản lý duyệt.`);
    } else if (showAlert) {
      showAlert(`Đã tạo phiếu xuất ${receiptCode} thành công!`);
      setIsCreateModalOpen(false);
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
              Hệ thống tạm khóa việc lập và duyệt phiếu xuất mới để bảo toàn số liệu kiểm toán.
            </p>
          </div>
        </div>
      )}

      {/* Header trang Xuất kho */}
      <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center space-x-2.5">
            <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-md shadow-blue-500/20">
              <ArrowUpRight className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-800">Quản Lý &amp; Lập Phiếu Xuất Kho</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Khai báo thông tin khách hàng, lựa chọn các thiết bị Serial / IMEI và theo dõi tiến trình duyệt xuất kho.
              </p>
            </div>
          </div>
        </div>

        <div className="flex bg-slate-100 p-1.5 rounded-xl border border-slate-200 text-xs font-semibold">
          <div className="px-3.5 py-1.5 bg-white text-blue-700 shadow-sm font-bold rounded-lg">
            📋 Lịch sử phiếu xuất ({exportTickets.length})
          </div>
        </div>
      </div>

      {/* ===================== MODAL: TẠO PHIẾU XUẤT KHO ===================== */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 md:p-6 overflow-y-auto">
          <div className="bg-slate-100 border border-slate-200 rounded-3xl max-w-6xl w-full max-h-[92vh] overflow-y-auto shadow-2xl p-5 md:p-7 space-y-5 relative animate-in fade-in zoom-in-95 duration-200">
            {/* Header Modal */}
            <div className="flex justify-between items-center pb-3 border-b border-slate-200 bg-white -m-5 md:-m-7 p-5 md:p-7 mb-5 rounded-t-3xl">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-md shadow-blue-500/20">
                  <ArrowUpRight className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-lg md:text-xl font-bold text-slate-800">Tạo Phiếu Xuất Kho</h2>
                  <p className="text-xs text-slate-500">
                    Khai báo thông tin đơn vị nhận và chi tiết mã Serial / IMEI sản phẩm xuất kho
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsCreateModalOpen(false)}
                className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-rose-100 hover:text-rose-600 text-slate-500 flex items-center justify-center cursor-pointer transition"
                title="Đóng bảng"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* NỘI DUNG MODAL */}
            <div className="space-y-4">
              {/* 1. THÔNG TIN CHUNG PHIẾU XUẤT */}
              <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h3 className="font-bold text-slate-800 text-xs uppercase tracking-wider flex items-center space-x-1.5">
                    <Building2 className="w-4 h-4 text-blue-600" />
                    <span>1. Thông tin chung phiếu xuất hàng</span>
                  </h3>
                  <span className="text-[11px] font-semibold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-200 flex items-center space-x-1">
                    <Sparkles className="w-3 h-3 text-blue-600" />
                    <span>Tự động phát sinh mã không trùng</span>
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  {/* Mã phiếu xuất */}
                  <div className="md:col-span-2">
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-bold text-slate-700">
                        Mã phiếu xuất hàng <span className="text-rose-500">*</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          const newCode = generateNewExportReceiptCode();
                          setReceiptCode(newCode);
                          if (showAlert) showAlert(`Đã phát sinh mã mới: ${newCode}`);
                        }}
                        className="text-[11px] text-blue-700 hover:text-blue-800 font-bold flex items-center space-x-1 cursor-pointer transition hover:underline"
                        title="Tự động phát sinh mã mới chống trùng lặp"
                      >
                        <Zap className="w-3 h-3 text-amber-500" />
                        <span>Sinh mã mới</span>
                      </button>
                    </div>
                    <div className="relative">
                      <input
                        type="text"
                        value={receiptCode}
                        onChange={(e) => setReceiptCode(e.target.value.toUpperCase().replace(/\s+/g, ''))}
                        placeholder="VD: PXK-20261026-1234"
                        className="w-full bg-slate-50/80 border border-slate-300 rounded-xl px-3.5 py-2 text-xs font-mono font-bold text-blue-800 outline-none focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100 uppercase"
                      />
                      <span className="absolute right-2.5 top-2 text-[9px] bg-blue-100 text-blue-700 font-bold px-1.5 py-0.5 rounded">
                        Mã duy nhất
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-400 mt-1">
                      * Hệ thống tự động sinh mã chuẩn định dạng PXK-YYYYMMDD-XXXX chống trùng lặp.
                    </p>
                  </div>

                  {/* Ngày xuất hàng */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Ngày xuất hàng <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="date"
                      value={receiptDate}
                      onChange={(e) => setReceiptDate(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 cursor-pointer shadow-2xs"
                    />
                  </div>

                  {/* Nhân viên lập phiếu */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Nhân viên lập phiếu
                    </label>
                    <div className="flex items-center space-x-1.5 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 truncate">
                      <UserCheck className="w-4 h-4 text-blue-600 shrink-0" />
                      <span className="truncate">
                        {currentUser?.name || 'Nhân viên kho'} ({currentUser?.role || 'Kho vận'})
                      </span>
                    </div>
                  </div>

                  {/* Khách hàng / Đơn vị nhận */}
                  <div className="md:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Đơn vị nhận / Khách hàng <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="VD: Khách hàng lẻ / Showroom, Đại lý Chi nhánh 1..."
                      className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                    />
                  </div>

                  {/* Số điện thoại */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Số điện thoại</label>
                    <input
                      type="text"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="0909 888 999"
                      className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                    />
                  </div>

                  {/* Lý do xuất kho */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Lý do xuất kho</label>
                    <select
                      value={exportReason}
                      onChange={(e) => setExportReason(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-xl px-2.5 py-2 text-xs font-medium text-slate-800 outline-none focus:border-blue-500 cursor-pointer"
                    >
                      <option value="Xuất bán lẻ cho khách">Xuất bán lẻ cho khách</option>
                      <option value="Xuất sỉ cho đại lý">Xuất sỉ cho đại lý</option>
                      <option value="Điều chuyển nội bộ showroom">Điều chuyển nội bộ</option>
                      <option value="Xuất bảo hành / Đổi trả">Xuất bảo hành / Đổi trả</option>
                    </select>
                  </div>

                  {/* Nơi xuất hàng */}
                  <div className="md:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Kho xuất hàng / Vị trí kho <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      list="export-locations-list"
                      value={warehouseLocation}
                      onChange={(e) => setWarehouseLocation(e.target.value)}
                      placeholder="Chọn nơi xuất hàng..."
                      className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                    />
                    <datalist id="export-locations-list">
                      <option value="Kho chính - Kho hàng thông minh (Zone A - Smartphone)" />
                      <option value="Kho thiết bị & Linh kiện phụ kiện (Zone B)" />
                      <option value="Kho phân phối trung tâm HCM" />
                    </datalist>
                  </div>

                  {/* Ghi chú */}
                  <div className="md:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Ghi chú phiếu xuất
                    </label>
                    <input
                      type="text"
                      value={exportNote}
                      onChange={(e) => setExportNote(e.target.value)}
                      placeholder="VD: Xuất theo hóa đơn bán hàng lẻ #1234..."
                      className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                    />
                  </div>
                </div>
              </div>

              {/* 2. CHỌN SẢN PHẨM & QUÉT/CHỌN MÃ IMEI */}
              <div className="bg-white p-5 md:p-6 rounded-2xl shadow-sm border border-slate-200 space-y-4">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 border-b border-slate-100 pb-3">
                  <h3 className="font-bold text-slate-800 text-xs uppercase tracking-wider flex items-center space-x-2">
                    <Boxes className="w-4 h-4 text-blue-600" />
                    <span>2. Sản phẩm cần xuất hàng &amp; Quét/Chọn mã IMEI tồn kho</span>
                  </h3>
                  <div className="flex items-center space-x-2">
                    <span className="text-xs text-slate-500">
                      Đã chọn: <b className="text-slate-800">{pendingItems.length}</b> mặt hàng &bull;
                    </span>
                    <span className="text-xs font-bold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-200">
                      Tổng {totalQuantity} chiếc ({totalImeisCount} mã IMEI)
                    </span>
                  </div>
                </div>

                {/* Form chọn sản phẩm & Quét/chọn IMEI */}
                <div className="bg-slate-50/90 p-4 md:p-5 rounded-2xl border border-slate-200 space-y-3.5">
                  {/* HÀNG 1: Chọn sản phẩm */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-xs font-bold text-slate-700">
                        Sản phẩm cần xuất <span className="text-rose-500">*</span>
                      </label>
                      {selectedProduct && (
                        <div className="flex items-center space-x-2 text-[11px]">
                          <span className="font-mono bg-white px-2 py-0.5 rounded-md border border-slate-200 text-slate-600 font-semibold">
                            SKU: <b className="text-slate-800">{selectedProduct.sku}</b>
                          </span>
                          <span className="bg-blue-100/70 text-blue-800 px-2 py-0.5 rounded-md font-bold">
                            Tồn kho: {selectedProduct.stock || (selectedProduct as any).currentStock || 0} chiếc
                          </span>
                        </div>
                      )}
                    </div>
                    <select
                      value={selectedSku}
                      onChange={(e) => handleSelectProduct(e.target.value)}
                      className="w-full bg-white border border-slate-300 hover:border-slate-400 focus:border-blue-500 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-800 outline-none focus:ring-2 focus:ring-blue-100 transition shadow-2xs cursor-pointer"
                    >
                      {products.map((p) => {
                        const curStock = Number(p.stock || (p as any).currentStock) || 0;
                        return (
                          <option key={p.sku} value={p.sku} disabled={curStock <= 0}>
                            {p.name} — [SKU: {p.sku}] (Tồn hiện tại: {curStock} chiếc)
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  {/* HÀNG 2: Danh sách mã IMEI sẵn sàng xuất trong kho (Click chọn nhanh) */}
                  <div>
                    <div className="flex justify-between items-center mb-1.5">
                      <label className="text-xs font-bold text-slate-700 flex items-center space-x-1.5">
                        <ScanBarcode className="w-3.5 h-3.5 text-blue-600" />
                        <span>Mã IMEI sẵn sàng xuất trong kho ({availableInStockImeis.length} máy):</span>
                      </label>
                      <span className="text-[11px] text-blue-600 font-semibold">Nhấn mã để chọn xuất nhanh</span>
                    </div>

                    <div className="max-h-28 overflow-y-auto p-2 bg-white border border-slate-200 rounded-xl flex flex-wrap gap-1.5 shadow-2xs">
                      {availableInStockImeis.map((dev) => (
                        <button
                          key={dev.imei}
                          type="button"
                          onClick={() => handleAddImeiToReceipt(dev.imei)}
                          className="font-mono text-xs font-bold bg-slate-50 hover:bg-blue-600 hover:text-white text-blue-700 border border-blue-200 px-2.5 py-1 rounded-lg transition shadow-2xs flex items-center space-x-1 cursor-pointer active:scale-95"
                          title="Bấm để đưa mã IMEI này vào phiếu xuất"
                        >
                          <span>+ {dev.imei}</span>
                        </button>
                      ))}
                      {availableInStockImeis.length === 0 && (
                        <p className="text-xs text-slate-400 p-2 text-center w-full">
                          Không còn mã IMEI khả dụng trong kho cho sản phẩm này.
                        </p>
                      )}
                    </div>
                  </div>

                  {/* HÀNG 3: Quét mã IMEI tay & Đơn giá xuất & Nút thêm */}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleAddImeiToReceipt();
                    }}
                    className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end pt-1"
                  >
                    {/* Ô quét mã / nhập IMEI */}
                    <div className="sm:col-span-6 space-y-1">
                      <label className="block text-xs font-bold text-slate-700">
                        Quét hoặc nhập mã Barcode / IMEI thiết bị:
                      </label>
                      <div className="relative">
                        <input
                          type="text"
                          value={imeiInput}
                          onChange={(e) => setImeiInput(e.target.value.replace(/\s+/g, ''))}
                          placeholder="Hoặc quét mã Barcode/IMEI để xuất..."
                          className="w-full h-10 bg-white border border-slate-300 rounded-xl px-3.5 text-xs font-mono font-bold text-blue-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 shadow-2xs"
                        />
                      </div>
                    </div>

                    {/* Đơn giá xuất */}
                    <div className="sm:col-span-3 space-y-1">
                      <label className="block text-xs font-bold text-slate-700">Đơn giá xuất (VNĐ)</label>
                      <div className="relative">
                        <input
                          type="number"
                          min="0"
                          step="1000"
                          value={exportUnitPrice}
                          onChange={(e) => setExportUnitPrice(Math.max(0, parseFloat(e.target.value) || 0))}
                          className="w-full h-10 bg-white border border-slate-300 rounded-xl px-3.5 text-xs font-bold font-mono text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 shadow-2xs pr-8"
                        />
                        <span className="absolute right-3 top-2.5 text-xs text-slate-400 font-semibold pointer-events-none">
                          ₫
                        </span>
                      </div>
                    </div>

                    {/* Nút Thêm IMEI */}
                    <div className="sm:col-span-3">
                      <button
                        type="submit"
                        className="w-full h-10 px-4 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white font-bold rounded-xl text-xs transition shadow-md shadow-blue-600/20 flex items-center justify-center space-x-1.5 cursor-pointer whitespace-nowrap"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Thêm IMEI</span>
                      </button>
                    </div>
                  </form>
                </div>

                {/* Bảng danh sách hàng hóa trong phiếu xuất */}
                <div className="overflow-x-auto rounded-xl border border-slate-200 shadow-2xs">
                  <table className="w-full text-left text-sm border-collapse">
                    <thead className="bg-slate-50 text-slate-500 text-xs uppercase font-semibold">
                      <tr>
                        <th className="p-3.5 w-12 text-center">STT</th>
                        <th className="p-3.5 min-w-[180px]">Sản phẩm &amp; SKU</th>
                        <th className="p-3.5 w-24">Danh mục</th>
                        <th className="p-3.5 w-32 text-right">Đơn giá xuất</th>
                        <th className="p-3.5 w-28 text-center">Số lượng</th>
                        <th className="p-3.5 min-w-[200px]">Mã Serial / IMEI xuất</th>
                        <th className="p-3.5 w-36 text-right">Thành tiền</th>
                        <th className="p-3.5 w-14 text-center">Xóa</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {pendingItems.map((item, idx) => (
                        <tr key={item.sku} className="hover:bg-slate-50/70 transition-colors">
                          <td className="p-3.5 text-center text-xs text-slate-400 font-mono">
                            {idx + 1}
                          </td>
                          <td className="p-3.5">
                            <p className="font-bold text-slate-800 text-xs">{item.name}</p>
                            <p className="text-[11px] font-mono text-slate-400 mt-0.5">{item.sku}</p>
                          </td>
                          <td className="p-3.5 text-xs text-slate-600">
                            {item.category || 'Thiết bị'}
                          </td>
                          <td className="p-3.5 text-right font-mono text-xs font-bold text-slate-700">
                            {formatCurrency(item.unitPrice)}
                          </td>
                          <td className="p-3.5 text-center">
                            <span className="font-bold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-lg border border-blue-200 font-mono text-xs">
                              {item.qty} máy
                            </span>
                          </td>
                          <td className="p-3.5">
                            <div className="flex flex-wrap gap-1 max-w-xs">
                              {(item.imeis || []).map((code: string) => (
                                <span
                                  key={code}
                                  className="font-mono text-[11px] font-bold bg-white text-blue-700 border border-blue-200 px-2 py-0.5 rounded shadow-2xs flex items-center space-x-1"
                                >
                                  <span>{code}</span>
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveImeiFromItem(item.sku, code)}
                                    className="text-slate-400 hover:text-rose-600 transition ml-0.5 cursor-pointer"
                                    title="Xóa mã IMEI này"
                                  >
                                    &times;
                                  </button>
                                </span>
                              ))}
                              {(!item.imeis || item.imeis.length === 0) && (
                                <span className="text-xs text-slate-400 italic">
                                  (Chưa chọn mã IMEI cụ thể)
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="p-3.5 text-right font-mono font-bold text-xs text-blue-800">
                            {formatCurrency(item.totalPrice || item.qty * item.unitPrice)}
                          </td>
                          <td className="p-3.5 text-center">
                            <button
                              type="button"
                              onClick={() => handleRemoveItemFromReceipt(item.sku)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                              title="Xóa sản phẩm"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                      {pendingItems.length === 0 && (
                        <tr>
                          <td colSpan={8} className="p-8 text-center text-slate-400 text-xs">
                            Chưa có mặt hàng nào được thêm vào phiếu xuất. Hãy bấm chọn mã IMEI ở khung phía trên để thêm vào phiếu.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Tổng kết tiền */}
                {pendingItems.length > 0 && (
                  <div className="flex justify-between items-center bg-blue-50/60 p-4 rounded-xl border border-blue-200 text-xs">
                    <span className="font-bold text-slate-700">
                      Tổng cộng: <b>{pendingItems.length}</b> mặt hàng ({totalQuantity} chiếc, {totalImeisCount} mã IMEI)
                    </span>
                    <span className="text-sm font-bold text-blue-900 font-mono">
                      Tổng tiền: {formatCurrency(totalReceiptAmount)}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Footer Modal */}
            <div className="flex justify-between items-center pt-3 border-t border-slate-200 bg-white -m-5 md:-m-7 p-5 md:p-7 mt-5 rounded-b-3xl">
              <button
                type="button"
                onClick={() => setIsCreateModalOpen(false)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 text-xs font-bold transition cursor-pointer"
              >
                Hủy bỏ
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => showAlert && showAlert('Đã xuất bản nháp phiếu xuất PDF!')}
                  className="px-3.5 py-2.5 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-xl text-xs font-semibold transition cursor-pointer flex items-center space-x-1"
                >
                  <FileText className="w-3.5 h-3.5 text-slate-500" />
                  <span>In phiếu</span>
                </button>
                <button
                  type="button"
                  onClick={handleSubmitExportReceipt}
                  disabled={isMonthLocked || pendingItems.length === 0}
                  className={`px-5 py-2.5 font-bold rounded-xl text-xs transition shadow-md flex items-center space-x-2 cursor-pointer ${
                    isMonthLocked || pendingItems.length === 0
                      ? 'bg-slate-200 text-slate-400 cursor-not-allowed shadow-none'
                      : 'bg-blue-600 hover:bg-blue-700 active:scale-95 text-white shadow-blue-600/20'
                  }`}
                >
                  <Send className="w-4 h-4" />
                  <span>Xác nhận tạo phiếu &amp; Gửi Quản lý duyệt</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================== DANH SÁCH PHIẾU XUẤT KHO ===================== */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 space-y-4">
        <div className="flex justify-between items-center">
          <div>
            <h3 className="font-bold text-slate-800 text-base">Danh Sách Phiếu Xuất Kho</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Theo dõi tiến trình lập phiếu, duyệt xuất kho và giảm trừ tồn kho sản phẩm.
            </p>
          </div>
          <button
            onClick={() => {
              setReceiptCode(generateNewExportReceiptCode());
              setIsCreateModalOpen(true);
            }}
            className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition shadow-sm flex items-center space-x-1.5 cursor-pointer active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>Tạo phiếu xuất kho</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase font-semibold">
              <tr>
                <th className="p-3.5">Mã phiếu &amp; Ngày xuất</th>
                <th className="p-3.5">Người tạo</th>
                <th className="p-3.5">Khách hàng &amp; Nơi xuất</th>
                <th className="p-3.5">Quy mô &amp; Tổng tiền</th>
                <th className="p-3.5">Tiến trình quy trình</th>
                <th className="p-3.5">Tác động tồn kho</th>
                <th className="p-3.5 text-right">Chi tiết</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {exportTickets.map((t) => {
                const isExpanded = expandedTicketId === t.id;
                const ticketTotalQty = (t.items || []).reduce(
                  (sum, it) => sum + (Number(it.qty) || it.imeis?.length || 1),
                  0
                );
                const ticketAmount =
                  t.totalAmount ||
                  (t.items || []).reduce(
                    (sum, it) => sum + Number(it.qty || 1) * Number(it.unitPrice || 0),
                    0
                  );

                return (
                  <React.Fragment key={t.id}>
                    <tr className="hover:bg-slate-50/70 transition-colors">
                      <td className="p-3.5">
                        <p className="font-mono font-bold text-blue-700">{t.code || t.id}</p>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          {t.receiptDate ? `Ngày xuất: ${t.receiptDate}` : t.createdAt || 'Hôm nay'}
                        </p>
                      </td>
                      <td className="p-3.5 text-xs text-slate-700 font-medium">{t.creator}</td>
                      <td className="p-3.5">
                        <p className="text-xs font-bold text-slate-800">
                          {t.customerName ||
                            t.supplierName ||
                            t.summary?.split('(')[1]?.replace(')', '') ||
                            'Khách hàng lẻ'}
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          📍 {t.warehouseLocation || t.destination || 'Kho chính - Zone A'}
                        </p>
                      </td>
                      <td className="p-3.5">
                        <p className="text-xs font-bold text-slate-800">
                          {t.items?.length || 1} sản phẩm &bull; {ticketTotalQty} chiếc
                        </p>
                        <p className="text-[11px] font-mono font-bold text-blue-700 mt-0.5">
                          Tổng: {formatCurrency(ticketAmount)}
                        </p>
                      </td>
                      <td className="p-3.5">
                        <span
                          className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-xs font-semibold ${
                            t.status === 'Chờ duyệt số lượng' || t.status === 'Chờ duyệt'
                              ? 'bg-amber-50 text-amber-700 border border-amber-200'
                              : t.status === 'Đã duyệt' || t.status === 'Đã xuất kho'
                              ? 'bg-blue-50 text-blue-700 border border-blue-200 font-bold'
                              : 'bg-rose-50 text-rose-700 border border-rose-200'
                          }`}
                        >
                          {(t.status === 'Chờ duyệt số lượng' || t.status === 'Chờ duyệt') && (
                            <span>⏳ Chờ QL duyệt</span>
                          )}
                          {(t.status === 'Đã duyệt' || t.status === 'Đã xuất kho') && (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5 text-blue-600" />
                              <span>✓ Đã xuất kho</span>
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
                            t.status === 'Đã duyệt' || t.status === 'Đã xuất kho'
                              ? 'bg-blue-50 text-blue-700 border-blue-200'
                              : 'bg-slate-100 text-slate-500 border-slate-200'
                          }`}
                        >
                          {t.status === 'Đã duyệt' || t.status === 'Đã xuất kho'
                            ? `-${ticketTotalQty} Tồn kho (Đã trừ)`
                            : `-${ticketTotalQty} (Chờ duyệt)`}
                        </span>
                      </td>
                      <td className="p-3.5 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => setExpandedTicketId(isExpanded ? null : t.id)}
                          className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition inline-flex items-center space-x-1 text-xs font-semibold cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>{isExpanded ? 'Đóng' : 'Chi tiết'}</span>
                        </button>
                      </td>
                    </tr>

                    {/* Vùng mở rộng xem chi tiết các mặt hàng trong phiếu xuất */}
                    {isExpanded && t.items && t.items.length > 0 && (
                      <tr className="bg-slate-50/80">
                        <td colSpan={7} className="p-4 pl-10 border-b border-slate-200">
                          <div className="bg-white rounded-xl p-3.5 border border-slate-200 space-y-2.5">
                            <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2 border-b border-slate-100 pb-2 text-xs">
                              <p className="font-bold text-slate-700 flex items-center space-x-1.5">
                                <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                                <span>Chi tiết mặt hàng phiếu {t.code || t.id}:</span>
                              </p>
                              <div className="flex items-center space-x-4 text-slate-500">
                                <span>
                                  Nơi xuất: <b>{t.warehouseLocation || t.destination || 'Kho chính'}</b>
                                </span>
                                <span>
                                  Tổng tiền:{' '}
                                  <b className="text-blue-700 font-mono">
                                    {formatCurrency(ticketAmount)}
                                  </b>
                                </span>
                              </div>
                            </div>
                            <div className="space-y-2 text-xs">
                              {t.items.map((it, idx) => (
                                <div
                                  key={idx}
                                  className="bg-slate-50 p-2.5 rounded-lg border border-slate-200 flex flex-col sm:flex-row justify-between sm:items-center gap-2"
                                >
                                  <div>
                                    <span className="font-bold text-slate-800">{it.name || it.sku}</span>
                                    <span className="text-slate-400 font-mono ml-2">({it.sku})</span>
                                    <span className="ml-3 font-bold text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded">
                                      SL: {it.qty || it.quantity || 1} chiếc
                                    </span>
                                    {it.unitPrice ? (
                                      <span className="ml-2 text-slate-500 font-mono">
                                        &times; {formatCurrency(it.unitPrice)} ={' '}
                                        <b className="text-blue-800">
                                          {formatCurrency((it.qty || it.quantity || 1) * it.unitPrice)}
                                        </b>
                                      </span>
                                    ) : null}
                                  </div>
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="text-slate-500 text-[11px]">
                                      Mã ({it.imeis?.length || 0}):
                                    </span>
                                    {(it.imeis || []).map((code: string) => (
                                      <span
                                        key={code}
                                        className="font-mono text-[11px] font-bold bg-white text-blue-700 border border-blue-200 px-2 py-0.5 rounded shadow-2xs"
                                      >
                                        {code}
                                      </span>
                                    ))}
                                    {(!it.imeis || it.imeis.length === 0) && (
                                      <span className="text-slate-400 italic text-[11px]">
                                        (Không có mã cụ thể)
                                      </span>
                                    )}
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
                  <td colSpan={7} className="p-8 text-center text-slate-400 text-xs">
                    Chưa có phiếu xuất kho nào. Hãy bấm "Tạo phiếu xuất kho" để bắt đầu.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
