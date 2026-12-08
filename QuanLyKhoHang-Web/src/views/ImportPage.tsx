import React, { useState, useMemo, useEffect } from 'react';
import {
  ArrowDownRight, Plus, Trash2, FileText, Building2, UserCheck, Check,
  Lock, Clock, Sparkles, Eye, CheckCircle2, XCircle, PackagePlus,
  Boxes, ScanBarcode, Send, Zap, Smartphone, AlertCircle, X,
  ShieldCheck, FileSpreadsheet, ExternalLink, RefreshCw, QrCode as QrIcon,
  Search, RotateCcw,
} from 'lucide-react';
import { Product, Supplier, Receipt, User, getProductTrackingMeta } from '../types';
import SerialTraceModal from '../components/SerialTraceModal';
import QRCodeModal from '../components/common/QRCodeModal';
import { CurrencyInput } from '../components/common/CurrencyInput';
import PageBanner from '../components/PageBanner';
import Pagination from '../components/Pagination';

interface ImportPageProps {
  products?: Product[];
  suppliers?: Supplier[];
  approvals?: Receipt[];
  devices?: any[];
  onSaveReceipt?: (receiptInfo: any) => Promise<void> | void;
  onSubmitTicketImeis?: (ticketId: string | number, updatedItems: any[]) => Promise<boolean | void> | void;
  showAlert?: (msg: string) => void;
  isMonthLocked?: boolean;
  goTo?: (tab: string) => void;
  currentUser?: User | null;
  isManager?: boolean;
}

export default function ImportPage({
  products = [],
  suppliers = [],
  approvals = [],
  devices = [],
  onSaveReceipt,
  onSubmitTicketImeis,
  showAlert,
  isMonthLocked = false,
  goTo,
  currentUser,
  isManager = false
}: ImportPageProps) {
  // Chế độ xem: 'history' (Lịch sử) | 'enter_imei' (NV nạp mã IMEI - B3)
  const [subTab, setSubTab] = useState('history');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  // Hàm tự động phát sinh mã phiếu nhập hàng chống trùng
  const generateNewReceiptCode = () => {
    const today = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const rand = Math.floor(1000 + Math.random() * 9000);
    return `PNK-${today}-${rand}`;
  };

  // Form Lập phiếu nhập (Bước 1)
  const [receiptCode, setReceiptCode] = useState(generateNewReceiptCode());
  const [receiptDate, setReceiptDate] = useState(new Date().toISOString().slice(0, 10));
  const [warehouseLocation, setWarehouseLocation] = useState('Kho chính - Kho hàng thông minh (Zone A)');
  const [selectedSupplier, setSelectedSupplier] = useState('');
  const [selectedSku, setSelectedSku] = useState('');
  const [importQty, setImportQty] = useState(1);
  const [importUnitPrice, setImportUnitPrice] = useState<number>(0);

  // Danh sách mặt hàng trong phiếu đang lập: [{ sku, name, category, qty, unitPrice, totalPrice, supplier, imeis: [] }]
  const [pendingItems, setPendingItems] = useState<any[]>([]);
  const [expandedTicketId, setExpandedTicketId] = useState<string | number | null>(null);

  // State cho Bước 3: Nạp mã IMEI / Serial vào phiếu đã duyệt
  const [activeImeiTicketId, setActiveImeiTicketId] = useState<string | number | null>(null);
  const [activeItemSku, setActiveItemSku] = useState<string | null>(null);
  const [imeiInput, setImeiInput] = useState('');
  const [batchImeiInput, setBatchImeiInput] = useState('');
  const [isBatchModalOpen, setIsBatchModalOpen] = useState(false);
  const [imeiSearchTerm, setImeiSearchTerm] = useState('');
  const [imeiStatusFilter, setImeiStatusFilter] = useState<'ALL' | 'PENDING' | 'CONFIRMED'>('ALL');
  // Lưu tạm các mặt hàng đang nạp IMEI của phiếu đang chọn: map từ ticketId -> items
  const [ticketItemsMap, setTicketItemsMap] = useState<Record<string, any[]>>({});

  // State cho Đối soát Danh sách IMEI của NCC (Packing list 100% Match) & Truy vết
  const [isReconcileModalOpen, setIsReconcileModalOpen] = useState(false);
  const [supplierPackingListText, setSupplierPackingListText] = useState('');
  const [scannedListText, setScannedListText] = useState('');
  const [reconcileResult, setReconcileResult] = useState<{
    supplierImeis: string[];
    scannedImeis: string[];
    matched: string[];
    missingFromScanned: string[];
    unexpectedInScanned: string[];
    matchRate: number;
  } | null>(null);
  const [traceModalSerial, setTraceModalSerial] = useState<string | null>(null);
  const [qrModalData, setQrModalData] = useState<{
    isOpen: boolean;
    title: string;
    subtitle?: string;
    value: string;
    badgeText?: string;
    badgeColor?: 'emerald' | 'blue' | 'amber' | 'purple';
  } | null>(null);

  // Chỉ lấy các sản phẩm đang mở bán / đang kinh doanh (không lấy sản phẩm đã ngừng bán)
  const activeProducts = useMemo(() => {
    return products.filter((p) => p.status !== 'stopped' && (p as any).rawStatus !== 'NGUNG_BAN');
  }, [products]);

  const selectedSupplierObj = useMemo(() => {
    if (!selectedSupplier) return null;
    return (
      suppliers.find(
        (s) =>
          s.name === selectedSupplier ||
          s.supplierName === selectedSupplier ||
          String(s.dbId ?? s.id) === selectedSupplier
      ) || null
    );
  }, [suppliers, selectedSupplier]);

  // Chỉ hiển thị các sản phẩm thuộc Nhà cung cấp đã chọn
  const supplierActiveProducts = useMemo(() => {
    if (!selectedSupplier) return [];
    const targetName = selectedSupplier.trim().toLowerCase();
    return activeProducts.filter((p) => {
      if (selectedSupplierObj?.dbId != null && p.supplierId != null && String(p.supplierId) === String(selectedSupplierObj.dbId)) {
        return true;
      }
      return Boolean(p.supplierName && p.supplierName.trim().toLowerCase() === targetName);
    });
  }, [activeProducts, selectedSupplier, selectedSupplierObj]);

  const selectedProduct = useMemo(() => {
    if (!selectedSupplier || supplierActiveProducts.length === 0) return undefined;
    return supplierActiveProducts.find((p) => p.sku === selectedSku) || supplierActiveProducts[0];
  }, [selectedSupplier, supplierActiveProducts, selectedSku]);

  // Đồng bộ lại selectedSku khi đổi NCC hoặc danh sách sản phẩm của NCC thay đổi
  useEffect(() => {
    if (!selectedSupplier || supplierActiveProducts.length === 0) {
      setSelectedSku('');
      setImportUnitPrice(0);
      return;
    }
    if (!selectedSku || !supplierActiveProducts.some((p) => p.sku === selectedSku)) {
      setSelectedSku(supplierActiveProducts[0].sku || '');
      setImportUnitPrice(supplierActiveProducts[0].importPrice || supplierActiveProducts[0].price || 0);
    }
  }, [selectedSupplier, supplierActiveProducts, selectedSku]);

  // Khi đổi sản phẩm chọn ở dropdown, tự động cập nhật đơn giá gợi ý
  const handleSelectProduct = (sku: string) => {
    setSelectedSku(sku);
    const prod = supplierActiveProducts.find((p) => p.sku === sku);
    if (prod) {
      setImportUnitPrice(prod.importPrice || prod.price || 0);
    }
  };

  // Tìm kiếm phiếu nhập kho
  const [ticketSearchTerm, setTicketSearchTerm] = useState<string>('');

  // Lọc danh sách các phiếu Nhập kho (#PNK) từ approvals
  const importTickets = useMemo(() => {
    return approvals.filter((a) => a.type === 'Nhập kho' || a.receiptType === 'NHAP_KHO' || String(a.id).startsWith('#PNK'));
  }, [approvals]);

  // Tìm kiếm phiếu nhập kho theo mã phiếu, nhà cung cấp, người tạo, kho nhận, hoặc sản phẩm
  const filteredImportTickets = useMemo(() => {
    if (!ticketSearchTerm.trim()) return importTickets;
    const term = ticketSearchTerm.toLowerCase().trim();
    return importTickets.filter((t) => {
      const matchCode = String(t.code || t.id || '').toLowerCase().includes(term);
      const matchSupplier = String(t.supplierName || t.summary || '').toLowerCase().includes(term);
      const matchWarehouse = String(t.warehouseLocation || t.destination || '').toLowerCase().includes(term);
      const matchCreator = String(t.creator || '').toLowerCase().includes(term);
      const matchItems = (t.items || []).some((it) =>
        String(it.productName || it.name || it.sku || '').toLowerCase().includes(term)
      );
      return matchCode || matchSupplier || matchWarehouse || matchCreator || matchItems;
    });
  }, [importTickets, ticketSearchTerm]);

  // Phân trang phiếu nhập kho (History)
  const [importPage, setImportPage] = useState<number>(1);
  const [importPageSize, setImportPageSize] = useState<number>(10);
  const totalImportPages = Math.max(1, Math.ceil(filteredImportTickets.length / importPageSize));
  const paginatedImportTickets = useMemo(() => {
    const start = (importPage - 1) * importPageSize;
    return filteredImportTickets.slice(start, start + importPageSize);
  }, [filteredImportTickets, importPage, importPageSize]);

  // Các phiếu đang ở trạng thái 'Chờ nạp IMEI' (Bước 3: Chờ NV nhận hàng & nạp Serial/IMEI)
  const pendingImeiTickets = useMemo(() => {
    return importTickets.filter((t) => t.status === 'Chờ nạp IMEI' || t.rawStatus === 'CHO_NHAP_IMEI');
  }, [importTickets]);

  // Tổng số lượng thiết bị trong phiếu đang lập (Bước 1)
  const totalQuantity = useMemo(() => {
    return pendingItems.reduce((sum, item) => sum + (Number(item.qty) || 0), 0);
  }, [pendingItems]);

  // Hệ thống tự động tính tổng tiền phiếu nhập hàng
  const totalReceiptAmount = useMemo(() => {
    return pendingItems.reduce((sum, item) => sum + (Number(item.qty) || 0) * (Number(item.unitPrice) || 0), 0);
  }, [pendingItems]);

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val);
  };

  // Thêm sản phẩm, số lượng và đơn giá vào phiếu nhập (Bước 1)
  const handleAddProductToReceipt = (e?: React.FormEvent) => {
    e?.preventDefault?.();
    if (!selectedSupplier) {
      if (showAlert) showAlert('Vui lòng chọn Nhà cung cấp (NCC) trước khi chọn sản phẩm nhập!');
      return;
    }

    const qty = parseInt(String(importQty), 10);
    if (!qty || qty <= 0) {
      if (showAlert) showAlert('Vui lòng nhập số lượng hợp lệ (lớn hơn 0)!');
      return;
    }

    if (!selectedProduct) {
      if (showAlert) showAlert('Vui lòng chọn sản phẩm cần nhập!');
      return;
    }

    if (selectedProduct.status === 'stopped' || (selectedProduct as any).rawStatus === 'NGUNG_BAN') {
      if (showAlert) showAlert(`Sản phẩm "${selectedProduct.name}" đã ngừng bán, không thể nhập kho!`);
      return;
    }

    const price = Math.max(0, Number(importUnitPrice) || 0);
    const sup = selectedSupplier;

    setPendingItems((prev) => {
      const existingIndex = prev.findIndex((item) => item.sku === selectedProduct.sku);
      if (existingIndex >= 0) {
        const updated = [...prev];
        const newQty = updated[existingIndex].qty + qty;
        updated[existingIndex] = {
          ...updated[existingIndex],
          qty: newQty,
          unitPrice: price > 0 ? price : updated[existingIndex].unitPrice,
          totalPrice: newQty * (price > 0 ? price : updated[existingIndex].unitPrice),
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
          unitPrice: price,
          totalPrice: qty * price,
          supplier: sup,
          imeis: []
        }
      ];
    });

    setImportQty(1);
    if (showAlert) {
      showAlert(`Đã thêm ${qty} chiếc "${selectedProduct.name}" vào phiếu nhập (Đơn giá: ${formatCurrency(price)})!`);
    }
  };

  // Cập nhật số lượng của một mặt hàng trong phiếu (+1 hoặc -1)
  const handleUpdateItemQty = (sku: string, delta: number) => {
    setPendingItems((prev) =>
      prev
        .map((it) => {
          if (it.sku === sku) {
            const nextQty = it.qty + delta;
            return nextQty > 0
              ? { ...it, qty: nextQty, totalPrice: nextQty * (it.unitPrice || 0) }
              : null;
          }
          return it;
        })
        .filter(Boolean)
    );
  };

  // Cập nhật đơn giá trực tiếp trong bảng
  const handleUpdateItemUnitPrice = (sku: string, newPrice: number) => {
    const val = Math.max(0, newPrice);
    setPendingItems((prev) =>
      prev.map((it) => (it.sku === sku ? { ...it, unitPrice: val, totalPrice: it.qty * val } : it))
    );
  };

  // Xóa sản phẩm khỏi phiếu nhập
  const handleRemoveItemFromReceipt = (sku: string) => {
    setPendingItems((prev) => prev.filter((it) => it.sku !== sku));
    if (showAlert) showAlert('Đã xóa sản phẩm khỏi phiếu nhập.');
  };

  // BƯỚC 1: Nhân viên bấm xác nhận tạo phiếu nhập hàng gửi Quản lý duyệt
  const handleSubmitImportReceipt = () => {
    if (isMonthLocked) {
      if (showAlert) showAlert('Kỳ tháng hiện tại đang bị KHÓA SỔ! Không thể tạo phiếu nhập.');
      return;
    }

    if (!receiptCode?.trim()) {
      if (showAlert) showAlert('Vui lòng nhập hoặc tự sinh mã phiếu nhập hàng!');
      return;
    }

    if (pendingItems.length === 0) {
      if (showAlert) showAlert('Phiếu nhập chưa có sản phẩm nào. Vui lòng thêm mặt hàng và số lượng trước khi xác nhận!');
      return;
    }

    if (onSaveReceipt) {
      onSaveReceipt({
        type: 'import',
        code: receiptCode.trim(),
        receiptCode: receiptCode.trim(),
        receiptDate,
        warehouseLocation: warehouseLocation.trim(),
        destination: warehouseLocation.trim(),
        supplierName: selectedSupplier,
        items: pendingItems,
        totalAmount: totalReceiptAmount
      });

      setPendingItems([]);
      setSelectedSupplier('');
      setSelectedSku('');
      setImportUnitPrice(0);
      setReceiptCode(generateNewReceiptCode());
      setIsCreateModalOpen(false);
      setSubTab('history');
    } else if (showAlert) {
      showAlert(`Đã tạo phiếu nhập ${receiptCode} thành công! Phiếu đang chờ Quản lý duyệt.`);
      setIsCreateModalOpen(false);
      setSubTab('history');
    }
  };

  // Helper lấy thông tin theo dõi chuẩn của sản phẩm (IMEI, Serial hoặc Theo số lượng)
  const getItemMeta = (item: any) => {
    const matchedProduct = products.find((p) => p.sku === item?.sku || (item?.productId && p.id === item.productId));
    return getProductTrackingMeta(matchedProduct || item);
  };

  // Helper kiểm tra thiết bị có phải là điện thoại thông minh (bắt buộc IMEI 15 số) không
  const isSmartphoneItem = (item: any) => {
    return getItemMeta(item).kind === 'PHONE';
  };

  // ================== LOGIC CHO BƯỚC 3: NHÂN VIÊN NHẬN HÀNG & NẠP SERIAL / IMEI ==================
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

  // Tập hợp toàn bộ mã IMEI/Serial đã tồn tại trong kho (chuẩn hóa chữ hoa)
  const buildWarehouseSerialSet = () => {
    return new Set(
      (devices || [])
        .map((d: any) => String(d?.imei || d?.serialNumber || '').trim().toUpperCase())
        .filter(Boolean)
    );
  };

  // Sinh 1 mã Serial/IMEI duy nhất không trùng kho và không trùng trong cùng phiếu
  const generateUniqueSerialCode = (
    isPhone: boolean,
    cleanSku: string,
    seqIndex: number,
    usedSet: Set<string>
  ): string => {
    let code = '';
    let attempts = 0;
    do {
      attempts++;
      if (isPhone) {
        // 15 chữ số IMEI chuẩn (86 + 13 chữ số ngẫu nhiên)
        const rand13 = Math.floor(1000000000000 + Math.random() * 9000000000000);
        code = `86${rand13}`;
      } else {
        const seq = String(seqIndex).padStart(3, '0');
        const randStr = Math.random().toString(36).substring(2, 7).toUpperCase();
        code = `SN-${cleanSku}-${seq}-${randStr}`;
      }
    } while (usedSet.has(code) && attempts < 200);

    usedSet.add(code);
    return code;
  };

  // Helper lấy hoặc tự động khởi tạo danh sách IMEI chuẩn do NCC gửi (Packing list)
  const getOrInitSupplierImeis = (item: any, sharedUsedSet?: Set<string>): string[] => {
    const usedSet = sharedUsedSet || buildWarehouseSerialSet();
    if (item.supplierImeis && Array.isArray(item.supplierImeis) && item.supplierImeis.length > 0) {
      item.supplierImeis.forEach((c: string) => usedSet.add(String(c).trim().toUpperCase()));
      return item.supplierImeis;
    }
    if (item.imeis && Array.isArray(item.imeis) && item.imeis.length > 0) {
      item.imeis.forEach((c: string) => usedSet.add(String(c).trim().toUpperCase()));
      return [...item.imeis];
    }
    const targetCount = Number(item.qty || item.quantity) || 1;
    const isPhone = isSmartphoneItem(item);
    const cleanSku = (item.sku || 'PRD').replace(/[^A-Za-z0-9]/g, '').slice(0, 8).toUpperCase();
    const codes: string[] = [];
    for (let i = 1; i <= targetCount; i++) {
      codes.push(generateUniqueSerialCode(isPhone, cleanSku, i, usedSet));
    }
    return codes;
  };

  // Mở phiếu để nhân viên nhận hàng và đối chiếu danh sách IMEI từ NCC
  const handleOpenTicketToEnterImei = (ticket: any) => {
    setActiveImeiTicketId(ticket.id);
    setActiveItemSku(ticket.items?.[0]?.sku || null);
    setImeiInput('');
    setImeiSearchTerm('');
    setImeiStatusFilter('ALL');
    if (!ticketItemsMap[ticket.id]) {
      const sharedUsedSet = buildWarehouseSerialSet();
      (ticket.items || []).forEach((it: any) => {
        (it.imeis || []).forEach((c: string) => sharedUsedSet.add(String(c).trim().toUpperCase()));
        (it.supplierImeis || []).forEach((c: string) => sharedUsedSet.add(String(c).trim().toUpperCase()));
      });
      const clonedItems = (ticket.items || []).map((it: any) => {
        const supplierImeis = getOrInitSupplierImeis(it, sharedUsedSet);
        return {
          ...it,
          supplierImeis: supplierImeis,
          imeis: it.imeis && Array.isArray(it.imeis) && it.imeis.length > 0 ? it.imeis : []
        };
      });
      setTicketItemsMap((prev) => ({
        ...prev,
        [ticket.id]: clonedItems
      }));
    }
    setSubTab('enter_imei');
  };

  // Xác nhận hoặc hủy xác nhận 1 mã IMEI từ danh sách NCC
  const handleToggleConfirmImei = (sku: string, code: string) => {
    if (!activeImeiTicketId) return;
    const targetItem = currentTicketItems.find((it) => it.sku === sku);
    if (!targetItem) return;

    const currentConfirmed: string[] = targetItem.imeis || [];
    const isAlreadyConfirmed = currentConfirmed.includes(code);
    const maxQty = Number(targetItem.qty) || 1;

    let newConfirmed: string[];
    if (isAlreadyConfirmed) {
      newConfirmed = currentConfirmed.filter((c: string) => c !== code);
      if (showAlert) showAlert(`Đã hủy xác nhận mã ${code}.`);
    } else {
      if (currentConfirmed.length >= maxQty) {
        if (showAlert) showAlert(`Sản phẩm "${targetItem.name}" đã xác nhận đủ số lượng (${maxQty}/${maxQty})!`);
        return;
      }
      const normCode = String(code).trim().toUpperCase();
      if (buildWarehouseSerialSet().has(normCode)) {
        if (showAlert) showAlert(`Mã ${normCode} đã tồn tại trong hệ thống kho! Vui lòng cập nhật hoặc nhập mã khác.`);
        return;
      }
      const usedByOtherItem = currentTicketItems.some(
        (it) => it.sku !== sku && (it.imeis || []).some((c: string) => String(c).trim().toUpperCase() === normCode)
      );
      if (usedByOtherItem) {
        if (showAlert) showAlert(`Mã ${normCode} đã được gán cho sản phẩm khác trong cùng phiếu!`);
        return;
      }
      newConfirmed = [...currentConfirmed, code];
      if (showAlert) showAlert(`✓ Đã xác nhận mã ${code} từ NCC!`);
    }

    const updatedItems = currentTicketItems.map((it) => {
      if (it.sku === sku) {
        return { ...it, imeis: newConfirmed };
      }
      return it;
    });

    setTicketItemsMap((prev) => ({
      ...prev,
      [activeImeiTicketId]: updatedItems
    }));
  };

  // Xác nhận TẤT CẢ các mã trong danh sách NCC gửi (kiểm nhận nguyên đai kiện)
  const handleConfirmAllImeis = (sku: string) => {
    if (!activeImeiTicketId) return;
    const targetItem = currentTicketItems.find((it) => it.sku === sku);
    if (!targetItem) return;

    const warehouseSet = buildWarehouseSerialSet();
    const otherTicketSet = new Set(
      currentTicketItems
        .filter((it) => it.sku !== sku)
        .flatMap((it) => (it.imeis || []).map((c: string) => String(c).trim().toUpperCase()))
    );
    const supplierList: string[] = targetItem.supplierImeis || getOrInitSupplierImeis(targetItem);
    const maxQty = Number(targetItem.qty) || 1;
    const isPhone = isSmartphoneItem(targetItem);
    const cleanSku = (sku || 'PRD').replace(/[^A-Za-z0-9]/g, '').slice(0, 8).toUpperCase();
    const usedSet = new Set<string>([...warehouseSet, ...otherTicketSet]);

    // Đảm bảo không có mã nào trùng kho hoặc trùng mặt hàng khác trong phiếu
    const normalizedSupplierList = supplierList.map((c, idx) => {
      const norm = String(c).trim().toUpperCase();
      if (usedSet.has(norm)) {
        return generateUniqueSerialCode(isPhone, cleanSku, idx + 1, usedSet);
      }
      usedSet.add(norm);
      return norm;
    });
    const codesToConfirm = normalizedSupplierList.slice(0, maxQty);

    const updatedItems = currentTicketItems.map((it) => {
      if (it.sku === sku) {
        return {
          ...it,
          supplierImeis: normalizedSupplierList,
          imeis: codesToConfirm
        };
      }
      return it;
    });

    setTicketItemsMap((prev) => ({
      ...prev,
      [activeImeiTicketId]: updatedItems
    }));

    if (showAlert) showAlert(`✓ Đã xác nhận toàn bộ ${codesToConfirm.length} mã IMEI từ NCC cho "${targetItem.name}"!`);
  };

  // Bỏ xác nhận tất cả các mã cho mặt hàng đang chọn
  const handleUnconfirmAllImeis = (sku: string) => {
    if (!activeImeiTicketId) return;
    const targetItem = currentTicketItems.find((it) => it.sku === sku);
    if (!targetItem) return;

    const updatedItems = currentTicketItems.map((it) => {
      if (it.sku === sku) {
        return { ...it, imeis: [] };
      }
      return it;
    });

    setTicketItemsMap((prev) => ({
      ...prev,
      [activeImeiTicketId]: updatedItems
    }));

    if (showAlert) showAlert(`Đã bỏ xác nhận tất cả mã cho "${targetItem.name}".`);
  };

  // Cập nhật danh sách mã IMEI do NCC gửi (khi dán Packing List mới)
  const handleSaveSupplierPackingList = () => {
    if (!activeImeiTicketId || !activeItemSku || !batchImeiInput.trim()) return;
    const targetItem = currentTicketItems.find((it) => it.sku === activeItemSku);
    if (!targetItem) return;

    const rawCodes = Array.from(new Set(
      batchImeiInput
        .split(/[\n,;]+/)
        .map((c) => c.trim().toUpperCase().replace(/\s+/g, ''))
        .filter(Boolean)
    ));

    if (rawCodes.length === 0) {
      if (showAlert) showAlert('Vui lòng nhập ít nhất một mã IMEI/Serial!');
      return;
    }

    const updatedItems = currentTicketItems.map((it) => {
      if (it.sku === activeItemSku) {
        return {
          ...it,
          supplierImeis: rawCodes,
          imeis: (it.imeis || []).filter((c: string) => rawCodes.includes(c))
        };
      }
      return it;
    });

    setTicketItemsMap((prev) => ({
      ...prev,
      [activeImeiTicketId]: updatedItems
    }));

    setBatchImeiInput('');
    setIsBatchModalOpen(false);
    if (showAlert) {
      showAlert(`Đã cập nhật danh sách gồm ${rawCodes.length} mã IMEI từ NCC cho "${targetItem.name}"!`);
    }
  };

  // Thêm 1 mã IMEI/Serial vào sản phẩm đang nạp
  const handleAddImeiToCurrentItem = (e?: React.FormEvent, customCode: string | null = null) => {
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
      if (showAlert) showAlert(`Sản phẩm "${targetItem.name}" đã kiểm tra và nạp đủ số lượng (${maxQty}/${maxQty})!`);
      return;
    }

    // Kiểm tra trùng trong phiếu này
    const allImeisInTicket = currentTicketItems.flatMap((it) => (it.imeis || []).map((c: string) => String(c).trim().toUpperCase()));
    if (allImeisInTicket.includes(code)) {
      if (showAlert) showAlert(`Mã ${code} đã tồn tại trong phiếu nhập này!`);
      return;
    }

    // Kiểm tra trùng với thiết bị đang có trong kho
    if (buildWarehouseSerialSet().has(code)) {
      if (showAlert) showAlert(`Mã ${code} đã tồn tại trong kho (thuộc thiết bị khác)!`);
      return;
    }

    // Kiểm tra định dạng nếu là điện thoại thông minh: Phải đủ 15 chữ số IMEI chuẩn
    const isPhone = isSmartphoneItem(targetItem);

    if (isPhone && !/^\d{15}$/.test(code)) {
      if (showAlert) showAlert('Thiết bị là Điện thoại thông minh: Mã IMEI bắt buộc phải gồm đúng 15 chữ số!');
      return;
    }

    if (!isPhone && code.length < 3) {
      if (showAlert) showAlert('Mã Serial Number phải có ít nhất 3 ký tự!');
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
    if (showAlert) showAlert(`Đã ghi nhận mã ${code} cho "${targetItem.name}"!`);
  };

  // Nạp hàng loạt danh sách mã Serial / IMEI
  const handleBatchAddImeis = () => {
    if (!activeImeiTicketId || !activeItemSku || !batchImeiInput.trim()) return;

    const targetItem = currentTicketItems.find((it) => it.sku === activeItemSku);
    if (!targetItem) return;

    const rawCodes = batchImeiInput
      .split(/[\n,;]+/)
      .map((c) => c.trim().toUpperCase().replace(/\s+/g, ''))
      .filter(Boolean);

    if (rawCodes.length === 0) {
      if (showAlert) showAlert('Vui lòng nhập ít nhất một mã!');
      return;
    }

    const isPhone = isSmartphoneItem(targetItem);
    const maxQty = Number(targetItem.qty) || 1;
    let currentList = [...(targetItem.imeis || [])];
    const allImeisInTicket = new Set(
      currentTicketItems.flatMap((it) => (it.imeis || []).map((c: string) => String(c).trim().toUpperCase()))
    );
    const existingInWarehouse = buildWarehouseSerialSet();

    let addedCount = 0;
    for (const code of rawCodes) {
      if (currentList.length >= maxQty) break;
      if (currentList.includes(code) || allImeisInTicket.has(code) || existingInWarehouse.has(code)) continue;

      if (isPhone && !/^\d{15}$/.test(code)) continue;
      if (!isPhone && code.length < 3) continue;

      currentList.push(code);
      allImeisInTicket.add(code);
      addedCount++;
    }

    const updatedItems = currentTicketItems.map((it) => {
      if (it.sku === activeItemSku) {
        return { ...it, imeis: currentList };
      }
      return it;
    });

    setTicketItemsMap((prev) => ({
      ...prev,
      [activeImeiTicketId]: updatedItems
    }));

    setBatchImeiInput('');
    setIsBatchModalOpen(false);
    if (showAlert) {
      showAlert(`Đã nạp thành công ${addedCount} mã hợp lệ cho "${targetItem.name}"!`);
    }
  };

  // Xóa 1 mã IMEI đã nạp
  const handleRemoveImeiFromItem = (sku: string, code: string) => {
    const updatedItems = currentTicketItems.map((it) => {
      if (it.sku === sku) {
        return {
          ...it,
          imeis: (it.imeis || []).filter((c: string) => c !== code)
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

  // Thực hiện đối soát giữa danh sách NCC cung cấp và danh sách thực tế quét
  const handleRunReconciliation = () => {
    const supplierCodes = Array.from(new Set(
      supplierPackingListText
        .split(/[\n,;]+/)
        .map((c) => c.trim().toUpperCase().replace(/\s+/g, ''))
        .filter(Boolean)
    ));

    const targetItem = currentTicketItems.find((it) => it.sku === activeItemSku);
    const currentScannedInTicket = targetItem?.imeis || [];

    const manualScanned = scannedListText.trim()
      ? scannedListText.split(/[\n,;]+/).map((c) => c.trim().toUpperCase().replace(/\s+/g, '')).filter(Boolean)
      : [];

    const combinedScanned = Array.from(new Set([...currentScannedInTicket, ...manualScanned]));

    const matched = combinedScanned.filter((code) => supplierCodes.includes(code));
    const missingFromScanned = supplierCodes.filter((code) => !combinedScanned.includes(code));
    const unexpectedInScanned = combinedScanned.filter((code) => !supplierCodes.includes(code));
    const matchRate = supplierCodes.length > 0 ? Math.round((matched.length / supplierCodes.length) * 100) : 0;

    setReconcileResult({
      supplierImeis: supplierCodes,
      scannedImeis: combinedScanned,
      matched,
      missingFromScanned,
      unexpectedInScanned,
      matchRate,
    });
  };

  // Nạp dữ liệu mẫu chuẩn từ NCC theo đúng số lượng mặt hàng trong phiếu (Demo đối soát 100% khớp)
  const handleLoadSampleReconciliationData = (count?: number) => {
    const targetItem = currentTicketItems.find((it) => it.sku === activeItemSku);
    const targetCount = count ?? (Number(targetItem?.qty) || 10);
    const isPhone = targetItem ? isSmartphoneItem(targetItem) : false;
    const cleanSku = (activeItemSku || 'PRD').replace(/[^A-Za-z0-9]/g, '').slice(0, 8).toUpperCase();

    const usedSet = buildWarehouseSerialSet();
    currentTicketItems.forEach((it) => {
      if (it.sku !== activeItemSku) {
        (it.imeis || []).forEach((c: string) => usedSet.add(String(c).trim().toUpperCase()));
      }
    });

    const codes: string[] = [];
    for (let i = 1; i <= targetCount; i++) {
      codes.push(generateUniqueSerialCode(isPhone, cleanSku, i, usedSet));
    }

    const fullText = codes.join('\n');
    setSupplierPackingListText(fullText);
    setScannedListText(fullText);
    if (showAlert) showAlert(`Đã nạp mẫu danh sách ${targetCount} mã ${isPhone ? 'IMEI' : 'Serial'} xuất xưởng từ NCC! Bấm "Tiến hành đối soát" để kiểm tra.`);
  };

  // Áp dụng danh sách mã đã đối soát 100% khớp vào phiếu nhập
  const handleApplyReconciledList = () => {
    if (!activeImeiTicketId || !activeItemSku || !reconcileResult) return;
    const targetItem = currentTicketItems.find((it) => it.sku === activeItemSku);
    if (!targetItem) return;

    const maxQty = Number(targetItem.qty) || 1;
    const warehouseSet = buildWarehouseSerialSet();
    const otherTicketSet = new Set(
      currentTicketItems
        .filter((it) => it.sku !== activeItemSku)
        .flatMap((it) => (it.imeis || []).map((c: string) => String(c).trim().toUpperCase()))
    );
    const conflictingCodes = reconcileResult.matched
      .map((c) => String(c).trim().toUpperCase())
      .filter((c) => warehouseSet.has(c) || otherTicketSet.has(c));

    if (conflictingCodes.length > 0) {
      if (showAlert) {
        showAlert(`Phát hiện ${conflictingCodes.length} mã đã tồn tại trong kho hoặc ở sản phẩm khác (${conflictingCodes[0]}). Vui lòng kiểm tra lại!`);
      }
      return;
    }

    const validCodes = reconcileResult.matched.slice(0, maxQty);

    const updatedItems = currentTicketItems.map((it) => {
      if (it.sku === activeItemSku) {
        return { ...it, imeis: validCodes };
      }
      return it;
    });

    setTicketItemsMap((prev) => ({
      ...prev,
      [activeImeiTicketId]: updatedItems,
    }));

    setIsReconcileModalOpen(false);
    if (showAlert) {
      showAlert(`Đã đồng bộ thành công ${validCodes.length} mã đã đối soát 100% khớp từ NCC vào phiếu nhập!`);
    }
  };

  // Nạp tự động test nhanh mã IMEI cho mặt hàng đang chọn
  const handleAutoFillImeisForItem = (sku: string) => {
    const targetItem = currentTicketItems.find((it) => it.sku === sku);
    if (!targetItem) return;

    const meta = getItemMeta(targetItem);
    if (!meta.isSerialized) {
      if (showAlert) showAlert(`Sản phẩm "${targetItem.name || sku}" quản lý theo số lượng, không sử dụng mã IMEI/Serial!`);
      return;
    }

    const maxQty = Number(targetItem.qty) || 1;
    const currentList = [...(targetItem.imeis || [])];
    const need = maxQty - currentList.length;

    if (need <= 0) {
      if (showAlert) showAlert(`Sản phẩm "${targetItem.name || sku}" đã nạp đủ ${maxQty} máy theo phiếu!`);
      return;
    }

    const cleanSku = (sku || 'PRD').replace(/[^A-Za-z0-9]/g, '').slice(0, 8).toUpperCase();
    const usedSet = new Set<string>([
      ...buildWarehouseSerialSet(),
      ...currentTicketItems.flatMap((it) => (it.imeis || []).map((c: string) => String(c).trim().toUpperCase())),
    ]);

    for (let i = 0; i < need; i++) {
      const code = generateUniqueSerialCode(meta.kind === 'PHONE', cleanSku, currentList.length + 1, usedSet);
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
      [activeImeiTicketId!]: updatedItems
    }));
    if (showAlert) showAlert(`Đã nạp đúng ${currentList.length} / ${maxQty} máy thực tế cho "${targetItem.name || sku}"!`);
  };

  // Kiểm tra phiếu đang nạp đã nạp đủ 100% IMEI / Serial chưa (các sản phẩm quản lý số lượng tự động hợp lệ)
  const isTicketFullyFilled = useMemo(() => {
    if (!currentTicketItems || currentTicketItems.length === 0) return false;
    return currentTicketItems.every((it) => {
      const meta = getItemMeta(it);
      if (!meta.isSerialized) return true;
      return (it.imeis?.length || 0) >= (Number(it.qty) || 1);
    });
  }, [currentTicketItems, products]);

  // Danh sách các sản phẩm thực tế cần nạp Serial/IMEI trong phiếu
  const serializedItems = useMemo(() => {
    return currentTicketItems.filter((it) => getItemMeta(it).isSerialized);
  }, [currentTicketItems, products]);

  const totalRequiredSerials = useMemo(() => {
    return serializedItems.reduce((s, it) => s + (Number(it.qty) || 1), 0);
  }, [serializedItems]);

  const totalFilledSerials = useMemo(() => {
    return serializedItems.reduce((s, it) => s + (it.imeis?.length || 0), 0);
  }, [serializedItems]);

  // BƯỚC 4: Sau khi nhân viên nhập mã cho sản phẩm xong -> Tồn kho TỰ ĐỘNG TĂNG ngay lập tức
  const handleCompleteTicketAndIncreaseStock = async () => {
    if (!activeImeiTicketId) return;

    if (!isTicketFullyFilled) {
      if (showAlert) showAlert('Phiếu chưa nạp đủ mã Serial/IMEI cho tất cả các thiết bị. Vui lòng kiểm tra và nạp đủ trước khi hoàn tất!');
      return;
    }

    if (onSubmitTicketImeis) {
      const ok = await onSubmitTicketImeis(activeImeiTicketId, currentTicketItems);
      if (ok !== false) {
        setActiveImeiTicketId(null);
        setSubTab('history');
      }
    } else if (showAlert) {
      showAlert('Đã nạp xong mã Serial/IMEI! Tồn kho đã tự động tăng và phiếu chuyển sang trạng thái "Đã nhập kho".');
      setActiveImeiTicketId(null);
      setSubTab('history');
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
            <p className="font-bold text-sm text-amber-900">Kỳ tháng {new Date().getMonth() + 1}/{new Date().getFullYear()} đang ở trạng thái KHÓA SỔ</p>
            <p className="text-amber-700 mt-0.5">
              Hệ thống tạm khóa việc lập và duyệt phiếu nhập mới để bảo toàn số liệu kiểm toán.
            </p>
          </div>
        </div>
      )}

      {/* Hero Banner Chuyên Nghiệp */}
      <PageBanner
        badge="NGHIỆP VỤ NHẬP KHO • QUẢN LÝ IMEI/SERIAL"
        badgeDotColor="bg-emerald-400"
        title="Quản Lý & Lập Phiếu Nhập Kho"
        icon={ArrowDownRight}
        iconGradient="from-emerald-600 via-teal-600 to-emerald-500"
        stats={[
          { label: 'Tổng phiếu nhập', value: `${importTickets.length} phiếu`, icon: FileText, color: 'emerald' },
          { label: 'Cần nạp mã IMEI', value: `${pendingImeiTickets.length} phiếu`, icon: ScanBarcode, color: pendingImeiTickets.length > 0 ? 'purple' : 'slate' },
          { label: 'Nhà cung cấp', value: `${suppliers.length} đối tác`, icon: Building2, color: 'blue' },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Tab chuyển đổi */}
            <div className="flex bg-slate-800/90 p-1 rounded-xl border border-slate-700 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setSubTab('history')}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center space-x-1.5 ${
                  subTab === 'history'
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/30 font-bold'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <span>📋 Danh sách phiếu</span>
              </button>

              <button
                type="button"
                onClick={() => setSubTab('enter_imei')}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center space-x-1.5 ${
                  subTab === 'enter_imei'
                    ? 'bg-purple-600 text-white shadow-md shadow-purple-600/30 font-bold'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <span>📲 Nạp IMEI</span>
                {pendingImeiTickets.length > 0 && (
                  <span className="bg-amber-400 text-slate-950 text-[10px] px-1.5 py-0.2 rounded-full font-black animate-pulse">
                    {pendingImeiTickets.length}
                  </span>
                )}
              </button>
            </div>
          </div>
        }
      />

      {/* ===================== MODAL: TẠO PHIẾU NHẬP KHO ===================== */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 md:p-6 overflow-y-auto">
          <div className="bg-slate-100 border border-slate-200 rounded-3xl max-w-6xl w-full max-h-[92vh] overflow-y-auto shadow-2xl p-5 md:p-7 space-y-5 relative animate-in fade-in zoom-in-95 duration-200">
            {/* Header Modal */}
            <div className="flex justify-between items-center pb-3 border-b border-slate-200 bg-white -m-5 md:-m-7 p-5 md:p-7 mb-5 rounded-t-3xl">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-md shadow-emerald-500/20">
                  <ArrowDownRight className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-lg md:text-xl font-bold text-slate-800">Tạo Phiếu Nhập Kho</h2>
                  <p className="text-xs text-slate-500">
                    Khai báo thông tin nguồn hàng và chi tiết sản phẩm cần nhập kho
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

            {/* BẢNG DUY NHẤT: THÔNG TIN PHIẾU NHẬP & HÀNG HÓA */}
            <div className="space-y-4">
              {/* 1. THÔNG TIN CHUNG PHIẾU NHẬP */}
              <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h3 className="font-bold text-slate-800 text-xs uppercase tracking-wider flex items-center space-x-1.5">
                    <Building2 className="w-4 h-4 text-emerald-600" />
                    <span>1. Thông tin chung phiếu nhập hàng</span>
                  </h3>
                  <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200 flex items-center space-x-1">
                    <Sparkles className="w-3 h-3 text-emerald-600" />
                    <span>Tự động phát sinh mã không trùng</span>
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  {/* Mã hàng / Mã phiếu nhập */}
                  <div className="md:col-span-2">
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-bold text-slate-700">
                        Mã hàng / Mã phiếu nhập <span className="text-rose-500">*</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          const newCode = generateNewReceiptCode();
                          setReceiptCode(newCode);
                          if (showAlert) showAlert(`Đã phát sinh mã mới: ${newCode}`);
                        }}
                        className="text-[11px] text-emerald-700 hover:text-emerald-800 font-bold flex items-center space-x-1 cursor-pointer transition hover:underline"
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
                        placeholder="VD: PNK-20261026-1234"
                        className="w-full bg-slate-50/80 border border-slate-300 rounded-xl px-3.5 py-2 text-xs font-mono font-bold text-emerald-800 outline-none focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-100 uppercase"
                      />
                      <span className="absolute right-2.5 top-2 text-[9px] bg-emerald-100 text-emerald-700 font-bold px-1.5 py-0.5 rounded">
                        Mã duy nhất
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-400 mt-1">
                      * Hệ thống tự động sinh mã chuẩn theo định dạng PNK-YYYYMMDD-XXXX chống trùng lặp.
                    </p>
                  </div>

                  {/* Chọn Ngày nhập hàng */}
                  <div className="md:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Ngày nhập hàng <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="date"
                      value={receiptDate}
                      onChange={(e) => setReceiptDate(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 cursor-pointer shadow-2xs"
                    />
                  </div>

                  {/* Chọn Nhà cung cấp */}
                  <div className="md:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Chọn nhà cung cấp (NCC) <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={selectedSupplier}
                      disabled={pendingItems.length > 0}
                      onChange={(e) => {
                        setSelectedSupplier(e.target.value);
                        setSelectedSku('');
                      }}
                      className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 cursor-pointer shadow-2xs disabled:bg-slate-100 disabled:text-slate-500 disabled:cursor-not-allowed"
                    >
                      <option value="">-- Chọn nhà cung cấp (NCC) --</option>
                      {suppliers.map((s) => (
                        <option key={s.id} value={s.name}>
                          {s.name} ({s.code || s.id})
                        </option>
                      ))}
                    </select>
                    {pendingItems.length > 0 && (
                      <p className="text-[10px] text-amber-600 mt-1">
                        * Đã có sản phẩm trong phiếu. Xóa hết mặt hàng bên dưới nếu muốn đổi NCC.
                      </p>
                    )}
                  </div>

                  {/* Nơi nhận hàng */}
                  <div className="md:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Nơi nhận hàng / Khu vực lưu kho <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      list="locations-list"
                      value={warehouseLocation}
                      onChange={(e) => setWarehouseLocation(e.target.value)}
                      placeholder="Chọn hoặc nhập nơi nhận hàng..."
                      className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                    />
                    <datalist id="locations-list">
                      <option value="Kho chính - Kho hàng thông minh (Zone A - Smartphone)" />
                      <option value="Kho thiết bị & Linh kiện phụ kiện (Zone B)" />
                      <option value="Kho phân phối trung tâm HCM" />
                      <option value="Khu vực kiểm định chất lượng (QC Dock)" />
                    </datalist>
                  </div>
                </div>
              </div>

              {/* 2. CHỌN SẢN PHẨM & DANH SÁCH HÀNG HÓA */}
              <div className="bg-white p-5 md:p-6 rounded-2xl shadow-sm border border-slate-200 space-y-4">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 border-b border-slate-100 pb-3">
                  <h3 className="font-bold text-slate-800 text-xs uppercase tracking-wider flex items-center space-x-2">
                    <Boxes className="w-4 h-4 text-emerald-600" />
                    <span>2. Sản phẩm cần nhập hàng &amp; Số lượng</span>
                  </h3>
                  <div className="flex items-center space-x-2">
                    <span className="text-xs text-slate-500">
                      Đã chọn: <b className="text-slate-800">{pendingItems.length}</b> mặt hàng &bull;
                    </span>
                    <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                      Tổng {totalQuantity} chiếc
                    </span>
                  </div>
                </div>

                {/* Form thêm sản phẩm: Thiết kế 2 hàng rộng rãi, thẳng hàng, rõ ràng */}
                <form onSubmit={handleAddProductToReceipt} className="bg-slate-50/90 p-4 md:p-5 rounded-2xl border border-slate-200 space-y-3.5">
                  {/* HÀNG 1: Chọn sản phẩm (Rộng rãi toàn chiều ngang, không bị cụt tên máy) */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-xs font-bold text-slate-700">
                        Sản phẩm cần nhập <span className="text-rose-500">*</span>
                      </label>
                      {selectedProduct && (
                        <div className="flex items-center space-x-2 text-[11px]">
                          <span className="font-mono bg-white px-2 py-0.5 rounded-md border border-slate-200 text-slate-600 font-semibold">
                            SKU: <b className="text-slate-800">{selectedProduct.sku}</b>
                          </span>
                          <span className="bg-emerald-100/70 text-emerald-800 px-2 py-0.5 rounded-md font-bold">
                            Tồn kho: {selectedProduct.stock} chiếc
                          </span>
                        </div>
                      )}
                    </div>
                    <select
                      value={selectedSku}
                      disabled={!selectedSupplier || supplierActiveProducts.length === 0}
                      onChange={(e) => handleSelectProduct(e.target.value)}
                      className="w-full bg-white border border-slate-300 hover:border-slate-400 focus:border-emerald-500 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-800 outline-none focus:ring-2 focus:ring-emerald-100 transition shadow-2xs cursor-pointer disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed"
                    >
                      {!selectedSupplier ? (
                        <option value="">-- Vui lòng chọn Nhà cung cấp (NCC) trước --</option>
                      ) : supplierActiveProducts.length === 0 ? (
                        <option value="">-- NCC này chưa có sản phẩm nào trong danh mục --</option>
                      ) : (
                        supplierActiveProducts.map((p) => (
                          <option key={p.sku} value={p.sku}>
                            {p.name} — [SKU: {p.sku}] (Tồn hiện tại: {p.stock} chiếc)
                          </option>
                        ))
                      )}
                    </select>
                  </div>

                  {/* HÀNG 2: 4 Cột thẳng hàng đồng bộ chiều cao: Số lượng - Đơn giá - Thành tiền - Nút thêm */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
                    {/* Cột 1: Số lượng nhập */}
                    <div className="lg:col-span-4 space-y-1.5">
                      <label className="block text-xs font-bold text-slate-700">
                        Số lượng nhập (chiếc) <span className="text-rose-500">*</span>
                      </label>
                      <div className="flex items-center gap-1.5">
                        <div className="flex items-center border border-slate-300 rounded-xl overflow-hidden bg-white shadow-2xs h-10 w-32 shrink-0">
                          <button
                            type="button"
                            onClick={() => setImportQty((prev) => Math.max(1, prev - 1))}
                            className="w-9 h-full bg-slate-50 hover:bg-slate-100 active:bg-slate-200 text-slate-600 font-bold border-r border-slate-200 transition text-sm cursor-pointer select-none flex items-center justify-center"
                          >
                            -
                          </button>
                          <input
                            type="number"
                            min="1"
                            required
                            value={importQty}
                            onChange={(e) => setImportQty(Math.max(1, parseInt(e.target.value, 10) || 1))}
                            className="w-14 text-center h-full text-xs font-bold text-emerald-800 font-mono outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => setImportQty((prev) => prev + 1)}
                            className="w-9 h-full bg-slate-50 hover:bg-slate-100 active:bg-slate-200 text-slate-600 font-bold border-l border-slate-200 transition text-sm cursor-pointer select-none flex items-center justify-center"
                          >
                            +
                          </button>
                        </div>

                        <div className="flex gap-1">
                          {[10, 50, 100].map((q) => (
                            <button
                              key={q}
                              type="button"
                              onClick={() => setImportQty(q)}
                              className="h-10 px-2.5 bg-white hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-300 border border-slate-300 text-slate-600 rounded-xl text-xs font-semibold transition cursor-pointer active:scale-95 shadow-2xs"
                            >
                              +{q}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Cột 2: Đơn giá nhập */}
                    <div className="lg:col-span-3 space-y-1.5">
                      <label className="block text-xs font-bold text-slate-700">
                        Đơn giá nhập (VNĐ)
                      </label>
                      <CurrencyInput
                        value={importUnitPrice}
                        onValueChange={(_, num) => setImportUnitPrice(num)}
                        className="w-full h-10 bg-white border border-slate-300 rounded-xl px-3.5 text-xs font-bold font-mono text-slate-800 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 shadow-2xs pr-8"
                      />
                    </div>

                    {/* Cột 3: Thành tiền tạm tính */}
                    <div className="lg:col-span-3 space-y-1.5">
                      <label className="block text-xs font-bold text-slate-500">
                        Thành tiền tạm tính
                      </label>
                      <div className="h-10 px-3.5 bg-emerald-50/80 border border-emerald-200 rounded-xl flex items-center justify-between shadow-2xs">
                        <span className="text-[11px] text-emerald-700 font-medium">Tạm tính:</span>
                        <span className="text-xs font-bold font-mono text-emerald-900 truncate">
                          {formatCurrency((importQty || 0) * (importUnitPrice || 0))}
                        </span>
                      </div>
                    </div>

                    {/* Cột 4: Nút Thêm vào phiếu */}
                    <div className="lg:col-span-2">
                      <button
                        type="submit"
                        disabled={!selectedSupplier || !selectedSku}
                        className="w-full h-10 px-4 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-bold rounded-xl text-xs transition shadow-md shadow-emerald-600/20 flex items-center justify-center space-x-1.5 cursor-pointer whitespace-nowrap disabled:bg-slate-300 disabled:shadow-none disabled:cursor-not-allowed disabled:active:scale-100"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Thêm vào phiếu</span>
                      </button>
                    </div>
                  </div>
                </form>

                {/* Bảng danh sách hàng hóa trong phiếu nhập */}
                <div className="overflow-x-auto rounded-xl border border-slate-200 shadow-2xs">
                  <table className="w-full text-left text-sm border-collapse">
                    <thead className="bg-slate-50 text-blue-700 text-xs uppercase font-semibold">
                      <tr>
                        <th className="p-3.5 w-12 text-center">STT</th>
                        <th className="p-3.5 min-w-[200px]">Sản phẩm &amp; SKU</th>
                        <th className="p-3.5 w-28">Danh mục</th>
                        <th className="p-3.5 w-36 text-center">Đơn giá nhập</th>
                        <th className="p-3.5 w-32 text-center">Số lượng</th>
                        <th className="p-3.5 w-40 text-center">Thành tiền</th>
                        <th className="p-3.5 w-14 text-center">Xóa</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {pendingItems.map((item, idx) => (
                        <tr
                          key={item.sku}
                          className={`${idx % 2 === 1 ? 'bg-blue-100/70' : 'bg-white'} hover:bg-blue-200/50 transition-colors`}
                        >
                          <td className="p-3.5 text-xs text-slate-400 font-mono text-center">{idx + 1}</td>
                          <td className="p-3.5">
                            <p className="font-bold text-slate-800 text-xs">{item.name}</p>
                            <p className="text-[11px] font-mono text-slate-400 mt-0.5">SKU: {item.sku}</p>
                          </td>
                          <td className="p-3.5">
                            <span className="text-[10px] uppercase font-bold tracking-wider text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
                              {item.category}
                            </span>
                          </td>
                          <td className="p-3.5 text-right">
                            <span className="text-xs font-mono font-semibold text-slate-700">
                              {formatCurrency(item.unitPrice || 0)}
                            </span>
                          </td>
                          <td className="p-3.5 text-center">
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
                          <td className="p-3.5 text-right">
                            <span className="text-xs font-mono font-bold text-emerald-700">
                              {formatCurrency((item.qty || 0) * (item.unitPrice || 0))}
                            </span>
                          </td>
                          <td className="p-3.5 text-center">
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
                          <td colSpan={7} className="p-10 text-center">
                            <div className="flex flex-col items-center justify-center text-slate-400 space-y-2">
                              <PackagePlus className="w-8 h-8 text-slate-300 stroke-[1.5]" />
                              <p className="text-xs font-medium text-slate-600">Chưa có sản phẩm nào trong phiếu nhập này.</p>
                              <p className="text-[11px] text-slate-400">Hãy chọn sản phẩm, số lượng và bấm "Thêm vào phiếu" ở trên.</p>
                            </div>
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {/* HỘP HỆ THỐNG TỰ ĐỘNG TÍNH TỔNG TIỀN PHIẾU NHẬP */}
                {pendingItems.length > 0 && (
                  <div className="bg-linear-to-r from-emerald-50 via-teal-50 to-emerald-100/60 p-4 rounded-2xl border border-emerald-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                    <div>
                      <p className="text-xs font-bold text-emerald-900 uppercase tracking-wider flex items-center space-x-1.5">
                        <Sparkles className="w-4 h-4 text-emerald-600" />
                        <span>Hệ thống tự động tính tổng tiền phiếu nhập</span>
                      </p>
                      <p className="text-xs text-emerald-700 mt-0.5">
                        Quy mô: <b>{pendingItems.length}</b> chủng loại sản phẩm &bull; Tổng cộng: <b>{totalQuantity}</b> thiết bị
                      </p>
                    </div>

                    <div className="text-right">
                      <span className="text-xs text-slate-500 block font-medium">TỔNG TIỀN PHIẾU NHẬP:</span>
                      <span className="text-xl md:text-2xl font-black font-mono text-emerald-800 tracking-tight">
                        {formatCurrency(totalReceiptAmount)}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* FOOTER BẢNG */}
              <div className="flex flex-col sm:flex-row justify-between items-center gap-3 pt-3 border-t border-slate-200">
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
                    onClick={handleSubmitImportReceipt}
                    disabled={isMonthLocked || pendingItems.length === 0}
                    className={`px-5 py-2.5 font-bold rounded-xl text-xs transition shadow-md flex items-center space-x-2 cursor-pointer ${
                      isMonthLocked || pendingItems.length === 0
                        ? 'bg-slate-200 text-slate-400 cursor-not-allowed shadow-none'
                        : 'bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white shadow-emerald-600/20'
                    }`}
                  >
                    <Send className="w-4 h-4" />
                    <span>Xác nhận</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================== NỘI DUNG 2: NHÂN VIÊN NHẬN HÀNG & KIỂM TRA MÃ SERIAL / IMEI (BƯỚC 3 & 4) ===================== */}
      {subTab === 'enter_imei' && (
        <div className="space-y-6">
          {/* Nếu chưa chọn phiếu nào hoặc đang xem danh sách phiếu chờ nạp IMEI */}
          {!activeImeiTicketId ? (
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 space-y-4">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
                <div>
                  <h3 className="font-bold text-blue-700 text-lg flex items-center space-x-2">
                    <ScanBarcode className="w-5 h-5 text-purple-600" />
                    <span>Nạp mã IMEI</span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Nhân viên kho nhận hàng thực tế từ NCC, kiểm tra hàng bằng cách nhập mã <b>Serial</b> hoặc mã <b>IMEI</b> (nếu thiết bị đó là điện thoại thông minh). Sau khi nhập đủ mã, <b>tồn kho sẽ tự động tăng ngay lập tức</b>.
                  </p>
                </div>
                <span className="bg-purple-50 text-purple-700 text-xs font-bold px-3 py-1.5 rounded-full border border-purple-200 whitespace-nowrap">
                  {pendingImeiTickets.length} phiếu chờ kiểm hàng
                </span>
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-300">
                <table className="w-full text-left text-sm border-collapse">
                  <thead className="bg-slate-100/80 text-blue-700 text-xs uppercase font-bold border-b border-slate-300">
                    <tr>
                      <th className="px-4 py-3.5 w-12 text-center">STT</th>
                      <th className="px-4 py-3.5">Mã phiếu</th>
                      <th className="px-4 py-3.5">Nhà cung cấp</th>
                      <th className="px-4 py-3.5">Nơi nhận hàng</th>
                      <th className="px-4 py-3.5">Mặt hàng &amp; Số lượng</th>
                      <th className="px-4 py-3.5">Trạng thái</th>
                      <th className="px-4 py-3.5 text-center">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-300">
                    {pendingImeiTickets.map((ticket, tIdx) => {
                      const totalQty = (ticket.items || []).reduce((s, it) => s + (Number(it.qty) || 1), 0);
                      return (
                        <tr
                          key={ticket.id}
                          className={`${tIdx % 2 === 1 ? 'bg-blue-100/70' : 'bg-white'} hover:bg-blue-200/50 transition-colors`}
                        >
                          <td className="px-4 py-3.5 text-center text-xs text-slate-400 font-mono font-medium">
                            {tIdx + 1}
                          </td>
                          <td className="px-4 py-3.5">
                            <p className="font-mono font-bold text-sm text-purple-700">{ticket.id}</p>
                          </td>
                          <td className="px-4 py-3.5 text-xs font-semibold text-slate-800">
                            {ticket.supplierName || ticket.summary?.split('(')[1]?.replace(')', '') || ticket.creator}
                          </td>
                          <td className="px-4 py-3.5 text-xs text-slate-600">
                            {ticket.warehouseLocation || ticket.destination || 'Kho chính - Kho hàng thông minh'}
                          </td>
                          <td className="px-4 py-3.5">
                            <p className="text-xs font-bold text-slate-800">
                              {ticket.items?.length || 1} dòng sản phẩm &bull; {totalQty} chiếc
                            </p>
                            <div className="flex flex-wrap gap-1.5 mt-1">
                              {(ticket.items || []).map((it, idx) => (
                                <span key={idx} className="text-[11px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded font-mono">
                                  {it.name || it.sku}: {it.qty} chiếc
                                </span>
                              ))}
                            </div>
                          </td>
                          <td className="px-4 py-3.5">
                            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-purple-50 text-purple-700 border border-purple-200">
                              <span>Chờ nhận hàng &amp; nạp mã</span>
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-right">
                            <button
                              type="button"
                              onClick={() => handleOpenTicketToEnterImei(ticket)}
                              className="px-3.5 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold transition shadow-md shadow-purple-600/20 inline-flex items-center space-x-1.5 cursor-pointer whitespace-nowrap"
                            >
                              <ScanBarcode className="w-4 h-4" />
                              <span>Kiểm hàng &amp; Nạp mã &rarr;</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                    {pendingImeiTickets.length === 0 && (
                      <tr>
                        <td colSpan={7} className="p-10 text-center text-slate-400 text-xs">
                          Hiện không có phiếu nào đang chờ nhận hàng và nạp mã. Hãy lập phiếu nhập mới và chờ Quản lý duyệt.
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
                      Phiếu nhập: {currentImeiTicket?.id}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    Nhân viên kho nhận hàng từ NCC &rarr; kiểm tra từng máy bằng cách nhập mã <b>Serial / IMEI</b> &rarr; hoàn tất sẽ <b>tự động tăng tồn kho</b>.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleCompleteTicketAndIncreaseStock}
                  disabled={!isTicketFullyFilled}
                  className={`px-4 py-2.5 rounded-xl text-xs font-bold transition shadow-md flex items-center space-x-2 cursor-pointer ${isTicketFullyFilled
                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/20 ring-2 ring-emerald-400'
                    : 'bg-slate-200 text-slate-400 cursor-not-allowed shadow-none'
                    }`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Xác nhận đã kiểm tra hàng &amp; Tăng tồn kho &rarr;</span>
                </button>
              </div>

              {/* Bảng danh sách các sản phẩm và giao diện đối chiếu IMEI của NCC */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* CỘT TRÁI (4 cols): Chọn sản phẩm & Hướng dẫn quy trình */}
                <div className="lg:col-span-4 space-y-4">
                  <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 space-y-4">
                    <h3 className="font-bold text-slate-800 text-xs uppercase tracking-wider flex items-center space-x-1.5 border-b border-slate-100 pb-3">
                      <Smartphone className="w-4 h-4 text-purple-600" />
                      <span>1. Chọn mặt hàng cần kiểm</span>
                    </h3>

                    <div className="space-y-2">
                      {currentTicketItems.map((it) => {
                        const isSelected = activeItemSku === it.sku;
                        const meta = getItemMeta(it);
                        const filledCount = (it.imeis || []).length;
                        const requiredCount = Number(it.qty) || 1;
                        const isDone = !meta.isSerialized || filledCount >= requiredCount;

                        return (
                          <div
                            key={it.sku}
                            onClick={() => {
                              setActiveItemSku(it.sku);
                              setImeiSearchTerm('');
                              setImeiStatusFilter('ALL');
                            }}
                            className={`p-3 rounded-xl border transition-all cursor-pointer flex justify-between items-center ${isSelected
                              ? 'bg-purple-50/80 border-purple-400 shadow-sm ring-2 ring-purple-200'
                              : 'bg-slate-50 border-slate-200 hover:bg-slate-100/70'
                              }`}
                          >
                            <div>
                              <div className="flex items-center space-x-1.5">
                                <p className="font-bold text-xs text-slate-800">{it.name || it.sku}</p>
                                <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                                  meta.kind === 'PHONE'
                                    ? 'bg-purple-100 text-purple-800'
                                    : meta.isSerialized
                                    ? 'bg-blue-100 text-blue-800'
                                    : 'bg-emerald-100 text-emerald-800'
                                }`}>
                                  {meta.badgeText}
                                </span>
                              </div>
                              <p className="text-[11px] font-mono text-slate-400 mt-0.5">SKU: {it.sku}</p>
                            </div>
                            <div className="text-right">
                              {meta.isSerialized ? (
                                <>
                                  <span
                                    className={`text-xs font-bold px-2 py-0.5 rounded-full border ${isDone
                                      ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                                      : 'bg-amber-100 text-amber-800 border-amber-300'
                                      }`}
                                  >
                                    {filledCount} / {requiredCount} máy
                                  </span>
                                  {isDone && <p className="text-[10px] text-emerald-600 font-bold mt-0.5">✓ Đủ mã</p>}
                                </>
                              ) : (
                                <span className="text-xs font-bold px-2.5 py-0.5 rounded-full border bg-emerald-50 text-emerald-700 border-emerald-300">
                                  {requiredCount} chiếc (Đủ)
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Hướng dẫn quy trình xác nhận IMEI từ NCC */}
                    <div className="p-3.5 bg-blue-50/70 border border-blue-200 rounded-xl space-y-2 text-xs text-slate-700">
                      <p className="font-bold text-blue-800 flex items-center space-x-1.5">
                        <ShieldCheck className="w-4 h-4 text-blue-600" />
                        <span>Quy trình xác nhận IMEI từ NCC:</span>
                      </p>
                      <ul className="space-y-1.5 text-[11px] text-slate-600 leading-relaxed pl-1">
                        <li className="flex items-start space-x-1.5">
                          <span className="font-bold text-blue-600">1.</span>
                          <span>Xem danh sách mã IMEI do NCC gửi ở bảng bên phải.</span>
                        </li>
                        <li className="flex items-start space-x-1.5">
                          <span className="font-bold text-blue-600">2.</span>
                          <span>Đối chiếu với mã in trên vỏ hộp thực tế từ NCC giao.</span>
                        </li>
                        <li className="flex items-start space-x-1.5">
                          <span className="font-bold text-blue-600">3.</span>
                          <span>Bấm <b>[Xác nhận]</b> từng máy (không cần gõ lại mã).</span>
                        </li>
                        <li className="flex items-start space-x-1.5">
                          <span className="font-bold text-blue-600">4.</span>
                          <span>Nếu nhận nguyên kiện từ hãng, có thể bấm <b>[Xác nhận tất cả]</b>.</span>
                        </li>
                        <li className="flex items-start space-x-1.5">
                          <span className="font-bold text-blue-600">5.</span>
                          <span>Bấm <b>Xác nhận & Tăng tồn kho</b> khi đã kiểm đủ 100%.</span>
                        </li>
                      </ul>
                    </div>

                    {/* Thông tin phiếu nhập */}
                    <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs space-y-1 text-slate-600">
                      <p><span className="text-slate-400">Nhà cung cấp:</span> <b className="text-slate-800">{currentImeiTicket?.supplierName || (typeof currentImeiTicket?.supplier === 'object' ? currentImeiTicket?.supplier?.name : currentImeiTicket?.supplier) || 'Nhà cung cấp'}</b></p>
                      <p><span className="text-slate-400">Nơi nhận:</span> <b className="text-slate-800">{currentImeiTicket?.warehouseLocation || currentImeiTicket?.destination || 'Kho chính'}</b></p>
                      <p><span className="text-slate-400">Mã phiếu:</span> <b className="font-mono text-purple-700">{currentImeiTicket?.id}</b></p>
                      <p><span className="text-slate-400">Thời gian:</span> <b className="text-slate-800">{currentImeiTicket?.receiptDate || currentImeiTicket?.createdAt || 'Hôm nay'}</b></p>
                    </div>
                  </div>
                </div>

                {/* CỘT PHẢI (8 cols): Bảng đối chiếu & Xác nhận IMEI từ NCC */}
                <div className="lg:col-span-8">
                  {(() => {
                    const activeItem = currentTicketItems.find((it) => it.sku === activeItemSku) || currentTicketItems[0];
                    if (!activeItem) {
                      return (
                        <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center text-slate-400 text-xs">
                          Vui lòng chọn một mặt hàng bên trái để kiểm tra danh sách IMEI.
                        </div>
                      );
                    }

                    const activeMeta = getItemMeta(activeItem);
                    const requiredCount = Number(activeItem.qty) || 1;
                    const confirmedList: string[] = activeItem.imeis || [];
                    const isDone = confirmedList.length >= requiredCount;

                    if (!activeMeta.isSerialized) {
                      return (
                        <div className="bg-white p-8 rounded-2xl border border-slate-200 space-y-4">
                          <div className="p-5 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-start space-x-3 text-emerald-900">
                            <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
                            <div>
                              <h4 className="font-bold text-sm text-emerald-900">
                                Mặt hàng quản lý theo số lượng: {activeItem.name || activeItem.sku}
                              </h4>
                              <p className="text-xs text-emerald-700 mt-1 leading-relaxed">
                                Sản phẩm này (phụ kiện, tai nghe...) quản lý theo số lượng ({requiredCount} chiếc).
                                Hệ thống tự động ghi nhận đủ số lượng nhận kho thực tế, không yêu cầu đối chiếu mã Serial/IMEI.
                              </p>
                            </div>
                          </div>
                        </div>
                      );
                    }

                    const supplierList: string[] = activeItem.supplierImeis || getOrInitSupplierImeis(activeItem);
                    const pendingCount = Math.max(0, supplierList.length - confirmedList.length);
                    const progressPercent = Math.min(100, Math.round((confirmedList.length / requiredCount) * 100));

                    // Lọc theo tìm kiếm và tab trạng thái
                    const filteredList = supplierList.filter((code: string) => {
                      const matchesSearch = !imeiSearchTerm || code.toLowerCase().includes(imeiSearchTerm.toLowerCase().trim());
                      const isConfirmed = confirmedList.includes(code);
                      if (imeiStatusFilter === 'PENDING') return matchesSearch && !isConfirmed;
                      if (imeiStatusFilter === 'CONFIRMED') return matchesSearch && isConfirmed;
                      return matchesSearch;
                    });

                    return (
                      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 space-y-5">
                        {/* Header của bảng đối chiếu */}
                        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-100 pb-4">
                          <div>
                            <div className="flex items-center space-x-2">
                              <h4 className="font-bold text-slate-800 text-sm uppercase tracking-wider flex items-center gap-2">
                                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                                <span>2. Danh sách IMEI do NCC gửi ({activeItem.name || activeItem.sku})</span>
                              </h4>
                            </div>
                            <p className="text-xs text-slate-500 mt-1">
                              Đối chiếu hộp máy thực tế với danh sách IMEI của NCC gửi. Bấm <b>Xác nhận</b> trên từng dòng để nhận máy.
                            </p>
                          </div>

                          <div className="flex items-center gap-2 flex-wrap">
                            <button
                              type="button"
                              onClick={() => handleConfirmAllImeis(activeItem.sku)}
                              disabled={isDone}
                              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center space-x-1.5 cursor-pointer shadow-sm ${
                                isDone
                                  ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                                  : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/20 active:scale-95'
                              }`}
                              title="Xác nhận toàn bộ mã trong danh sách NCC gửi (kiểm nhận cả kiện nguyên seal)"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Xác nhận tất cả ({requiredCount} máy)</span>
                            </button>

                            {confirmedList.length > 0 && (
                              <button
                                type="button"
                                onClick={() => handleUnconfirmAllImeis(activeItem.sku)}
                                className="px-2.5 py-1.5 bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-700 rounded-xl text-xs font-medium transition border border-slate-200 cursor-pointer flex items-center space-x-1"
                                title="Bỏ chọn tất cả mã đã xác nhận"
                              >
                                <RotateCcw className="w-3 h-3" />
                                <span>Đặt lại</span>
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => {
                                setBatchImeiInput(supplierList.join('\n'));
                                setIsBatchModalOpen(true);
                              }}
                              className="px-2.5 py-1.5 bg-purple-50 hover:bg-purple-100 text-purple-700 rounded-xl text-xs font-semibold transition border border-purple-200 cursor-pointer flex items-center space-x-1"
                              title="Dán hoặc sửa danh sách mã IMEI từ file NCC gửi"
                            >
                              <FileSpreadsheet className="w-3.5 h-3.5" />
                              <span>Dán danh sách NCC</span>
                            </button>
                          </div>
                        </div>

                        {/* Thanh tiến độ xác nhận */}
                        <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
                          <div className="flex justify-between items-center text-xs">
                            <span className="font-semibold text-slate-700 flex items-center gap-1.5">
                              <span>Tiến độ xác nhận:</span>
                              <b className="text-purple-700">{confirmedList.length}</b> / <b className="text-slate-900">{requiredCount}</b> máy thực tế
                            </span>
                            <span className={`font-bold px-2 py-0.5 rounded-full text-[11px] ${
                              isDone ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                            }`}>
                              {isDone ? '✓ Đã xác nhận đủ 100%' : `Còn thiếu ${requiredCount - confirmedList.length} máy`}
                            </span>
                          </div>
                          <div className="w-full bg-slate-200 rounded-full h-2.5 overflow-hidden">
                            <div
                              className={`h-2.5 rounded-full transition-all duration-300 ${
                                isDone ? 'bg-emerald-500' : 'bg-purple-600'
                              }`}
                              style={{ width: `${progressPercent}%` }}
                            />
                          </div>
                        </div>

                        {/* Thanh tìm kiếm & Bộ lọc trạng thái */}
                        <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3">
                          <div className="relative flex-1">
                            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                            <input
                              type="text"
                              value={imeiSearchTerm}
                              onChange={(e) => setImeiSearchTerm(e.target.value)}
                              placeholder="Tìm mã IMEI (nhập vài số để tìm nhanh trên hộp)..."
                              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono outline-none focus:bg-white focus:border-purple-500 focus:ring-1 focus:ring-purple-200"
                            />
                            {imeiSearchTerm && (
                              <button
                                type="button"
                                onClick={() => setImeiSearchTerm('')}
                                className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-600 text-xs font-bold"
                              >
                                &times;
                              </button>
                            )}
                          </div>

                          <div className="flex items-center space-x-1.5 shrink-0 text-xs">
                            <button
                              type="button"
                              onClick={() => setImeiStatusFilter('ALL')}
                              className={`px-2.5 py-1.5 rounded-lg font-medium transition cursor-pointer ${
                                imeiStatusFilter === 'ALL'
                                  ? 'bg-purple-600 text-white font-bold'
                                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                              }`}
                            >
                              Tất cả ({supplierList.length})
                            </button>
                            <button
                              type="button"
                              onClick={() => setImeiStatusFilter('PENDING')}
                              className={`px-2.5 py-1.5 rounded-lg font-medium transition cursor-pointer ${
                                imeiStatusFilter === 'PENDING'
                                  ? 'bg-amber-600 text-white font-bold'
                                  : 'bg-amber-50 text-amber-700 hover:bg-amber-100'
                              }`}
                            >
                              Chờ xác nhận ({pendingCount})
                            </button>
                            <button
                              type="button"
                              onClick={() => setImeiStatusFilter('CONFIRMED')}
                              className={`px-2.5 py-1.5 rounded-lg font-medium transition cursor-pointer ${
                                imeiStatusFilter === 'CONFIRMED'
                                  ? 'bg-emerald-600 text-white font-bold'
                                  : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                              }`}
                            >
                              Đã xác nhận ({confirmedList.length})
                            </button>
                          </div>
                        </div>

                        {/* Bảng danh sách IMEI do NCC gửi */}
                        <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
                          <table className="w-full text-left text-xs border-collapse">
                            <thead className="bg-slate-50 text-blue-700 uppercase font-semibold border-b border-slate-200">
                              <tr>
                                <th className="p-3 w-12 text-center">STT</th>
                                <th className="p-3">Mã Serial / IMEI do NCC gửi</th>
                                <th className="p-3 text-center">Trạng thái đối chiếu</th>
                                <th className="p-3 text-center">Xác nhận nhận hàng</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {filteredList.map((code: string, idx: number) => {
                                const isConfirmed = confirmedList.includes(code);
                                return (
                                  <tr
                                    key={code}
                                    className={`transition-colors ${
                                      isConfirmed
                                        ? 'bg-emerald-50/70 hover:bg-emerald-100/60'
                                        : `${idx % 2 === 1 ? 'bg-blue-100/70' : 'bg-white'} hover:bg-blue-200/50`
                                    }`}
                                  >
                                    <td className="p-3 text-center font-mono text-slate-400 font-bold">
                                      #{idx + 1}
                                    </td>
                                    <td className="p-3">
                                      <div className="flex items-center space-x-2">
                                        <span className={`font-mono font-bold text-xs tracking-wider ${
                                          isConfirmed ? 'text-emerald-800' : 'text-slate-800'
                                        }`}>
                                          {code}
                                        </span>
                                        <button
                                          type="button"
                                          onClick={() => setTraceModalSerial(code)}
                                          className="text-slate-400 hover:text-purple-600 cursor-pointer"
                                          title="Truy vết nguồn gốc IMEI này"
                                        >
                                          <ExternalLink className="w-3 h-3" />
                                        </button>
                                      </div>
                                    </td>
                                    <td className="p-3 text-center">
                                      {isConfirmed ? (
                                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                          <span>Đã xác nhận thực tế</span>
                                        </span>
                                      ) : (
                                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                                          <Clock className="w-3 h-3 text-amber-600" />
                                          <span>Chờ đối chiếu</span>
                                        </span>
                                      )}
                                    </td>
                                    <td className="p-3 text-right">
                                      {isConfirmed ? (
                                        <button
                                          type="button"
                                          onClick={() => handleToggleConfirmImei(activeItem.sku, code)}
                                          className="px-2.5 py-1 bg-slate-100 hover:bg-rose-50 text-slate-500 hover:text-rose-700 rounded-lg font-semibold text-[11px] transition border border-slate-200 cursor-pointer"
                                          title="Bấm để hủy xác nhận mã này"
                                        >
                                          ✕ Hủy xác nhận
                                        </button>
                                      ) : (
                                        <button
                                          type="button"
                                          onClick={() => handleToggleConfirmImei(activeItem.sku, code)}
                                          disabled={isDone}
                                          className={`px-3 py-1 rounded-lg font-bold text-[11px] transition shadow-xs inline-flex items-center space-x-1 cursor-pointer active:scale-95 ${
                                            isDone
                                              ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                                              : 'bg-purple-600 hover:bg-purple-700 text-white shadow-purple-600/20'
                                          }`}
                                          title="Xác nhận mã này khớp với vỏ hộp thực tế"
                                        >
                                          <Check className="w-3 h-3" />
                                          <span>Xác nhận [✓]</span>
                                        </button>
                                      )}
                                    </td>
                                  </tr>
                                );
                              })}
                              {filteredList.length === 0 && (
                                <tr>
                                  <td colSpan={4} className="p-8 text-center text-slate-400 text-xs italic">
                                    Không tìm thấy mã IMEI nào phù hợp với bộ lọc tìm kiếm.
                                  </td>
                                </tr>
                              )}
                            </tbody>
                          </table>
                        </div>

                        {/* Khi toàn bộ sản phẩm trong phiếu đã xác nhận đủ */}
                        {isTicketFullyFilled && (
                          <div className="flex justify-end animate-in fade-in">
                            <button
                              type="button"
                              onClick={handleCompleteTicketAndIncreaseStock}
                              className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition shadow-md shadow-emerald-600/20 cursor-pointer whitespace-nowrap active:scale-95"
                            >
                              Xác nhận
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>
              </div>

              {/* Modal Dán / Chỉnh sửa danh sách IMEI từ Nhà cung cấp (Packing List) */}
              {isBatchModalOpen && (
                <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
                  <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4 animate-in fade-in zoom-in-95">
                    <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                      <div className="flex items-center space-x-2">
                        <FileSpreadsheet className="w-5 h-5 text-purple-600" />
                        <h3 className="font-bold text-slate-800 text-sm">
                          Dán Danh Sách IMEI Từ Nhà Cung Cấp ({activeItemSku})
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => setIsBatchModalOpen(false)}
                        className="text-slate-400 hover:text-slate-600 cursor-pointer text-lg font-bold"
                      >
                        &times;
                      </button>
                    </div>

                    <p className="text-xs text-slate-500 leading-relaxed">
                      Dán danh sách mã Serial / IMEI xuất xưởng do NCC cung cấp (mỗi mã 1 dòng hoặc cách nhau bởi dấu phẩy). Hệ thống sẽ dùng danh sách này để nhân viên đối chiếu kiểm hàng thực tế.
                    </p>

                    <textarea
                      rows={8}
                      value={batchImeiInput}
                      onChange={(e) => setBatchImeiInput(e.target.value)}
                      placeholder={`860123456100001\n860123456100002\n860123456100003...`}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs font-mono text-slate-800 outline-none focus:border-purple-500 focus:bg-white focus:ring-2 focus:ring-purple-100"
                    />

                    <div className="flex justify-end gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => setIsBatchModalOpen(false)}
                        className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl text-xs font-bold hover:bg-slate-50 cursor-pointer"
                      >
                        Hủy
                      </button>
                      <button
                        type="button"
                        onClick={handleSaveSupplierPackingList}
                        className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold shadow-md cursor-pointer"
                      >
                        Lưu danh sách NCC &amp; Bắt đầu đối chiếu
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Modal Đối Soát & Xác Minh 100% Nguồn Gốc NCC */}
              {isReconcileModalOpen && (() => {
                const targetItem = currentTicketItems.find((it) => it.sku === activeItemSku);
                const requiredQty = Number(targetItem?.qty) || 1;
                const currentFilledInTicket = targetItem?.imeis?.length || 0;
                const supplierCodesCount = supplierPackingListText ? supplierPackingListText.split(/[\n,;]+/).filter(Boolean).length : 0;
                const scannedCodesCount = scannedListText ? scannedListText.split(/[\n,;]+/).filter(Boolean).length : 0;
                const isPhone = targetItem ? isSmartphoneItem(targetItem) : false;
                const codeTypeLabel = isPhone ? 'IMEI' : 'Serial';
                const applicableCount = reconcileResult ? Math.min(reconcileResult.matched.length, requiredQty) : 0;
                const missingFromTarget = reconcileResult ? Math.max(0, requiredQty - applicableCount) : Math.max(0, requiredQty - currentFilledInTicket);

                return (
                <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 md:p-6 overflow-y-auto">
                  <div className="bg-white rounded-3xl max-w-4xl w-full p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in-95 max-h-[92vh] flex flex-col">
                    {/* Header */}
                    <div className="flex justify-between items-center border-b border-slate-100 pb-4 shrink-0">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 flex items-center justify-center">
                          <ShieldCheck className="w-6 h-6" />
                        </div>
                        <div>
                          <h3 className="font-extrabold text-slate-900 text-base flex items-center gap-2">
                            <span>Đối Soát 100% Nguồn Gốc {codeTypeLabel} Từ Nhà Cung Cấp</span>
                            <span className="text-[11px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full border border-emerald-300">
                              Xác minh xuất xưởng
                            </span>
                          </h3>
                          <p className="text-xs text-slate-500 mt-0.5 flex flex-wrap items-center gap-1.5">
                            <span>NCC: <b className="text-slate-800">{(typeof currentImeiTicket?.supplier === 'object' ? currentImeiTicket?.supplier?.name : currentImeiTicket?.supplier) || selectedSupplier || 'Nhà cung cấp'}</b></span>
                            <span>&bull;</span>
                            <span>Phiếu: <b className="text-emerald-700">{currentImeiTicket?.id || activeImeiTicketId}</b></span>
                            <span>&bull;</span>
                            <span>Sản phẩm: <b className="text-purple-700">{targetItem?.name || activeItemSku} ({activeItemSku})</b></span>
                            <span>&bull;</span>
                            <span className="bg-blue-50 text-blue-700 border border-blue-200 px-2 py-0.2 rounded-md font-bold">
                              Quy mô cần nhập: {requiredQty} chiếc (Đã có: {currentFilledInTicket}/{requiredQty})
                            </span>
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setIsReconcileModalOpen(false)}
                        className="text-slate-400 hover:text-slate-600 cursor-pointer text-xl font-bold p-1 rounded-lg hover:bg-slate-100"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>

                    {/* Quick Demo Helper */}
                    <div className="bg-emerald-50/60 border border-emerald-200/80 rounded-2xl p-3.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shrink-0">
                      <div className="flex items-center gap-2 text-xs text-emerald-900">
                        <Sparkles className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>
                          Dán danh sách Packing List do NCC cung cấp để đối chiếu với {requiredQty} máy thực tế của phiếu nhập.
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleLoadSampleReconciliationData(requiredQty)}
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white rounded-xl text-xs font-bold shadow-sm transition flex items-center gap-1.5 shrink-0 cursor-pointer whitespace-nowrap"
                      >
                        <Zap className="w-3.5 h-3.5 text-amber-300" />
                        <span>Nạp mẫu {requiredQty} máy chuẩn theo phiếu (Demo)</span>
                      </button>
                    </div>

                    {/* 2 Columns: NCC list vs Scanned list */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 flex-1 overflow-y-auto">
                      {/* Cột 1: Danh sách NCC giao */}
                      <div className="space-y-2 flex flex-col">
                        <div className="flex justify-between items-center">
                          <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                            <span>1. Danh sách Packing List từ NCC:</span>
                          </label>
                          <span className={`text-[11px] font-mono font-bold ${
                            supplierCodesCount === requiredQty
                              ? 'text-emerald-600'
                              : supplierCodesCount > requiredQty
                              ? 'text-blue-600'
                              : 'text-slate-500'
                          }`}>
                            {supplierCodesCount} / {requiredQty} mã
                            {supplierCodesCount > requiredQty && ` (dư ${supplierCodesCount - requiredQty} mã)`}
                            {supplierCodesCount < requiredQty && supplierCodesCount > 0 && ` (thiếu ${requiredQty - supplierCodesCount} mã)`}
                          </span>
                        </div>
                        <textarea
                          rows={6}
                          value={supplierPackingListText}
                          onChange={(e) => setSupplierPackingListText(e.target.value)}
                          placeholder={`Dán ${requiredQty} mã ${codeTypeLabel} xuất xưởng do NCC cung cấp trên Packing List...`}
                          className="flex-1 w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs font-mono text-slate-800 outline-none focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-100 resize-none min-h-[140px]"
                        />
                      </div>

                      {/* Cột 2: Thực tế quét */}
                      <div className="space-y-2 flex flex-col">
                        <div className="flex justify-between items-center">
                          <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                            <ScanBarcode className="w-4 h-4 text-purple-600" />
                            <span>2. Danh sách thực tế quét tại cửa kho:</span>
                          </label>
                          <div className="flex items-center space-x-2">
                            <span className={`text-[11px] font-mono font-bold ${
                              scannedCodesCount === requiredQty
                                ? 'text-purple-600'
                                : scannedCodesCount > requiredQty
                                ? 'text-blue-600'
                                : 'text-slate-500'
                            }`}>
                              {scannedCodesCount} / {requiredQty} mã
                            </span>
                            <span className="text-slate-300">|</span>
                            <button
                              type="button"
                              onClick={() => {
                                if (targetItem?.imeis?.length) {
                                  setScannedListText(targetItem.imeis.join('\n'));
                                }
                              }}
                              className="text-[11px] text-purple-700 hover:underline font-bold"
                            >
                              Lấy mã trong phiếu ({currentFilledInTicket})
                            </button>
                          </div>
                        </div>
                        <textarea
                          rows={6}
                          value={scannedListText}
                          onChange={(e) => setScannedListText(e.target.value)}
                          placeholder={`Dán hoặc quét các mã ${codeTypeLabel} thực tế kiểm đếm tại cửa kho (cần ${requiredQty} máy)...`}
                          className="flex-1 w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs font-mono text-slate-800 outline-none focus:border-purple-500 focus:bg-white focus:ring-2 focus:ring-purple-100 resize-none min-h-[140px]"
                        />
                      </div>
                    </div>

                    {/* Nút Chạy Đối Soát */}
                    <div className="flex justify-center shrink-0">
                      <button
                        type="button"
                        onClick={handleRunReconciliation}
                        className="px-6 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold rounded-xl text-xs shadow-md shadow-blue-500/20 flex items-center gap-2 transition cursor-pointer"
                      >
                        <RefreshCw className="w-4 h-4" />
                        <span>Tiến hành Đối Soát &amp; Kiểm Định Nguồn Gốc</span>
                      </button>
                    </div>

                    {/* Kết quả đối soát */}
                    {reconcileResult && (
                      <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-4 shrink-0">
                        {/* Thanh tỷ lệ khớp */}
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-slate-700">Tỷ lệ khớp với NCC:</span>
                            <span
                              className={`text-base font-extrabold ${
                                reconcileResult.matchRate === 100 ? 'text-emerald-600' : 'text-amber-600'
                              }`}
                            >
                              {reconcileResult.matchRate}%
                            </span>
                          </div>
                          {reconcileResult.matchRate === 100 && reconcileResult.unexpectedInScanned.length === 0 && (
                            <span className="px-3 py-1 bg-emerald-100 text-emerald-800 border border-emerald-300 rounded-full text-xs font-bold flex items-center gap-1.5">
                              <ShieldCheck className="w-4 h-4 text-emerald-600" />
                              <span>XÁC THỰC: 100% MÁY ĐÚNG NGUỒN GỐC TỪ {(typeof currentImeiTicket?.supplier === 'object' ? currentImeiTicket?.supplier?.name : currentImeiTicket?.supplier) || selectedSupplier}</span>
                            </span>
                          )}
                        </div>

                        {/* Thống kê 3 nhóm tính theo quy mô thực tế của phiếu */}
                        <div className="grid grid-cols-3 gap-3 text-center">
                          <div className="bg-emerald-100/70 border border-emerald-300 rounded-xl p-2.5">
                            <span className="text-[11px] font-bold text-emerald-800 block">✅ Khớp đúng từ NCC</span>
                            <span className="text-lg font-extrabold text-emerald-900">
                              {applicableCount} / {requiredQty} máy
                            </span>
                            {reconcileResult.matched.length > requiredQty && (
                              <span className="text-[10px] text-emerald-700 block font-semibold">
                                (Đủ {requiredQty} máy theo phiếu)
                              </span>
                            )}
                          </div>
                          <div className="bg-amber-100/70 border border-amber-300 rounded-xl p-2.5">
                            <span className="text-[11px] font-bold text-amber-800 block">⚠️ Còn thiếu so với phiếu</span>
                            <span className="text-lg font-extrabold text-amber-900">
                              {missingFromTarget} máy
                            </span>
                          </div>
                          <div className="bg-rose-100/70 border border-rose-300 rounded-xl p-2.5">
                            <span className="text-[11px] font-bold text-rose-800 block">❌ Máy lạ / Không thuộc NCC</span>
                            <span className="text-lg font-extrabold text-rose-900">
                              {reconcileResult.unexpectedInScanned.length} máy
                            </span>
                          </div>
                        </div>

                        {/* Cảnh báo máy lạ nếu có */}
                        {reconcileResult.unexpectedInScanned.length > 0 && (
                          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 space-y-1">
                            <p className="font-bold flex items-center gap-1">
                              <AlertCircle className="w-4 h-4" />
                              <span>Cảnh báo: Phát hiện {reconcileResult.unexpectedInScanned.length} máy lạ không nằm trong danh sách xuất kho của NCC!</span>
                            </p>
                            <p className="font-mono text-[11px]">{reconcileResult.unexpectedInScanned.join(', ')}</p>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Footer */}
                    <div className="flex justify-end gap-3 pt-2 border-t border-slate-100 shrink-0">
                      <button
                        type="button"
                        onClick={() => setIsReconcileModalOpen(false)}
                        className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl text-xs font-bold hover:bg-slate-50 cursor-pointer"
                      >
                        Đóng
                      </button>
                      {reconcileResult && reconcileResult.matched.length > 0 && (
                        <button
                          type="button"
                          onClick={handleApplyReconciledList}
                          className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-md shadow-emerald-600/20 flex items-center gap-1.5 cursor-pointer"
                        >
                          <Check className="w-4 h-4" />
                          <span>
                            Áp dụng {applicableCount === requiredQty ? `đủ ${requiredQty}` : `${applicableCount}`} mã đã khớp vào phiếu nhập
                          </span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
                );
              })()}

              {/* Modal Truy Vết IMEI Nguồn Gốc NCC */}
              <SerialTraceModal
                isOpen={!!traceModalSerial}
                onClose={() => setTraceModalSerial(null)}
                initialSerial={traceModalSerial || ''}
              />
            </div>
          )}
        </div>
      )}


      {/* ===================== NỘI DUNG 3: LỊCH SỬ CÁC PHIẾU NHẬP KHO ===================== */}
      {subTab === 'history' && (
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 space-y-4">
          {/* Header tiêu đề và nút Tạo phiếu */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-slate-100">
            <div>
              <div className="flex items-center space-x-3">
                <h3 className="font-bold text-blue-700 text-lg">Danh Sách Phiếu Nhập Kho</h3>
                <span className="text-xs px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 font-semibold border border-emerald-200">
                  {filteredImportTickets.length} phiếu
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Quản lý danh sách phiếu nhập kho, trạng thái phê duyệt và tiến trình kiểm hàng/nạp IMEI.
              </p>
            </div>

            <button
              onClick={() => {
                setReceiptCode(generateNewReceiptCode());
                setIsCreateModalOpen(true);
              }}
              className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition shadow-sm flex items-center justify-center space-x-1.5 cursor-pointer active:scale-95 shrink-0 self-start sm:self-auto"
            >
              <Plus className="w-4 h-4" />
              <span>Tạo phiếu nhập kho</span>
            </button>
          </div>

          {/* Thanh tìm kiếm phiếu nhập */}
          <div className="relative w-full">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={ticketSearchTerm}
              onChange={(e) => {
                setTicketSearchTerm(e.target.value);
                setImportPage(1);
              }}
              placeholder="Tìm theo mã phiếu nhập, nhà cung cấp, người tạo, kho nhận..."
              className="w-full pl-10 pr-9 py-2.5 bg-slate-50 hover:bg-slate-100/70 focus:bg-white border border-slate-200 rounded-xl text-xs outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 transition"
            />
            {ticketSearchTerm && (
              <button
                type="button"
                onClick={() => {
                  setTicketSearchTerm('');
                  setImportPage(1);
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
                title="Xóa tìm kiếm"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-300">
            <table className="w-full text-left text-sm border-collapse">
              <thead className="bg-slate-100/80 text-blue-700 text-xs uppercase font-bold border-b border-slate-300">
                <tr>
                  <th className="px-4 py-3.5 w-12 text-center">STT</th>
                  <th className="px-4 py-3.5">Mã phiếu</th>
                  <th className="px-4 py-3.5">Người tạo</th>
                  <th className="px-4 py-3.5">Nhà cung cấp</th>
                  <th className="px-4 py-3.5">Kho nhận</th>
                  <th className="px-4 py-3.5 text-center">Số lượng</th>
                  <th className="px-4 py-3.5 text-center">Tổng tiền</th>
                  <th className="px-4 py-3.5 text-center">Trạng thái</th>
                  <th className="px-4 py-3.5 text-center">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-300">
                {paginatedImportTickets.map((t, idx) => {
                  const isExpanded = expandedTicketId === t.id;
                  const ticketTotalQty = (t.items || []).reduce(
                    (sum, it) => sum + (Number(it.qty) || it.imeis?.length || 1),
                    0
                  );
                  const imeisEnteredCount = (t.items || []).reduce(
                    (sum, it) => sum + (it.imeis?.length || 0),
                    0
                  );
                  const ticketAmount = t.totalAmount || (t.items || []).reduce(
                    (sum, it) => sum + (Number(it.qty || 1) * Number(it.unitPrice || 0)),
                    0
                  );

                  return (
                    <React.Fragment key={t.id}>
                      <tr className={`${idx % 2 === 1 ? 'bg-blue-100/70' : 'bg-white'} hover:bg-blue-200/50 transition-colors`}>
                        <td className="px-4 py-3.5 text-center text-xs text-slate-400 font-mono font-medium">
                          {(importPage - 1) * importPageSize + idx + 1}
                        </td>
                        <td className="px-4 py-3.5 font-mono font-bold text-sm text-emerald-700 whitespace-nowrap">
                          {t.code || t.id}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-slate-700 font-medium whitespace-nowrap">
                          {t.creator}
                        </td>
                        <td className="px-4 py-3.5 text-xs font-semibold text-slate-800">
                          {t.supplierName || t.summary?.split('(')[1]?.replace(')', '') || 'Kho trung tâm'}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-slate-600">
                          {t.warehouseLocation || t.destination || 'Kho chính - Zone A'}
                        </td>
                        <td className="px-4 py-3.5 text-center whitespace-nowrap">
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                            {ticketTotalQty} chiếc
                          </span>
                          <p className="text-[11px] text-slate-400 mt-0.5">{t.items?.length || 1} sản phẩm</p>
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono font-bold text-sm text-emerald-700 whitespace-nowrap">
                          {formatCurrency(ticketAmount)}
                        </td>
                        <td className="px-4 py-3.5 text-center whitespace-nowrap">
                          <span
                            className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-xs font-semibold ${t.status === 'Chờ duyệt số lượng' || t.status === 'Chờ duyệt'
                              ? 'bg-amber-50 text-amber-700 border border-amber-200'
                              : t.status === 'Chờ nạp IMEI'
                                ? 'bg-blue-50 text-blue-700 border border-blue-200 font-bold'
                                : t.status === 'Đã nhập kho' || t.status === 'Đã duyệt'
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold'
                                  : 'bg-rose-50 text-rose-700 border border-rose-200'
                              }`}
                          >
                            {(t.status === 'Chờ duyệt số lượng' || t.status === 'Chờ duyệt') && <span>⏳ 1. Chờ QL duyệt</span>}
                            {t.status === 'Chờ nạp IMEI' && <span>Chờ kiểm mã ({imeisEnteredCount}/{ticketTotalQty})</span>}
                            {(t.status === 'Đã nhập kho' || t.status === 'Đã duyệt') && (
                              <>
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                <span>Đã nhập kho</span>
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
                        <td className="px-4 py-3.5 text-right space-x-2 whitespace-nowrap">
                          {t.status === 'Chờ nạp IMEI' && (
                            <button
                              type="button"
                              onClick={() => handleOpenTicketToEnterImei(t)}
                              className="px-2.5 py-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-xs font-bold transition shadow-xs cursor-pointer inline-flex items-center space-x-1"
                            >
                              <ScanBarcode className="w-3.5 h-3.5" />
                              <span>Kiểm hàng</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setQrModalData({
                              isOpen: true,
                              title: `Phiếu Nhập Kho #${t.code || t.id}`,
                              subtitle: `${t.supplierName || 'Kho trung tâm'} • ${ticketTotalQty} thiết bị`,
                              value: `RECEIPT:${t.code || t.id}`,
                              badgeText: 'MÃ QR PHIẾU NHẬP',
                              badgeColor: 'emerald',
                            })}
                            className="px-2.5 py-1.5 text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition inline-flex items-center space-x-1 text-xs font-semibold cursor-pointer border border-emerald-200"
                            title="Xem & in mã QR phiếu để quét bằng Mobile App"
                          >
                            <QrIcon className="w-3.5 h-3.5 text-emerald-600" />
                            <span>Mã QR</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setExpandedTicketId(isExpanded ? null : t.id)}
                            className="px-2.5 py-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition inline-flex items-center space-x-1 text-xs font-semibold cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>{isExpanded ? 'Đóng' : 'Chi tiết'}</span>
                          </button>
                        </td>
                      </tr>

                      {/* Vùng mở rộng xem chi tiết các mặt hàng trong phiếu nhập */}
                      {isExpanded && t.items && t.items.length > 0 && (
                        <tr className="bg-slate-50/80">
                          <td colSpan={9} className="p-4 pl-10 border-b border-slate-200">
                            <div className="bg-white rounded-xl p-3.5 border border-slate-200 space-y-2.5">
                              <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2 border-b border-slate-100 pb-2 text-xs">
                                <p className="font-bold text-slate-700 flex items-center space-x-1.5">
                                  <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                                  <span>Chi tiết mặt hàng phiếu {t.code || t.id}:</span>
                                </p>
                                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-slate-500">
                                  <span>Ngày nhập: <b>{t.receiptDate || t.createdAt || '24/10/2026'}</b></span>
                                  <span>Nơi nhận: <b>{t.warehouseLocation || t.destination || 'Kho chính'}</b></span>
                                  <span>Tổng tiền: <b className="text-emerald-700 font-mono">{formatCurrency(ticketAmount)}</b></span>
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
                                      <span className="ml-3 font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                                        SL: {it.qty} chiếc
                                      </span>
                                      {it.unitPrice ? (
                                        <span className="ml-2 text-slate-500 font-mono">
                                          &times; {formatCurrency(it.unitPrice)} = <b className="text-emerald-800">{formatCurrency((it.qty || 1) * it.unitPrice)}</b>
                                        </span>
                                      ) : null}
                                    </div>
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <span className="text-slate-500 text-[11px]">
                                        Mã ({it.imeis?.length || 0}/{it.qty}):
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
                                          (Chưa kiểm tra/nạp mã)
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
                {importTickets.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="p-8 text-center text-slate-400 text-xs">
                      Chưa có phiếu nhập kho nào. Hãy bấm "Tạo phiếu nhập mới" để bắt đầu.
                    </td>
                  </tr>
                ) : filteredImportTickets.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="p-8 text-center text-slate-400 text-xs">
                      Không tìm thấy phiếu nhập nào phù hợp với từ khóa "{ticketSearchTerm}".
                      <button
                        type="button"
                        onClick={() => {
                          setTicketSearchTerm('');
                          setImportPage(1);
                        }}
                        className="ml-2 text-emerald-600 hover:underline font-semibold cursor-pointer"
                      >
                        Xóa bộ lọc
                      </button>
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>

          {/* Thanh Phân Trang */}
          <Pagination
            currentPage={importPage}
            totalPages={totalImportPages}
            pageSize={importPageSize}
            totalItems={filteredImportTickets.length}
            onPageChange={setImportPage}
            onPageSizeChange={(newSize) => {
              setImportPageSize(newSize);
              setImportPage(1);
            }}
            pageSizeOptions={[10, 20, 50, 100]}
          />
        </div>
      )}

      {/* Modal hiển thị mã QR Phiếu Nhập Kho */}
      {qrModalData && (
        <QRCodeModal
          isOpen={qrModalData.isOpen}
          onClose={() => setQrModalData(null)}
          title={qrModalData.title}
          subtitle={qrModalData.subtitle}
          value={qrModalData.value}
          badgeText={qrModalData.badgeText}
          badgeColor={qrModalData.badgeColor}
          caption="Mã QR định danh phiếu nhập kho - Dùng Mobile App quét để kiểm tra"
        />
      )}
    </div>
  );
}
