import React, { useState, useMemo } from 'react';
import {
  ArrowDownRight,
  Plus,
  Trash2,
  Save,
  FileText,
  Building2,
  UserCheck,
  Check,
  Lock,
  Layers,
  Clock,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Eye,
  CheckCircle2,
  XCircle,
  PackagePlus,
  Boxes,
  ScanBarcode,
  ArrowRight,
  Send,
  Zap,
  Smartphone,
  AlertCircle
} from 'lucide-react';

export default function ImportPage({
  products = [],
  suppliers = [],
  approvals = [],
  onSaveReceipt,
  onSubmitTicketImeis,
  showAlert,
  isMonthLocked = false,
  goTo,
  currentUser,
  isManager = false
}) {
  // Chế độ xem: 'create' (Lập phiếu nhập mới - B1) | 'enter_imei' (NV nạp mã IMEI - B3) | 'history' (Lịch sử)
  const [subTab, setSubTab] = useState('create');

  // Form Lập phiếu nhập (Bước 1: Chỉ chọn sản phẩm và số lượng)
  const [selectedSupplier, setSelectedSupplier] = useState(
    suppliers[0]?.name || 'Công ty TNHH Apple Việt Nam'
  );
  const [customerInfo, setCustomerInfo] = useState('');
  const [selectedSku, setSelectedSku] = useState(products[0]?.sku || '');
  const [importQty, setImportQty] = useState(1);
  const [importNote, setImportNote] = useState('');

  // Danh sách mặt hàng trong phiếu đang lập: [{ sku, name, category, qty, supplier, imeis: [] }]
  const [pendingItems, setPendingItems] = useState([]);
  const [expandedTicketId, setExpandedTicketId] = useState(null);

  // State cho Bước 3: Nạp mã IMEI vào phiếu đã duyệt số lượng
  const [activeImeiTicketId, setActiveImeiTicketId] = useState(null);
  const [activeItemSku, setActiveItemSku] = useState(null);
  const [imeiInput, setImeiInput] = useState('');
  // Lưu tạm các mặt hàng đang nạp IMEI của phiếu đang chọn: map từ ticketId -> items
  const [ticketItemsMap, setTicketItemsMap] = useState({});

  const isCustomerBuyback =
    selectedSupplier?.toLowerCase().includes('khách hàng') ||
    selectedSupplier?.toLowerCase().includes('kh');

  const selectedProduct = useMemo(() => {
    return products.find((p) => p.sku === selectedSku) || products[0];
  }, [products, selectedSku]);

  // Lọc danh sách các phiếu Nhập kho (#PNK) từ approvals
  const importTickets = useMemo(() => {
    return approvals.filter((a) => a.type === 'Nhập kho' || a.id?.startsWith('#PNK'));
  }, [approvals]);

  // Các phiếu đang ở trạng thái 'Chờ nạp IMEI' (Bước 3)
  const pendingImeiTickets = useMemo(() => {
    return importTickets.filter((t) => t.status === 'Chờ nạp IMEI');
  }, [importTickets]);

  // Tổng số lượng thiết bị trong phiếu đang lập (Bước 1)
  const totalQuantity = useMemo(() => {
    return pendingItems.reduce((sum, item) => sum + (Number(item.qty) || 0), 0);
  }, [pendingItems]);

  // Thêm sản phẩm và số lượng vào phiếu nhập (Bước 1)
  const handleAddProductToReceipt = (e) => {
    e?.preventDefault?.();
    const qty = parseInt(importQty, 10);
    if (!qty || qty <= 0) {
      if (showAlert) showAlert('Vui lòng nhập số lượng hợp lệ (lớn hơn 0)!');
      return;
    }

    if (!selectedProduct) {
      if (showAlert) showAlert('Vui lòng chọn sản phẩm cần nhập!');
      return;
    }

    const sup = isCustomerBuyback
      ? customerInfo.trim()
        ? `Mua lại KH: ${customerInfo.trim()}`
        : 'Thu mua từ khách hàng'
      : selectedSupplier;

    setPendingItems((prev) => {
      const existingIndex = prev.findIndex((item) => item.sku === selectedProduct.sku);
      if (existingIndex >= 0) {
        const updated = [...prev];
        updated[existingIndex] = {
          ...updated[existingIndex],
          qty: updated[existingIndex].qty + qty,
          supplier: sup
        };
        return updated;
      }
      return [
        ...prev,
        {
          sku: selectedProduct.sku,
          name: selectedProduct.name,
          category: selectedProduct.category,
          qty: qty,
          supplier: sup,
          imeis: []
        }
      ];
    });

    setImportQty(1);
    if (showAlert) showAlert(`Đã thêm ${qty} chiếc "${selectedProduct.name}" vào phiếu nhập!`);
  };

  // Cập nhật số lượng của một mặt hàng trong phiếu (+1 hoặc -1)
  const handleUpdateItemQty = (sku, delta) => {
    setPendingItems((prev) =>
      prev
        .map((it) => {
          if (it.sku === sku) {
            const nextQty = it.qty + delta;
            return nextQty > 0 ? { ...it, qty: nextQty } : null;
          }
          return it;
        })
        .filter(Boolean)
    );
  };

  // Xóa sản phẩm khỏi phiếu nhập
  const handleRemoveItemFromReceipt = (sku) => {
    setPendingItems((prev) => prev.filter((it) => it.sku !== sku));
    if (showAlert) showAlert('Đã xóa sản phẩm khỏi phiếu nhập.');
  };

  // BƯỚC 1: Gửi phiếu nhập sang Quản lý duyệt số lượng
  const handleSubmitImportReceipt = () => {
    if (isMonthLocked) {
      if (showAlert) showAlert('Kỳ tháng hiện tại đang bị KHÓA SỔ! Không thể tạo phiếu nhập.');
      return;
    }

    if (pendingItems.length === 0) {
      if (showAlert) showAlert('Phiếu nhập chưa có sản phẩm nào. Vui lòng thêm mặt hàng và số lượng trước khi gửi duyệt!');
      return;
    }

    if (onSaveReceipt) {
      const sup = isCustomerBuyback
        ? customerInfo.trim()
          ? `Mua KH: ${customerInfo.trim()}`
          : 'Thu mua từ khách hàng'
        : selectedSupplier;

      onSaveReceipt({
        type: 'import',
        supplierName: sup,
        note: importNote,
        items: pendingItems
      });

      setPendingItems([]);
      setImportNote('');
      setCustomerInfo('');
    } else if (showAlert) {
      showAlert('Đã lưu và gửi phiếu nhập chờ Quản lý duyệt số lượng (Bước 1)!');
    }
  };

  // ================== LOGIC CHO BƯỚC 3: NHÂN VIÊN NẠP MÃ IMEI ==================
  // Lấy dữ liệu ticket đang được chọn để nạp IMEI
  const currentImeiTicket = useMemo(() => {
    if (!activeImeiTicketId) return null;
    return importTickets.find((t) => t.id === activeImeiTicketId) || null;
  }, [activeImeiTicketId, importTickets]);

  // Các items của phiếu đang nạp IMEI (kèm danh sách IMEI tạm thời)
  const currentTicketItems = useMemo(() => {
    if (!activeImeiTicketId) return [];
    if (ticketItemsMap[activeImeiTicketId]) {
      return ticketItemsMap[activeImeiTicketId];
    }
    return currentImeiTicket?.items || [];
  }, [activeImeiTicketId, ticketItemsMap, currentImeiTicket]);

  // Mở phiếu để nạp IMEI
  const handleOpenTicketToEnterImei = (ticket) => {
    setActiveImeiTicketId(ticket.id);
    setActiveItemSku(ticket.items?.[0]?.sku || null);
    setImeiInput('');
    if (!ticketItemsMap[ticket.id]) {
      setTicketItemsMap((prev) => ({
        ...prev,
        [ticket.id]: JSON.parse(JSON.stringify(ticket.items || []))
      }));
    }
    setSubTab('enter_imei');
  };

  // Thêm 1 mã IMEI vào sản phẩm đang nạp
  const handleAddImeiToCurrentItem = (e, customCode = null) => {
    e?.preventDefault?.();
    const code = (customCode || imeiInput).trim().toUpperCase().replace(/\s+/g, '');

    if (!code) {
      if (showAlert) showAlert('Vui lòng nhập mã Serial / IMEI cho thiết bị!');
      return;
    }

    if (!activeImeiTicketId || !activeItemSku) return;

    const targetItem = currentTicketItems.find((it) => it.sku === activeItemSku);
    if (!targetItem) return;

    const maxQty = Number(targetItem.qty) || 1;
    const currentList = targetItem.imeis || [];

    if (currentList.length >= maxQty) {
      if (showAlert) showAlert(`Sản phẩm "${targetItem.name}" đã nạp đủ số lượng (${maxQty}/${maxQty})!`);
      return;
    }

    // Kiểm tra trùng trong phiếu này
    const allImeisInTicket = currentTicketItems.flatMap((it) => it.imeis || []);
    if (allImeisInTicket.includes(code)) {
      if (showAlert) showAlert(`Mã ${code} đã được nạp trong phiếu này!`);
      return;
    }

    // Kiểm tra định dạng nếu là điện thoại
    const isPhone =
      targetItem.category === 'Smartphone' ||
      targetItem.name?.toLowerCase().includes('phone') ||
      targetItem.name?.toLowerCase().includes('galaxy');

    if (isPhone && !/^\d{15}$/.test(code)) {
      if (showAlert) showAlert('Mã IMEI điện thoại phải gồm đúng 15 chữ số!');
      return;
    }

    // Cập nhật vào ticketItemsMap
    const updatedItems = currentTicketItems.map((it) => {
      if (it.sku === activeItemSku) {
        return {
          ...it,
          imeis: [...(it.imeis || []), code]
        };
      }
      return it;
    });

    setTicketItemsMap((prev) => ({
      ...prev,
      [activeImeiTicketId]: updatedItems
    }));

    setImeiInput('');
    if (showAlert) showAlert(`Đã nạp mã ${code} cho "${targetItem.name}"!`);
  };

  // Xóa 1 mã IMEI đã nạp
  const handleRemoveImeiFromItem = (sku, code) => {
    const updatedItems = currentTicketItems.map((it) => {
      if (it.sku === sku) {
        return {
          ...it,
          imeis: (it.imeis || []).filter((c) => c !== code)
        };
      }
      return it;
    });

    setTicketItemsMap((prev) => ({
      ...prev,
      [activeImeiTicketId]: updatedItems
    }));
    if (showAlert) showAlert(`Đã xóa mã ${code}.`);
  };

  // Nạp tự động test nhanh mã IMEI cho mặt hàng đang chọn
  const handleAutoFillImeisForItem = (sku) => {
    const targetItem = currentTicketItems.find((it) => it.sku === sku);
    if (!targetItem) return;

    const maxQty = Number(targetItem.qty) || 1;
    const currentList = [...(targetItem.imeis || [])];
    const need = maxQty - currentList.length;

    if (need <= 0) {
      if (showAlert) showAlert('Mặt hàng này đã nạp đủ mã!');
      return;
    }

    const isPhone =
      targetItem.category === 'Smartphone' ||
      targetItem.name?.toLowerCase().includes('phone') ||
      targetItem.name?.toLowerCase().includes('galaxy');

    for (let i = 0; i < need; i++) {
      let code;
      if (isPhone) {
        const rand13 = Math.floor(1000000000000 + Math.random() * 9000000000000);
        code = `86${rand13}`;
      } else {
        const randStr = Math.random().toString(36).substring(2, 8).toUpperCase();
        code = `SN-${sku.replace('SP-', '')}-${randStr}`;
      }
      currentList.push(code);
    }

    const updatedItems = currentTicketItems.map((it) => {
      if (it.sku === sku) {
        return {
          ...it,
          imeis: currentList
        };
      }
      return it;
    });

    setTicketItemsMap((prev) => ({
      ...prev,
      [activeImeiTicketId]: updatedItems
    }));
    if (showAlert) showAlert(`Đã tự động nạp đủ ${maxQty} mã cho "${targetItem.name}"!`);
  };

  // Kiểm tra phiếu đang nạp đã nạp đủ 100% IMEI chưa
  const isTicketFullyFilled = useMemo(() => {
    if (!currentTicketItems || currentTicketItems.length === 0) return false;
    return currentTicketItems.every((it) => (it.imeis?.length || 0) >= (Number(it.qty) || 1));
  }, [currentTicketItems]);

  // BƯỚC 3 HOÀN TẤT: Gửi phiếu đã nạp đủ IMEI sang Quản lý duyệt lại lần 2 (Bước 4)
  const handleSubmitTicketToStage2 = () => {
    if (!activeImeiTicketId) return;

    if (!isTicketFullyFilled) {
      if (showAlert) showAlert('Phiếu chưa nạp đủ mã IMEI cho tất cả các máy. Vui lòng nạp đủ trước khi gửi duyệt lại!');
      return;
    }

    if (onSubmitTicketImeis) {
      onSubmitTicketImeis(activeImeiTicketId, currentTicketItems);
      setActiveImeiTicketId(null);
      setSubTab('history');
    } else if (showAlert) {
      showAlert('Đã lưu mã IMEI và gửi Quản lý duyệt lại lần 2!');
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
            <p className="font-bold text-sm text-amber-900">Kỳ tháng 10/2026 đang ở trạng thái KHÓA SỔ</p>
            <p className="text-amber-700 mt-0.5">
              Hệ thống tạm khóa việc lập và duyệt phiếu nhập mới để bảo toàn số liệu kiểm toán.
            </p>
          </div>
        </div>
      )}

      {/* Header trang Nhập kho & Tab chuyển đổi */}
      <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center space-x-2.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-md shadow-emerald-500/20">
              <ArrowDownRight className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-800">Quản Lý &amp; Lập Phiếu Nhập Kho</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Nhà cung cấp &rarr; NV lập phiếu số lượng &rarr; QL duyệt &rarr; NV nạp IMEI &rarr; QL duyệt lại &rarr; Tồn kho tăng.
              </p>
            </div>
          </div>
        </div>

        {/* 3 Tab chuyển đổi */}
        <div className="flex bg-slate-100 p-1.5 rounded-xl border border-slate-200 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setSubTab('create')}
            className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center space-x-1.5 ${subTab === 'create'
              ? 'bg-white text-emerald-700 shadow-sm font-bold'
              : 'text-slate-600 hover:text-slate-900'
              }`}
          >
            <span>📝 1. Lập phiếu nhập</span>
            {totalQuantity > 0 && <span className="bg-emerald-100 text-emerald-800 text-[10px] px-1.5 py-0.2 rounded-full font-bold">({totalQuantity})</span>}
          </button>

          <button
            type="button"
            onClick={() => setSubTab('enter_imei')}
            className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center space-x-1.5 ${subTab === 'enter_imei'
              ? 'bg-white text-purple-700 shadow-sm font-bold'
              : 'text-slate-600 hover:text-slate-900'
              }`}
          >
            <span>📲 3. Nạp mã IMEI</span>
            {pendingImeiTickets.length > 0 && (
              <span className="bg-purple-600 text-white text-[10px] px-2 py-0.5 rounded-full font-bold animate-pulse">
                {pendingImeiTickets.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setSubTab('history')}
            className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center space-x-1.5 ${subTab === 'history'
              ? 'bg-white text-emerald-700 shadow-sm font-bold'
              : 'text-slate-600 hover:text-slate-900'
              }`}
          >
            <span>📋 Lịch sử phiếu ({importTickets.length})</span>
          </button>
        </div>
      </div>

      {/* ===================== NỘI DUNG 1: LẬP PHIẾU NHẬP MỚI (BƯỚC 1) ===================== */}
      {subTab === 'create' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* CỘT TRÁI (5 cols): KHAI BÁO NHÀ CUNG CẤP & CHỌN SẢN PHẨM + SỐ LƯỢNG */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 space-y-4">
              <h3 className="font-bold text-slate-800 text-xs uppercase tracking-wider flex items-center justify-between border-b border-slate-100 pb-3">
                <span className="flex items-center space-x-1.5">
                  <Building2 className="w-4 h-4 text-emerald-600" />
                  <span>1. Nguồn hàng &amp; Nhà cung cấp</span>
                </span>
                <span className="text-[11px] font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                  Bước 1: Khai báo số lượng
                </span>
              </h3>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Chọn Nhà cung cấp / Đối tác *
                </label>
                <select
                  value={selectedSupplier}
                  onChange={(e) => setSelectedSupplier(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-semibold text-slate-800 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 cursor-pointer"
                >
                  <optgroup label="🏢 Nhà phân phối / Hãng chính thức">
                    {suppliers
                      .filter((s) => !s.id?.includes('KH') && !s.name?.toLowerCase().includes('khách hàng'))
                      .map((s) => (
                        <option key={s.id} value={s.name}>
                          {s.name} ({s.id})
                        </option>
                      ))}
                  </optgroup>
                  <optgroup label="👤 Thu mua từ khách hàng">
                    <option value="Thu mua từ khách hàng (Thu cũ đổi mới)">
                      👤 Thu mua từ khách hàng (Thu cũ đổi mới / Mua lại máy cũ)
                    </option>
                  </optgroup>
                </select>
              </div>

              {isCustomerBuyback && (
                <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-3 space-y-1.5">
                  <label className="text-xs font-bold text-emerald-900 flex items-center space-x-1">
                    <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Thông tin khách hàng bán máy:</span>
                  </label>
                  <input
                    type="text"
                    value={customerInfo}
                    onChange={(e) => setCustomerInfo(e.target.value)}
                    placeholder="VD: Anh Nam - 0988 123 456"
                    className="w-full bg-white border border-emerald-300 rounded-lg px-3 py-1.5 text-xs text-slate-800 outline-none focus:border-emerald-500"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Ghi chú phiếu nhập</label>
                <input
                  type="text"
                  value={importNote}
                  onChange={(e) => setImportNote(e.target.value)}
                  placeholder="VD: Nhập lô hàng đợt 1 tháng 10, nguyên seal..."
                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            {/* Khối chọn sản phẩm và nhập số lượng */}
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 space-y-4">
              <h3 className="font-bold text-slate-800 text-xs uppercase tracking-wider flex items-center space-x-1.5 border-b border-slate-100 pb-3">
                <Boxes className="w-4 h-4 text-emerald-600" />
                <span>2. Chọn sản phẩm &amp; Nhập số lượng</span>
              </h3>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Sản phẩm nhập *</label>
                <select
                  value={selectedSku}
                  onChange={(e) => setSelectedSku(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-semibold text-slate-800 outline-none focus:border-emerald-500 cursor-pointer"
                >
                  {products.map((p) => (
                    <option key={p.sku} value={p.sku}>
                      {p.name} (Tồn hiện tại: {p.stock})
                    </option>
                  ))}
                </select>
              </div>

              {selectedProduct && (
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs flex justify-between items-center">
                  <div>
                    <span className="text-[10px] uppercase font-bold tracking-wider text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded">
                      {selectedProduct.category}
                    </span>
                    <p className="font-bold text-slate-800 mt-1">{selectedProduct.name}</p>
                    <p className="text-[11px] font-mono text-slate-400 mt-0.5">SKU: {selectedProduct.sku}</p>
                  </div>
                  <div className="text-right">
                    <span className="text-[11px] text-slate-400">Tồn kho hiện tại:</span>
                    <p className="text-sm font-bold text-slate-800">{selectedProduct.stock} chiếc</p>
                  </div>
                </div>
              )}

              {/* Form nhập số lượng */}
              <form onSubmit={handleAddProductToReceipt} className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Số lượng nhập (chiếc) *
                  </label>
                  <div className="flex items-center gap-2">
                    <div className="flex items-center border border-slate-200 rounded-xl overflow-hidden bg-white shadow-2xs">
                      <button
                        type="button"
                        onClick={() => setImportQty((prev) => Math.max(1, prev - 1))}
                        className="px-3 py-2 bg-slate-50 hover:bg-slate-100 text-slate-600 font-bold border-r border-slate-200 transition text-sm cursor-pointer"
                      >
                        -
                      </button>
                      <input
                        type="number"
                        min="1"
                        required
                        value={importQty}
                        onChange={(e) => setImportQty(Math.max(1, parseInt(e.target.value, 10) || 1))}
                        className="w-20 text-center py-2 text-sm font-bold text-emerald-700 outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setImportQty((prev) => prev + 1)}
                        className="px-3 py-2 bg-slate-50 hover:bg-slate-100 text-slate-600 font-bold border-l border-slate-200 transition text-sm cursor-pointer"
                      >
                        +
                      </button>
                    </div>

                    {/* Phím tắt số lượng */}
                    <div className="flex gap-1">
                      {[10, 50, 100].map((q) => (
                        <button
                          key={q}
                          type="button"
                          onClick={() => setImportQty(q)}
                          className="px-2 py-1.5 bg-slate-100 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-200 border border-slate-200 text-slate-600 rounded-lg text-xs font-semibold transition cursor-pointer"
                        >
                          +{q}
                        </button>
                      ))}
                    </div>

                    <button
                      type="submit"
                      className="flex-1 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs transition shadow-md shadow-emerald-600/20 flex items-center justify-center space-x-1.5 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Thêm</span>
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-2">
                    * Ở bước này chỉ khai báo số lượng để Quản lý duyệt chủ trương. Mã IMEI sẽ được nạp ở Bước 3.
                  </p>
                </div>
              </form>
            </div>
          </div>

          {/* CỘT PHẢI (7 cols): DANH SÁCH SẢN PHẨM TRONG PHIẾU NHẬP ĐANG LẬP */}
          <div className="lg:col-span-7">
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col justify-between h-full space-y-4">
              <div>
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 border-b border-slate-100 pb-4">
                  <div>
                    <h3 className="font-bold text-slate-800 text-sm uppercase tracking-wider">
                      Hàng hóa trong phiếu nhập
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Tổng số lượng: <b className="text-emerald-600 text-sm">{totalQuantity} chiếc</b> ({pendingItems.length} sản phẩm)
                    </p>
                  </div>

                  {/* Nút hành động Lưu & Gửi duyệt */}
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => showAlert && showAlert('Đã xuất bản nháp phiếu nhập PDF!')}
                      className="px-3 py-2 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-xl text-xs font-semibold transition cursor-pointer flex items-center space-x-1"
                    >
                      <FileText className="w-3.5 h-3.5 text-slate-500" />
                      <span>In phiếu</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleSubmitImportReceipt}
                      disabled={isMonthLocked || pendingItems.length === 0}
                      className={`px-4 py-2 font-bold rounded-xl text-xs transition shadow-md flex items-center space-x-1.5 cursor-pointer ${isMonthLocked || pendingItems.length === 0
                        ? 'bg-slate-200 text-slate-400 cursor-not-allowed shadow-none'
                        : 'bg-blue-600 hover:bg-blue-700 text-white shadow-blue-600/20'
                        }`}
                    >
                      <Send className="w-4 h-4" />
                      <span>Lưu &amp; Gửi QL duyệt số lượng (Bước 1)</span>
                    </button>
                  </div>
                </div>

                {/* Tóm tắt số lượng theo sản phẩm */}
                {pendingItems.length > 0 && (
                  <div className="my-3 flex flex-wrap gap-2">
                    {pendingItems.map((item) => (
                      <span
                        key={item.sku}
                        className="bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs px-2.5 py-1 rounded-lg font-semibold flex items-center space-x-1.5"
                      >
                        <span>{item.name}:</span>
                        <span className="font-bold bg-white text-emerald-700 px-1.5 py-0.2 rounded border border-emerald-200">
                          +{item.qty} chiếc
                        </span>
                      </span>
                    ))}
                  </div>
                )}

                {/* Bảng danh sách sản phẩm trong phiếu nhập */}
                <div className="overflow-x-auto mt-3">
                  <table className="w-full text-left text-sm border-collapse">
                    <thead className="bg-slate-50 text-slate-500 text-xs uppercase font-semibold">
                      <tr>
                        <th className="p-3 w-10">STT</th>
                        <th className="p-3">Sản phẩm &amp; SKU</th>
                        <th className="p-3">Danh mục</th>
                        <th className="p-3 text-center">Số lượng nhập</th>
                        <th className="p-3">Nguồn nhập / NCC</th>
                        <th className="p-3 text-right">Xóa</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {pendingItems.map((item, idx) => (
                        <tr key={item.sku} className="hover:bg-slate-50/70">
                          <td className="p-3 text-xs text-slate-400 font-mono">{idx + 1}</td>
                          <td className="p-3">
                            <p className="font-bold text-slate-800 text-xs">{item.name}</p>
                            <p className="text-[11px] font-mono text-slate-400 mt-0.5">{item.sku}</p>
                          </td>
                          <td className="p-3">
                            <span className="text-[10px] uppercase font-bold tracking-wider text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
                              {item.category}
                            </span>
                          </td>
                          <td className="p-3 text-center">
                            <div className="inline-flex items-center border border-slate-200 rounded-lg overflow-hidden bg-white shadow-2xs">
                              <button
                                type="button"
                                onClick={() => handleUpdateItemQty(item.sku, -1)}
                                className="px-2 py-1 text-slate-500 hover:bg-slate-100 font-bold text-xs cursor-pointer"
                                title="Giảm 1"
                              >
                                -
                              </button>
                              <span className="px-3 py-1 text-xs font-bold text-emerald-700 font-mono min-w-[36px] text-center">
                                {item.qty}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleUpdateItemQty(item.sku, 1)}
                                className="px-2 py-1 text-slate-500 hover:bg-slate-100 font-bold text-xs cursor-pointer"
                                title="Tăng 1"
                              >
                                +
                              </button>
                            </div>
                            <span className="text-[10px] text-slate-400 ml-1.5 font-medium">chiếc</span>
                          </td>
                          <td className="p-3 text-xs text-slate-600 truncate max-w-[140px]">
                            {item.supplier}
                          </td>
                          <td className="p-3 text-right">
                            <button
                              type="button"
                              onClick={() => handleRemoveItemFromReceipt(item.sku)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                              title="Bỏ sản phẩm này khỏi phiếu nhập"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                      {pendingItems.length === 0 && (
                        <tr>
                          <td colSpan={6} className="p-10 text-center text-slate-400 text-xs">
                            Chưa có sản phẩm nào trong phiếu nhập này. Hãy chọn sản phẩm và nhập số lượng ở cột bên trái.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {pendingItems.length > 0 && (
                <div className="border-t border-slate-100 pt-3 flex flex-col sm:flex-row justify-between items-start sm:items-center text-xs text-slate-500 gap-2">
                  <span>
                    Phiếu gồm <b>{pendingItems.length}</b> mặt hàng với tổng cộng <b>{totalQuantity}</b> chiếc.
                  </span>
                  <span className="font-semibold text-blue-600 flex items-center">
                    <Check className="w-4 h-4 mr-1" /> Sau khi QL duyệt số lượng &rarr; Chuyển sang nạp IMEI (Bước 3)
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ===================== NỘI DUNG 2: NHÂN VIÊN NẠP MÃ IMEI (BƯỚC 3) ===================== */}
      {subTab === 'enter_imei' && (
        <div className="space-y-6">
          {/* Nếu chưa chọn phiếu nào hoặc đang xem danh sách phiếu chờ nạp IMEI */}
          {!activeImeiTicketId ? (
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 space-y-4">
              <div className="flex justify-between items-center">
                <div>
                  <h3 className="font-bold text-slate-800 text-base flex items-center space-x-2">
                    <ScanBarcode className="w-5 h-5 text-purple-600" />
                    <span>Danh Sách Phiếu Chờ Nhân Viên Nạp Mã IMEI / Serial (Bước 3)</span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Các phiếu đã được Quản lý phê duyệt số lượng (Bước 2). Nhân viên tiến hành kiểm hàng thực tế và nạp đủ mã IMEI trước khi gửi duyệt lại lần 2.
                  </p>
                </div>
                <span className="bg-purple-50 text-purple-700 text-xs font-bold px-3 py-1.5 rounded-full border border-purple-200">
                  {pendingImeiTickets.length} phiếu chờ nạp
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm border-collapse">
                  <thead className="bg-slate-50 text-slate-500 text-xs uppercase font-semibold">
                    <tr>
                      <th className="p-3.5">Mã phiếu &amp; Thời gian</th>
                      <th className="p-3.5">Nhà cung cấp</th>
                      <th className="p-3.5">Mặt hàng &amp; Số lượng cần nạp</th>
                      <th className="p-3.5">Trạng thái</th>
                      <th className="p-3.5 text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {pendingImeiTickets.map((ticket) => {
                      const totalQty = (ticket.items || []).reduce((s, it) => s + (Number(it.qty) || 1), 0);
                      return (
                        <tr key={ticket.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="p-3.5">
                            <p className="font-mono font-bold text-purple-700">{ticket.id}</p>
                            <p className="text-[11px] text-slate-400 mt-0.5">{ticket.createdAt || 'Hôm nay'}</p>
                          </td>
                          <td className="p-3.5 text-xs font-semibold text-slate-800">
                            {ticket.summary?.split('(')[1]?.replace(')', '') || ticket.creator}
                          </td>
                          <td className="p-3.5">
                            <p className="text-xs font-bold text-slate-800">
                              {ticket.items?.length || 1} dòng sản phẩm &bull; {totalQty} chiếc
                            </p>
                            <div className="flex flex-wrap gap-1 mt-1">
                              {(ticket.items || []).map((it, idx) => (
                                <span key={idx} className="text-[10px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded font-mono">
                                  {it.name || it.sku}: {it.qty} chiếc
                                </span>
                              ))}
                            </div>
                          </td>
                          <td className="p-3.5">
                            <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-purple-50 text-purple-700 border border-purple-200">
                              <span>📲 Chờ nạp IMEI</span>
                            </span>
                          </td>
                          <td className="p-3.5 text-right">
                            <button
                              type="button"
                              onClick={() => handleOpenTicketToEnterImei(ticket)}
                              className="px-3.5 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold transition shadow-md shadow-purple-600/20 inline-flex items-center space-x-1.5 cursor-pointer"
                            >
                              <ScanBarcode className="w-3.5 h-3.5" />
                              <span>Bắt đầu nạp mã IMEI &rarr;</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                    {pendingImeiTickets.length === 0 && (
                      <tr>
                        <td colSpan={5} className="p-12 text-center text-slate-400 text-xs">
                          Hiện không có phiếu nào đang chờ nạp IMEI. Hãy lập phiếu nhập mới và chờ Quản lý duyệt số lượng.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            /* Giao diện nạp IMEI chi tiết cho phiếu đang chọn */
            <div className="space-y-6">
              <div className="bg-white p-5 rounded-2xl shadow-sm border border-purple-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                <div>
                  <div className="flex items-center space-x-2">
                    <button
                      type="button"
                      onClick={() => setActiveImeiTicketId(null)}
                      className="text-xs text-purple-700 hover:underline font-bold cursor-pointer"
                    >
                      &larr; Quay lại danh sách phiếu
                    </button>
                    <span className="text-slate-300">|</span>
                    <span className="font-mono font-bold text-sm text-purple-800">
                      Phiếu: {currentImeiTicket?.id}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    Nhân viên thực hiện kiểm đếm và nạp mã IMEI/Serial tương ứng với số lượng hàng thực tế nhận được.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleSubmitTicketToStage2}
                  disabled={!isTicketFullyFilled}
                  className={`px-4 py-2.5 rounded-xl text-xs font-bold transition shadow-md flex items-center space-x-2 cursor-pointer ${isTicketFullyFilled
                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/20 animate-bounce'
                    : 'bg-slate-200 text-slate-400 cursor-not-allowed shadow-none'
                    }`}
                >
                  <Send className="w-4 h-4" />
                  <span>Gửi Quản lý duyệt lại lần 2 (Bước 4) &rarr;</span>
                </button>
              </div>

              {/* Bảng danh sách các sản phẩm cần nạp IMEI */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* CỘT TRÁI (5 cols): Chọn sản phẩm & Form nhập IMEI */}
                <div className="lg:col-span-5 space-y-4">
                  <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 space-y-4">
                    <h3 className="font-bold text-slate-800 text-xs uppercase tracking-wider flex items-center space-x-1.5 border-b border-slate-100 pb-3">
                      <Smartphone className="w-4 h-4 text-purple-600" />
                      <span>Chọn mặt hàng cần nạp IMEI</span>
                    </h3>

                    <div className="space-y-2">
                      {currentTicketItems.map((it) => {
                        const isSelected = activeItemSku === it.sku;
                        const filledCount = (it.imeis || []).length;
                        const requiredCount = Number(it.qty) || 1;
                        const isDone = filledCount >= requiredCount;

                        return (
                          <div
                            key={it.sku}
                            onClick={() => setActiveItemSku(it.sku)}
                            className={`p-3 rounded-xl border transition-all cursor-pointer flex justify-between items-center ${isSelected
                              ? 'bg-purple-50/80 border-purple-400 shadow-sm'
                              : 'bg-slate-50 border-slate-200 hover:bg-slate-100/70'
                              }`}
                          >
                            <div>
                              <p className="font-bold text-xs text-slate-800">{it.name || it.sku}</p>
                              <p className="text-[11px] font-mono text-slate-400 mt-0.5">SKU: {it.sku}</p>
                            </div>
                            <div className="text-right">
                              <span
                                className={`text-xs font-bold px-2 py-0.5 rounded-full border ${isDone
                                  ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                                  : 'bg-amber-100 text-amber-800 border-amber-300'
                                  }`}
                              >
                                {filledCount} / {requiredCount} máy
                              </span>
                              {isDone && <p className="text-[10px] text-emerald-600 font-bold mt-0.5">✓ Đủ mã</p>}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Form nạp IMEI cho sản phẩm đang chọn */}
                    {activeItemSku && (() => {
                      const activeItem = currentTicketItems.find((it) => it.sku === activeItemSku);
                      if (!activeItem) return null;
                      const filledCount = (activeItem.imeis || []).length;
                      const requiredCount = Number(activeItem.qty) || 1;
                      const isDone = filledCount >= requiredCount;

                      return (
                        <div className="border-t border-slate-100 pt-4 space-y-3">
                          <div className="flex justify-between items-center">
                            <label className="block text-xs font-bold text-slate-700">
                              Quét / Nhập mã IMEI máy thứ {filledCount + 1}:
                            </label>
                            <button
                              type="button"
                              onClick={() => handleAutoFillImeisForItem(activeItemSku)}
                              className="text-[11px] text-purple-700 hover:underline font-bold flex items-center space-x-1 cursor-pointer"
                            >
                              <Zap className="w-3 h-3 text-amber-500" />
                              <span>Nạp nhanh mã test</span>
                            </button>
                          </div>

                          <form onSubmit={handleAddImeiToCurrentItem} className="space-y-2">
                            <div className="flex gap-2">
                              <input
                                type="text"
                                value={imeiInput}
                                disabled={isDone}
                                onChange={(e) => setImeiInput(e.target.value.replace(/\s+/g, ''))}
                                placeholder={isDone ? 'Đã nạp đủ số lượng máy này' : 'Nhập mã IMEI (15 số)...'}
                                className="flex-1 bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-mono text-purple-700 font-bold outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-100 tracking-wider disabled:bg-slate-100 disabled:text-slate-400"
                              />
                              <button
                                type="submit"
                                disabled={isDone}
                                className={`px-4 py-2.5 font-bold rounded-xl text-xs transition shadow-md flex items-center justify-center space-x-1 cursor-pointer ${isDone
                                  ? 'bg-slate-200 text-slate-400 cursor-not-allowed shadow-none'
                                  : 'bg-purple-600 hover:bg-purple-700 text-white shadow-purple-600/20'
                                  }`}
                              >
                                <Plus className="w-4 h-4" />
                                <span>Thêm</span>
                              </button>
                            </div>
                            <p className="text-[11px] text-slate-400">
                              * Điện thoại yêu cầu 15 chữ số IMEI chuẩn. Hệ thống tự kiểm tra tính hợp lệ và chống trùng lặp.
                            </p>
                          </form>
                        </div>
                      );
                    })()}
                  </div>
                </div>

                {/* CỘT PHẢI (7 cols): Danh sách các mã IMEI đã nạp cho từng sản phẩm */}
                <div className="lg:col-span-7">
                  <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 space-y-4">
                    <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                      <div>
                        <h4 className="font-bold text-slate-800 text-sm uppercase tracking-wider">
                          Danh Sách Mã Serial / IMEI Đã Nạp
                        </h4>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Tiến độ phiếu: <b>{currentTicketItems.reduce((s, it) => s + (it.imeis?.length || 0), 0)} / {currentTicketItems.reduce((s, it) => s + (Number(it.qty) || 1), 0)} chiếc</b>
                        </p>
                      </div>

                      {isTicketFullyFilled ? (
                        <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs px-3 py-1.5 rounded-xl font-bold flex items-center space-x-1">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                          <span>Đã nạp đủ 100% IMEI</span>
                        </span>
                      ) : (
                        <span className="bg-amber-50 text-amber-700 border border-amber-200 text-xs px-3 py-1.5 rounded-xl font-bold flex items-center space-x-1">
                          <Clock className="w-4 h-4 text-amber-600" />
                          <span>Chưa nạp đủ</span>
                        </span>
                      )}
                    </div>

                    <div className="space-y-4">
                      {currentTicketItems.map((it) => (
                        <div key={it.sku} className="bg-slate-50 rounded-xl p-3.5 border border-slate-200 space-y-2">
                          <div className="flex justify-between items-center">
                            <div>
                              <span className="font-bold text-slate-800 text-xs">{it.name || it.sku}</span>
                              <span className="text-[11px] text-slate-400 font-mono ml-2">({it.sku})</span>
                            </div>
                            <span className="text-xs font-semibold text-purple-700 bg-white px-2 py-0.5 rounded border border-purple-200">
                              Đã nạp: {(it.imeis || []).length} / {it.qty} máy
                            </span>
                          </div>

                          {/* Danh sách các mã IMEI của sản phẩm này */}
                          <div className="flex flex-wrap gap-1.5 min-h-[36px] bg-white p-2 rounded-lg border border-slate-200">
                            {(it.imeis || []).map((code) => (
                              <span
                                key={code}
                                className="inline-flex items-center space-x-1 bg-purple-50 text-purple-700 border border-purple-200 px-2 py-1 rounded font-mono text-xs font-bold"
                              >
                                <span>{code}</span>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveImeiFromItem(it.sku, code)}
                                  className="text-slate-400 hover:text-rose-600 transition ml-1"
                                  title="Xóa mã này"
                                >
                                  &times;
                                </button>
                              </span>
                            ))}
                            {(!it.imeis || it.imeis.length === 0) && (
                              <span className="text-xs text-slate-400 italic py-1">
                                Chưa nạp mã IMEI nào cho sản phẩm này.
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>

                    {isTicketFullyFilled && (
                      <div className="bg-emerald-50 border border-emerald-300 rounded-xl p-3 flex justify-between items-center text-xs text-emerald-900">
                        <span className="font-bold flex items-center space-x-1">
                          <Check className="w-4 h-4 text-emerald-600" />
                          <span>Tất cả mặt hàng đã được nạp đủ mã IMEI! Sẵn sàng gửi duyệt lại.</span>
                        </span>
                        <button
                          type="button"
                          onClick={handleSubmitTicketToStage2}
                          className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg transition shadow-sm cursor-pointer"
                        >
                          Gửi duyệt lại &rarr;
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ===================== NỘI DUNG 3: LỊCH SỬ CÁC PHIẾU NHẬP KHO ===================== */}
      {subTab === 'history' && (
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="font-bold text-slate-800 text-base">Danh Sách Phiếu Nhập Kho</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Theo dõi tiến trình 2 bước: Duyệt số lượng &rarr; Nạp IMEI &rarr; Duyệt lại &rarr; Tăng tồn kho.
              </p>
            </div>
            <button
              onClick={() => setSubTab('create')}
              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition shadow-sm flex items-center space-x-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Tạo phiếu nhập mới</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead className="bg-slate-50 text-slate-500 text-xs uppercase font-semibold">
                <tr>
                  <th className="p-3.5">Mã phiếu &amp; Thời gian</th>
                  <th className="p-3.5">Người tạo</th>
                  <th className="p-3.5">Quy mô nhập</th>
                  <th className="p-3.5">Tiến trình quy trình</th>
                  <th className="p-3.5">Tác động tồn kho</th>
                  <th className="p-3.5 text-right">Chi tiết</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {importTickets.map((t) => {
                  const isExpanded = expandedTicketId === t.id;
                  const ticketTotalQty = (t.items || []).reduce(
                    (sum, it) => sum + (Number(it.qty) || it.imeis?.length || 1),
                    0
                  );
                  const imeisEnteredCount = (t.items || []).reduce(
                    (sum, it) => sum + (it.imeis?.length || 0),
                    0
                  );

                  return (
                    <React.Fragment key={t.id}>
                      <tr className="hover:bg-slate-50/70 transition-colors">
                        <td className="p-3.5">
                          <p className="font-mono font-bold text-emerald-700">{t.id}</p>
                          <p className="text-[11px] text-slate-400 mt-0.5">{t.createdAt || '24/10/2026'}</p>
                        </td>
                        <td className="p-3.5 text-xs text-slate-700 font-medium">{t.creator}</td>
                        <td className="p-3.5">
                          <p className="font-semibold text-slate-800 text-xs">{t.summary}</p>
                          <p className="text-[11px] text-slate-400 mt-0.5">
                            {t.items?.length || 1} dòng sản phẩm &bull; {ticketTotalQty} chiếc
                          </p>
                        </td>
                        <td className="p-3.5">
                          <span
                            className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-xs font-semibold ${t.status === 'Chờ duyệt số lượng' || t.status === 'Chờ duyệt'
                              ? 'bg-amber-50 text-amber-700 border border-amber-200'
                              : t.status === 'Chờ nạp IMEI'
                                ? 'bg-blue-50 text-blue-700 border border-blue-200 font-bold'
                                : t.status === 'Chờ duyệt IMEI'
                                  ? 'bg-purple-50 text-purple-700 border border-purple-200 font-bold animate-pulse'
                                  : t.status === 'Đã nhập kho' || t.status === 'Đã duyệt'
                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold'
                                    : 'bg-rose-50 text-rose-700 border border-rose-200'
                              }`}
                          >
                            {(t.status === 'Chờ duyệt số lượng' || t.status === 'Chờ duyệt') && <span>⏳ 1. Chờ QL duyệt SL</span>}
                            {t.status === 'Chờ nạp IMEI' && <span>📲 2. Chờ NV nạp IMEI ({imeisEnteredCount}/{ticketTotalQty})</span>}
                            {t.status === 'Chờ duyệt IMEI' && <span>🔍 3. Chờ QL duyệt lại</span>}
                            {(t.status === 'Đã nhập kho' || t.status === 'Đã duyệt') && (
                              <>
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                <span>✓ 4. Đã nhập kho</span>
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
                            className={`text-xs font-bold px-2 py-0.5 rounded border ${t.status === 'Đã nhập kho' || t.status === 'Đã duyệt'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-slate-100 text-slate-500 border-slate-200'
                              }`}
                          >
                            {t.status === 'Đã nhập kho' || t.status === 'Đã duyệt'
                              ? `+${ticketTotalQty} Tồn kho (Đã cộng)`
                              : `+${ticketTotalQty} (Chưa cộng - Chờ duyệt xong)`}
                          </span>
                        </td>
                        <td className="p-3.5 text-right space-x-2">
                          {t.status === 'Chờ nạp IMEI' && (
                            <button
                              type="button"
                              onClick={() => handleOpenTicketToEnterImei(t)}
                              className="px-2.5 py-1 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-xs font-bold transition shadow-xs cursor-pointer inline-flex items-center space-x-1"
                            >
                              <ScanBarcode className="w-3 h-3" />
                              <span>Nạp IMEI</span>
                            </button>
                          )}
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

                      {/* Vùng mở rộng xem chi tiết các mặt hàng trong phiếu nhập */}
                      {isExpanded && t.items && t.items.length > 0 && (
                        <tr className="bg-slate-50/80">
                          <td colSpan={6} className="p-4 pl-10 border-b border-slate-200">
                            <div className="bg-white rounded-xl p-3.5 border border-slate-200 space-y-2.5">
                              <p className="text-xs font-bold text-slate-700 flex items-center space-x-1.5">
                                <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                                <span>Chi tiết mặt hàng và tiến độ nạp mã IMEI phiếu {t.id}:</span>
                              </p>
                              <div className="space-y-2 text-xs">
                                {t.items.map((it, idx) => (
                                  <div
                                    key={idx}
                                    className="bg-slate-50 p-2.5 rounded-lg border border-slate-200 flex flex-col sm:flex-row justify-between sm:items-center gap-2"
                                  >
                                    <div>
                                      <span className="font-bold text-slate-800">{it.name || it.sku}</span>
                                      <span className="text-slate-400 font-mono ml-2">({it.sku})</span>
                                      <span className="ml-3 font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                                        SL: {it.qty} chiếc
                                      </span>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <span className="text-slate-500 text-[11px]">
                                        Mã IMEI ({it.imeis?.length || 0}/{it.qty}):
                                      </span>
                                      {(it.imeis || []).map((code) => (
                                        <span
                                          key={code}
                                          className="font-mono text-[11px] font-bold bg-white text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded shadow-2xs"
                                        >
                                          {code}
                                        </span>
                                      ))}
                                      {(!it.imeis || it.imeis.length === 0) && (
                                        <span className="text-slate-400 italic text-[11px]">
                                          (Chưa nạp mã IMEI)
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
                {importTickets.length === 0 && (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-slate-400 text-xs">
                      Chưa có phiếu nhập kho nào. Hãy bấm "Tạo phiếu nhập mới" để bắt đầu.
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
