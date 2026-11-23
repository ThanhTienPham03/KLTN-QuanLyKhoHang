import React, { useState, useMemo, useEffect } from 'react';
import {
  ArrowUpRight,
  AlertTriangle,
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
  QrCode as QrIcon,
  Search,
} from 'lucide-react';
import { Product, DeviceItem, Receipt, User, getProductTrackingMeta } from '../types';
import PageBanner from '../components/PageBanner';
import QRCodeModal from '../components/common/QRCodeModal';
import { useApp } from '../context/AppContext';
import { serialApi } from '../api/serialApi';
import Pagination from '../components/Pagination';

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
  const { devices: appDevices, setDevices } = useApp();
  const activeDevices = devices && devices.length > 0 ? devices : appDevices;
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isManualAddModalOpen, setIsManualAddModalOpen] = useState(false);
  const [manualImeisText, setManualImeisText] = useState('');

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
  const [selectedImeisToExport, setSelectedImeisToExport] = useState<string[]>([]);
  const [quantityInput, setQuantityInput] = useState<number>(1);
  const [exportUnitPrice, setExportUnitPrice] = useState<number>(
    products[0]?.price || (products[0] as any)?.exportPrice || 0
  );

  // Danh sách mặt hàng trong phiếu đang lập: [{ sku, name, category, qty, unitPrice, totalPrice, imeis: string[] }]
  const [pendingItems, setPendingItems] = useState<any[]>([]);
  const [expandedTicketId, setExpandedTicketId] = useState<string | number | null>(null);
  const [qrModalData, setQrModalData] = useState<{
    isOpen: boolean;
    title: string;
    subtitle?: string;
    value: string;
    badgeText?: string;
    badgeColor?: 'emerald' | 'blue' | 'amber' | 'purple';
  } | null>(null);

  // Chỉ lấy các sản phẩm đang kinh doanh (không lấy sản phẩm đã ngừng bán)
  const activeProducts = useMemo(() => {
    return products.filter((p) => p.status !== 'stopped' && (p as any).rawStatus !== 'NGUNG_BAN');
  }, [products]);

  const selectedProduct = useMemo(() => {
    return activeProducts.find((p) => (p.sku || p.productCode) === selectedSku) || activeProducts[0];
  }, [activeProducts, selectedSku]);

  // Đồng bộ lại selectedSku nếu sản phẩm hiện tại bị ngừng bán hoặc chưa chọn
  useEffect(() => {
    if (!selectedSku || !activeProducts.some((p) => (p.sku || p.productCode) === selectedSku)) {
      const firstWithStock = activeProducts.find((p) => (Number(p.stock || (p as any).currentStock) || 0) > 0);
      const chosen = firstWithStock || activeProducts[0];
      if (chosen) {
        setSelectedSku(chosen.sku || chosen.productCode || '');
        setExportUnitPrice(chosen.price || (chosen as any).exportPrice || 0);
      } else {
        setSelectedSku('');
        setExportUnitPrice(0);
      }
    }
  }, [activeProducts, selectedSku]);

  // Lắng nghe lệnh áp dụng dự thảo tự động từ Warehouse Copilot AI
  useEffect(() => {
    const handleApplyDraft = (e: any) => {
      const draft = e.detail;
      if (!draft) return;
      if (draft.receiptCode) setReceiptCode(draft.receiptCode);
      if (draft.recipient) setCustomerName(draft.recipient);
      if (draft.note) setExportNote(draft.note);
      if (draft.items && draft.items.length > 0) {
        const formattedItems = draft.items.map((it: any) => ({
          sku: it.sku,
          name: it.productName,
          category: it.categoryName || 'Thiết bị',
          qty: it.requestedQty,
          unitPrice: it.unitPrice || 0,
          totalPrice: it.totalPrice || 0,
          imeis: [],
        }));
        setPendingItems(formattedItems);
      }
      setIsCreateModalOpen(true);
    };

    window.addEventListener('techwms_apply_draft_issue', handleApplyDraft);
    return () => window.removeEventListener('techwms_apply_draft_issue', handleApplyDraft);
  }, []);

  const trackingMeta = useMemo(() => getProductTrackingMeta(selectedProduct), [selectedProduct]);
  const isSerialized = trackingMeta.isSerialized;

  // Cập nhật đơn giá xuất khi chọn sản phẩm khác
  const handleSelectProduct = (sku: string) => {
    setSelectedSku(sku);
    const prod = activeProducts.find((p) => (p.sku || p.productCode) === sku);
    if (prod) {
      setExportUnitPrice(prod.price || (prod as any).exportPrice || 0);
    }
    setQuantityInput(1);
    setImeiInput('');
    setSelectedImeisToExport([]);
  };

  const toggleSelectImei = (imei: string) => {
    setSelectedImeisToExport((prev) =>
      prev.includes(imei) ? prev.filter((code) => code !== imei) : [...prev, imei]
    );
  };

  const handleSelectAllAvailableImeis = () => {
    if (selectedImeisToExport.length === availableInStockImeis.length && availableInStockImeis.length > 0) {
      setSelectedImeisToExport([]);
    } else {
      setSelectedImeisToExport(availableInStockImeis.map((d) => d.imei));
    }
  };

  // Tổng số lượng tồn kho của sản phẩm đang chọn
  const curStock = useMemo(() => {
    return Number(selectedProduct?.stock || (selectedProduct as any)?.currentStock) || 0;
  }, [selectedProduct]);

  // Toàn bộ các mã IMEI / Serial của sản phẩm này đang có trong kho
  const registeredInStock = useMemo(() => {
    if (!selectedSku || !isSerialized) return [];
    return activeDevices.filter(
      (d) =>
        ((d as any).sku === selectedSku || (d as any).productCode === selectedSku) &&
        (d.status || 'Trong kho') === 'Trong kho'
    );
  }, [activeDevices, selectedSku, isSerialized]);

  // Số lượng máy còn thiếu mã IMEI/Serial (Ví dụ: Tồn kho 12 - đã có 3 = Thiếu 9 máy)
  const missingImeiCount = useMemo(() => {
    if (!isSerialized || curStock <= 0) return 0;
    return Math.max(0, curStock - registeredInStock.length);
  }, [isSerialized, curStock, registeredInStock.length]);

  // Danh sách các mã IMEI / Serial sẵn sàng xuất (chưa bị chọn vào phiếu)
  const availableInStockImeis = useMemo(() => {
    if (!selectedSku || !isSerialized) return [];
    const alreadyPickedImeis = pendingItems.flatMap((it) => it.imeis || []);
    return registeredInStock.filter((d) => !alreadyPickedImeis.includes(d.imei));
  }, [selectedSku, isSerialized, registeredInStock, pendingItems]);

  // Xác nhận nạp danh sách mã IMEI thủ công do người dùng dán vào
  const handleSaveManualImeis = async () => {
    if (!manualImeisText.trim() || !selectedProduct) return;
    const rawList = manualImeisText
      .split(/[\n,;]+/)
      .map((c) => c.trim().toUpperCase().replace(/\s+/g, ''))
      .filter(Boolean);

    if (rawList.length === 0) {
      if (showAlert) showAlert('Vui lòng nhập ít nhất 1 mã IMEI/Serial!');
      return;
    }

    // Lọc các mã hợp lệ và chưa có trong kho
    const existingSet = new Set(activeDevices.map((d: any) => d.imei || d.serialNumber));
    const validCodes: string[] = [];
    for (const code of rawList) {
      if (existingSet.has(code) || validCodes.includes(code)) continue;
      if (trackingMeta.kind === 'PHONE' && !/^\d{15}$/.test(code)) continue;
      validCodes.push(code);
    }

    if (validCodes.length === 0) {
      if (showAlert) showAlert('Không có mã nào hợp lệ hoặc tất cả các mã đã tồn tại trong kho!');
      return;
    }

    const newDeviceItems: DeviceItem[] = validCodes.map((code) => ({
      imei: code,
      serialNumber: code,
      barcode: code,
      sku: selectedProduct.sku,
      productCode: selectedProduct.sku,
      productName: selectedProduct.name || (selectedProduct as any).productName,
      status: 'Trong kho',
      importDate: new Date().toISOString(),
    }));

    setDevices((prev) => [...prev, ...newDeviceItems]);

    try {
      await serialApi.batchAddSerials({
        productId: selectedProduct.id,
        productCode: selectedProduct.sku,
        serials: validCodes,
      });
    } catch (e) {
      console.warn('Backend batchAddSerials sync:', e);
    }

    if (showAlert) {
      showAlert(`Đã nạp thành công ${validCodes.length} mã vào kho cho "${selectedProduct.name}"!`);
    }

    setManualImeisText('');
    setIsManualAddModalOpen(false);
  };

  // Tìm kiếm phiếu xuất kho
  const [ticketSearchTerm, setTicketSearchTerm] = useState<string>('');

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

  // Tìm kiếm phiếu xuất kho theo mã phiếu, nơi nhận / khách hàng, người tạo, kho xuất, hoặc sản phẩm
  const filteredExportTickets = useMemo(() => {
    if (!ticketSearchTerm.trim()) return exportTickets;
    const term = ticketSearchTerm.toLowerCase().trim();
    return exportTickets.filter((t) => {
      const matchCode = String(t.code || t.id || '').toLowerCase().includes(term);
      const matchDestination = String(t.supplierName || t.customerName || t.destination || '').toLowerCase().includes(term);
      const matchWarehouse = String(t.warehouseLocation || '').toLowerCase().includes(term);
      const matchCreator = String(t.creator || '').toLowerCase().includes(term);
      const matchItems = (t.items || []).some((it) =>
        String(it.productName || it.name || it.sku || '').toLowerCase().includes(term)
      );
      return matchCode || matchDestination || matchWarehouse || matchCreator || matchItems;
    });
  }, [exportTickets, ticketSearchTerm]);

  // Phân trang phiếu xuất kho (History)
  const [exportPage, setExportPage] = useState<number>(1);
  const [exportPageSize, setExportPageSize] = useState<number>(10);
  const totalExportPages = Math.max(1, Math.ceil(filteredExportTickets.length / exportPageSize));
  const paginatedExportTickets = useMemo(() => {
    const start = (exportPage - 1) * exportPageSize;
    return filteredExportTickets.slice(start, start + exportPageSize);
  }, [filteredExportTickets, exportPage, exportPageSize]);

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

  // Thêm danh sách mã IMEI đã chọn vào phiếu xuất
  const handleAddSelectedImeisToReceipt = (codesToAddParam?: string[]) => {
    const codesToAdd = codesToAddParam || selectedImeisToExport;
    if (!codesToAdd || codesToAdd.length === 0) {
      if (showAlert) showAlert('Vui lòng chọn ít nhất 1 mã Serial / IMEI cần xuất!');
      return;
    }

    if (!selectedProduct) {
      if (showAlert) showAlert('Vui lòng chọn sản phẩm cần xuất!');
      return;
    }

    if (selectedProduct.status === 'stopped' || (selectedProduct as any).rawStatus === 'NGUNG_BAN') {
      if (showAlert) showAlert(`Sản phẩm "${selectedProduct.name}" đã ngừng bán, không thể xuất kho!`);
      return;
    }

    // Lọc các mã chưa có trong phiếu
    const allPickedImeis = pendingItems.flatMap((it) => it.imeis || []);
    const validCodes = codesToAdd.filter((c) => !allPickedImeis.includes(c));

    if (validCodes.length === 0) {
      if (showAlert) showAlert('Tất cả các mã được chọn đã có trong phiếu xuất!');
      return;
    }

    const price = Math.max(0, Number(exportUnitPrice) || 0);

    setPendingItems((prev) => {
      const existingIndex = prev.findIndex((item) => item.sku === selectedProduct.sku);
      if (existingIndex >= 0) {
        const updated = [...prev];
        const newImeis = [...(updated[existingIndex].imeis || []), ...validCodes];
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
          qty: validCodes.length,
          unitPrice: price,
          totalPrice: validCodes.length * price,
          imeis: validCodes,
        },
      ];
    });

    setSelectedImeisToExport([]);
    if (showAlert) {
      showAlert(`Đã thêm ${validCodes.length} mã vào phiếu xuất (${selectedProduct.name})!`);
    }
  };

  // Thêm mã IMEI vào phiếu xuất (đơn lẻ)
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

    if (selectedProduct.status === 'stopped' || (selectedProduct as any).rawStatus === 'NGUNG_BAN') {
      if (showAlert) showAlert(`Sản phẩm "${selectedProduct.name}" đã ngừng bán, không thể xuất kho!`);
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

  // Thêm mặt hàng quản lý theo số lượng (Tai nghe, Cáp sạc, Phụ kiện - Không có IMEI)
  const handleAddQuantityItem = () => {
    if (!selectedProduct) return;
    if (selectedProduct.status === 'stopped' || (selectedProduct as any).rawStatus === 'NGUNG_BAN') {
      if (showAlert) showAlert(`Sản phẩm "${selectedProduct.name}" đã ngừng bán, không thể xuất kho!`);
      return;
    }
    const qty = Number(quantityInput) || 1;
    if (qty <= 0) {
      if (showAlert) showAlert('Số lượng xuất phải lớn hơn 0!');
      return;
    }
    const currentStock = Number(selectedProduct.stock || (selectedProduct as any).currentStock) || 0;
    const existing = pendingItems.find((it) => it.sku === selectedProduct.sku);
    const existingQty = existing ? Number(existing.qty) || 0 : 0;
    if (existingQty + qty > currentStock) {
      if (showAlert) showAlert(`Tồn kho chỉ còn ${currentStock} (đã chọn ${existingQty}). Không đủ để xuất thêm ${qty}!`);
      return;
    }

    const price = Math.max(0, Number(exportUnitPrice) || 0);

    setPendingItems((prev) => {
      const idx = prev.findIndex((it) => it.sku === selectedProduct.sku);
      if (idx >= 0) {
        const updated = [...prev];
        const newQty = (Number(updated[idx].qty) || 0) + qty;
        updated[idx] = {
          ...updated[idx],
          qty: newQty,
          unitPrice: price > 0 ? price : updated[idx].unitPrice,
          totalPrice: newQty * (price > 0 ? price : updated[idx].unitPrice),
        };
        return updated;
      }
      return [
        ...prev,
        {
          sku: selectedProduct.sku,
          name: selectedProduct.name || (selectedProduct as any).productName,
          category: selectedProduct.category,
          unit: selectedProduct.unit || 'chiếc',
          qty,
          unitPrice: price,
          totalPrice: qty * price,
          imeis: [],
        },
      ];
    });

    if (showAlert) {
      showAlert(`Đã thêm ${qty} ${selectedProduct.unit || 'chiếc'} "${selectedProduct.name}" vào phiếu xuất!`);
    }
    setQuantityInput(1);
  };

  // Cập nhật số lượng mặt hàng trong phiếu xuất
  const handleUpdateItemQty = (sku: string, newQty: number) => {
    if (newQty <= 0) {
      handleRemoveItemFromReceipt(sku);
      return;
    }
    const prod = products.find((p) => (p.sku || p.productCode) === sku);
    const maxStock = Number(prod?.stock || (prod as any)?.currentStock) || 9999;
    if (newQty > maxStock) {
      if (showAlert) showAlert(`Tồn kho chỉ còn ${maxStock}. Không thể vượt quá tồn kho!`);
      return;
    }
    setPendingItems((prev) =>
      prev.map((it) => {
        if (it.sku === sku) {
          return {
            ...it,
            qty: newQty,
            totalPrice: newQty * (it.unitPrice || 0),
          };
        }
        return it;
      })
    );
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
      if (showAlert) showAlert('Phiếu xuất chưa có sản phẩm nào. Vui lòng thêm mặt hàng trước khi xác nhận!');
      return;
    }

    // Kiểm tra các thiết bị yêu cầu Serial/IMEI (Điện thoại, Laptop, Máy tính bảng) đã chọn đủ mã chưa
    for (const item of pendingItems) {
      const prodMeta = getProductTrackingMeta(products.find((p) => (p.sku || p.productCode) === item.sku) || item);
      if (prodMeta.isSerialized) {
        const pickedCount = item.imeis?.length || 0;
        if (pickedCount < (Number(item.qty) || 1)) {
          if (showAlert) {
            showAlert(`Sản phẩm "${item.name}" yêu cầu chọn đủ ${item.qty} ${prodMeta.label}! Hiện mới có ${pickedCount}.`);
          }
          return;
        }
      }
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
            <p className="font-bold text-sm text-amber-900">Kỳ tháng {new Date().getMonth() + 1}/{new Date().getFullYear()} đang ở trạng thái KHÓA SỔ</p>
            <p className="text-amber-700 mt-0.5">
              Hệ thống tạm khóa việc lập và duyệt phiếu xuất mới để bảo toàn số liệu kiểm toán.
            </p>
          </div>
        </div>
      )}

      {/* Hero Banner Chuyên Nghiệp */}
      <PageBanner
        badge="NGHIỆP VỤ XUẤT KHO • ĐIỀU CHUYỂN & BÁN LẺ"
        badgeDotColor="bg-blue-400"
        title="Quản Lý & Lập Phiếu Xuất Kho"
        icon={ArrowUpRight}
        iconGradient="from-blue-600 via-indigo-600 to-sky-500"
        stats={[
          { label: 'Tổng phiếu xuất', value: `${exportTickets.length} phiếu`, icon: FileText, color: 'blue' },
          { label: 'Kho xuất hàng', value: 'Zone A - Tổng', icon: Boxes, color: 'emerald' },
          { label: 'Mặt hàng có sẵn', value: `${products.length} SKU`, icon: Boxes, color: 'indigo' },
        ]}
      />


      {/* MODAL: TỰ NHẬP DANH SÁCH MÃ IMEI/SERIAL CÒN THIẾU */}
      {isManualAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full shadow-2xl border border-slate-200 p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex justify-between items-start border-b border-slate-100 pb-3">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shadow-md shadow-amber-500/20">
                  <ScanBarcode className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-800 text-base">Nạp Bổ Sung {trackingMeta.label}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Sản phẩm: <b>{selectedProduct?.name}</b> (Tồn kho: {curStock} • Đã có: {registeredInStock.length} • Cần nạp: {missingImeiCount})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsManualAddModalOpen(false);
                  setManualImeisText('');
                }}
                className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-rose-100 hover:text-rose-600 text-slate-500 flex items-center justify-center cursor-pointer transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-700">
                Dán hoặc nhập danh sách mã {trackingMeta.kind === 'PHONE' ? 'IMEI (15 số)' : 'Serial'} cần nạp:
              </label>
              <textarea
                rows={6}
                value={manualImeisText}
                onChange={(e) => setManualImeisText(e.target.value)}
                placeholder={`Mỗi mã một dòng hoặc cách nhau bởi dấu phẩy\nVí dụ:\n358921102938494\n358921102938495\n358921102938496`}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs font-mono text-slate-800 outline-none focus:bg-white focus:border-amber-500 focus:ring-2 focus:ring-amber-100"
              />
              <div className="flex justify-between items-center text-[11px] text-slate-500">
                <span>
                  Đã nhập: <b>{manualImeisText.split(/[\n,;]+/).filter((c) => c.trim()).length}</b> mã
                </span>

              </div>
            </div>

            <div className="border-t border-slate-100 pt-3 flex justify-end space-x-2">
              <button
                type="button"
                onClick={() => {
                  setIsManualAddModalOpen(false);
                  setManualImeisText('');
                }}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={handleSaveManualImeis}
                className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold shadow-md cursor-pointer flex items-center space-x-1.5"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Xác nhận nạp vào kho</span>
              </button>
            </div>
          </div>
        </div>
      )}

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
                    <input
                      type="text"
                      value={exportReason}
                      onChange={(e) => setExportReason(e.target.value)}
                      placeholder="VD: Xuất bán lẻ cho khách, Xuất sỉ đại lý..."
                      className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                    />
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

              {/* 2. CHỌN SẢN PHẨM & QUẢN LÝ XUẤT HÀNG */}
              <div className="bg-white p-5 md:p-6 rounded-2xl shadow-sm border border-slate-200 space-y-4">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 border-b border-slate-100 pb-3">
                  <h3 className="font-bold text-slate-800 text-xs uppercase tracking-wider flex items-center space-x-2">
                    <Boxes className="w-4 h-4 text-blue-600" />
                    <span>2. Sản phẩm cần xuất hàng {isSerialized ? `& Chọn ${trackingMeta.label}` : '(Quản lý theo số lượng)'}</span>
                  </h3>
                  <div className="flex items-center space-x-2">
                    <span className="text-xs text-slate-500">
                      Đã chọn: <b className="text-slate-800">{pendingItems.length}</b> mặt hàng &bull;
                    </span>
                    <span className="text-xs font-bold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-200">
                      Tổng {totalQuantity} sản phẩm {totalImeisCount > 0 ? `(${totalImeisCount} mã ${trackingMeta.kind === 'PHONE' ? 'IMEI' : 'Serial'})` : ''}
                    </span>
                  </div>
                </div>

                {/* Form chọn sản phẩm & Quét/chọn mã */}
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
                            Tồn kho: {selectedProduct.stock || (selectedProduct as any).currentStock || 0} {selectedProduct.unit || 'chiếc'}
                          </span>
                          <span className={`px-2 py-0.5 rounded-md font-bold text-[10px] ${
                            isSerialized
                              ? (trackingMeta.kind === 'PHONE' ? 'bg-purple-100 text-purple-800' : 'bg-indigo-100 text-indigo-800')
                              : 'bg-emerald-100 text-emerald-800'
                          }`}>
                            {isSerialized ? trackingMeta.badgeText : 'Quản lý số lượng'}
                          </span>
                        </div>
                      )}
                    </div>
                    <select
                      value={selectedSku}
                      onChange={(e) => handleSelectProduct(e.target.value)}
                      className="w-full bg-white border border-slate-300 hover:border-slate-400 focus:border-blue-500 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-800 outline-none focus:ring-2 focus:ring-blue-100 transition shadow-2xs cursor-pointer"
                    >
                      {activeProducts.length === 0 ? (
                        <option value="">-- Không có sản phẩm đang kinh doanh --</option>
                      ) : (
                        activeProducts.map((p) => {
                          const curStock = Number(p.stock || (p as any).currentStock) || 0;
                          const pMeta = getProductTrackingMeta(p);
                          return (
                            <option key={p.sku} value={p.sku} disabled={curStock <= 0}>
                              {p.name} — [SKU: {p.sku}] (Tồn: {curStock} {p.unit || 'chiếc'}) — {pMeta.badgeText}
                            </option>
                          );
                        })
                      )}
                    </select>
                  </div>

                  {/* NẾU LÀ THIẾT BỊ CÓ SERIAL / IMEI (ĐIỆN THOẠI, LAPTOP, MÁY TÍNH BẢNG) */}
                  {isSerialized ? (
                    <>
                      {/* KHUNG CẢNH BÁO NẾU PHÁT HIỆN THIẾU MÃ IMEI/SERIAL TRONG KHO */}
                      {missingImeiCount > 0 && (
                        <div className="p-3.5 bg-amber-500/10 border border-amber-500/30 rounded-2xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2.5">
                          <div className="space-y-0.5">
                            <div className="flex items-center space-x-2">
                              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                              <span className="font-bold text-xs text-amber-900">
                                Phát hiện thiếu {trackingMeta.label}: Tồn kho {curStock} máy nhưng chỉ có {registeredInStock.length} máy có {trackingMeta.kind === 'PHONE' ? 'mã IMEI' : 'mã Serial'}
                              </span>
                              <span className="text-[10px] bg-rose-500 text-white font-extrabold px-2 py-0.5 rounded-full animate-pulse">
                                Thiếu {missingImeiCount} máy
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-600">
                              Cần nạp bổ sung {missingImeiCount} mã {trackingMeta.kind === 'PHONE' ? 'IMEI' : 'Serial'} để cập nhật lại kho và đủ điều kiện xuất kho.
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => setIsManualAddModalOpen(true)}
                              className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold transition shadow-sm flex items-center space-x-1.5 cursor-pointer active:scale-95"
                            >
                              <ScanBarcode className="w-3.5 h-3.5 text-white" />
                              <span>📝 Nhập danh sách mã</span>
                            </button>
                          </div>
                        </div>
                      )}

                      {/* HÀNG: CHỌN MÃ IMEI CẦN XUẤT */}
                      <div className="space-y-2">
                        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-1.5 text-xs">
                          <label className="font-bold text-slate-700 flex items-center space-x-1.5">
                            <ScanBarcode className="w-4 h-4 text-blue-600" />
                            <span>
                              Chọn {trackingMeta.label} cần xuất: ({availableInStockImeis.length} {trackingMeta.unitDefault} sẵn sàng trong kho)
                            </span>
                          </label>
                          <div className="flex items-center space-x-2 text-[11px]">
                            {availableInStockImeis.length > 1 && (
                              <button
                                type="button"
                                onClick={handleSelectAllAvailableImeis}
                                className="font-bold text-blue-600 hover:text-blue-700 hover:underline cursor-pointer"
                              >
                                {selectedImeisToExport.length === availableInStockImeis.length && availableInStockImeis.length > 0
                                  ? 'Bỏ chọn tất cả'
                                  : 'Chọn tất cả'}
                              </button>
                            )}
                            <span className="text-slate-400">&bull; Click vào mã để tick chọn</span>
                          </div>
                        </div>

                        <div className="p-3 bg-white border border-slate-200 rounded-xl flex flex-wrap gap-2 max-h-48 overflow-y-auto shadow-2xs">
                          {availableInStockImeis.map((dev) => {
                            const isSelected = selectedImeisToExport.includes(dev.imei);
                            return (
                              <button
                                key={dev.imei}
                                type="button"
                                onClick={() => toggleSelectImei(dev.imei)}
                                className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition flex items-center space-x-2 cursor-pointer border select-none ${
                                  isSelected
                                    ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                                    : 'bg-slate-50 hover:bg-blue-50 text-slate-700 hover:text-blue-700 border-slate-200 hover:border-blue-300'
                                }`}
                              >
                                <span
                                  className={`w-3.5 h-3.5 rounded flex items-center justify-center text-[10px] font-bold ${
                                    isSelected ? 'bg-white text-blue-600' : 'border border-slate-300 bg-white'
                                  }`}
                                >
                                  {isSelected ? '✓' : ''}
                                </span>
                                <span>{dev.imei}</span>
                              </button>
                            );
                          })}

                          {availableInStockImeis.length === 0 && (
                            <p className="text-xs text-slate-400 p-3 text-center w-full">
                              Tất cả mã IMEI của sản phẩm này đã được chọn hoặc không còn hàng khả dụng trong kho.
                            </p>
                          )}
                        </div>
                      </div>

                      {/* HÀNG: ĐƠN GIÁ & NÚT THÊM VÀO PHIẾU XUẤT */}
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end pt-1">
                        <div className="sm:col-span-6 space-y-1">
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

                        <div className="sm:col-span-6">
                          <button
                            type="button"
                            disabled={selectedImeisToExport.length === 0}
                            onClick={() => handleAddSelectedImeisToReceipt()}
                            className="w-full h-10 px-4 bg-blue-600 hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold rounded-xl text-xs transition shadow-md shadow-blue-600/20 flex items-center justify-center space-x-2 cursor-pointer active:scale-95"
                          >
                            <Plus className="w-4 h-4" />
                            <span>
                              {selectedImeisToExport.length > 0
                                ? `+ Thêm vào phiếu (${selectedImeisToExport.length} ${trackingMeta.kind === 'PHONE' ? 'mã IMEI' : 'mã Serial'})`
                                : `Vui lòng tick chọn mã ${trackingMeta.kind === 'PHONE' ? 'IMEI' : 'Serial'} ở trên`}
                            </span>
                          </button>
                        </div>
                      </div>
                    </>
                  ) : (
                    /* NẾU LÀ TAI NGHE, CÁP SẠC, PHỤ KIỆN (QUẢN LÝ THEO SỐ LƯỢNG - KHÔNG CÓ IMEI) */
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        handleAddQuantityItem();
                      }}
                      className="space-y-3 pt-1"
                    >
                      <div className="p-3 bg-blue-50/70 border border-blue-200 rounded-xl text-xs text-blue-800 flex items-center space-x-2">
                        <Boxes className="w-4 h-4 text-blue-600 shrink-0" />
                        <span>
                          Mặt hàng <b>{selectedProduct?.name}</b> là tai nghe / phụ kiện &bull; Quản lý theo <b>số lượng tồn kho</b> (không sử dụng mã IMEI). Vui lòng nhập số lượng cần xuất bên dưới.
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                        {/* Số lượng cần xuất */}
                        <div className="sm:col-span-4 space-y-1">
                          <label className="block text-xs font-bold text-slate-700">
                            Số lượng xuất ({selectedProduct?.unit || 'chiếc'}) <span className="text-rose-500">*</span>
                          </label>
                          <div className="relative">
                            <input
                              type="number"
                              min="1"
                              max={selectedProduct?.stock || (selectedProduct as any)?.currentStock || 9999}
                              value={quantityInput}
                              onChange={(e) => setQuantityInput(Math.max(1, parseInt(e.target.value) || 1))}
                              className="w-full h-10 bg-white border border-slate-300 rounded-xl px-3.5 text-xs font-bold font-mono text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 shadow-2xs"
                            />
                            <span className="absolute right-3 top-2.5 text-xs text-slate-400 font-semibold pointer-events-none">
                              {selectedProduct?.unit || 'chiếc'}
                            </span>
                          </div>
                        </div>

                        {/* Đơn giá xuất */}
                        <div className="sm:col-span-4 space-y-1">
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

                        {/* Nút Thêm vào phiếu */}
                        <div className="sm:col-span-4">
                          <button
                            type="submit"
                            className="w-full h-10 px-4 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-bold rounded-xl text-xs transition shadow-md shadow-emerald-600/20 flex items-center justify-center space-x-1.5 cursor-pointer whitespace-nowrap"
                          >
                            <Plus className="w-4 h-4" />
                            <span>+ Thêm {quantityInput} {selectedProduct?.unit || 'chiếc'} vào phiếu</span>
                          </button>
                        </div>
                      </div>
                    </form>
                  )}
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
                            <div className="flex items-center justify-center space-x-1">
                              {(!item.imeis || item.imeis.length === 0) && (
                                <button
                                  type="button"
                                  onClick={() => handleUpdateItemQty(item.sku, Math.max(1, (Number(item.qty) || 1) - 1))}
                                  className="w-5 h-5 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold flex items-center justify-center text-xs cursor-pointer"
                                  title="Giảm 1"
                                >
                                  -
                                </button>
                              )}
                              <span className="font-bold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-lg border border-blue-200 font-mono text-xs">
                                {item.qty} {item.unit || (item.imeis && item.imeis.length > 0 ? 'máy' : 'chiếc')}
                              </span>
                              {(!item.imeis || item.imeis.length === 0) && (
                                <button
                                  type="button"
                                  onClick={() => handleUpdateItemQty(item.sku, (Number(item.qty) || 1) + 1)}
                                  className="w-5 h-5 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold flex items-center justify-center text-xs cursor-pointer"
                                  title="Tăng 1"
                                >
                                  +
                                </button>
                              )}
                            </div>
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
                                    title="Xóa mã này"
                                  >
                                    &times;
                                  </button>
                                </span>
                              ))}
                              {(!item.imeis || item.imeis.length === 0) && (
                                <span className="text-[11px] bg-slate-100 text-slate-600 font-medium px-2 py-0.5 rounded border border-slate-200">
                                  Quản lý theo số lượng (Không có IMEI)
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
                            Chưa có mặt hàng nào được thêm vào phiếu xuất. Hãy chọn sản phẩm ở khung phía trên để thêm vào phiếu.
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
                  className={`px-5 py-2.5 font-bold rounded-xl text-xs transition shadow-md flex items-center space-x-2 cursor-pointer ${isMonthLocked || pendingItems.length === 0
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
        {/* Header tiêu đề và nút Tạo phiếu */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div>
            <div className="flex items-center space-x-3">
              <h3 className="font-bold text-slate-800 text-base">Danh Sách Phiếu Xuất Kho</h3>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 font-semibold border border-blue-200">
                {filteredExportTickets.length} phiếu
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Quản lý danh sách phiếu xuất kho, trạng thái phê duyệt và tiến trình giao hàng/xuất chuyển.
            </p>
          </div>

          <button
            onClick={() => {
              setReceiptCode(generateNewExportReceiptCode());
              setIsCreateModalOpen(true);
            }}
            className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition shadow-sm flex items-center justify-center space-x-1.5 cursor-pointer active:scale-95 shrink-0 self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>Tạo phiếu xuất kho</span>
          </button>
        </div>

        {/* Thanh tìm kiếm phiếu xuất */}
        <div className="relative w-full">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={ticketSearchTerm}
            onChange={(e) => {
              setTicketSearchTerm(e.target.value);
              setExportPage(1);
            }}
            placeholder="Tìm theo mã phiếu xuất, nơi nhận / đối tác, người tạo, kho xuất..."
            className="w-full pl-10 pr-9 py-2.5 bg-slate-50 hover:bg-slate-100/70 focus:bg-white border border-slate-200 rounded-xl text-xs outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition"
          />
          {ticketSearchTerm && (
            <button
              type="button"
              onClick={() => {
                setTicketSearchTerm('');
                setExportPage(1);
              }}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
              title="Xóa tìm kiếm"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase font-semibold">
              <tr>
                <th className="p-3.5">Mã phiếu</th>
                <th className="p-3.5">Ngày xuất</th>
                <th className="p-3.5">Người tạo</th>
                <th className="p-3.5">Kho xuất</th>
                <th className="p-3.5">Nơi nhận / Đơn vị nhận</th>
                <th className="p-3.5 text-center">Số lượng</th>
                <th className="p-3.5 text-right">Tổng tiền</th>
                <th className="p-3.5 text-center">Trạng thái</th>
                <th className="p-3.5 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {paginatedExportTickets.map((t) => {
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
                      <td className="p-3.5 font-mono font-bold text-xs text-blue-700 whitespace-nowrap">
                        {t.code || t.id}
                      </td>
                      <td className="p-3.5 text-xs text-slate-600 whitespace-nowrap">
                        {t.receiptDate || t.createdAt || 'Hôm nay'}
                      </td>
                      <td className="p-3.5 text-xs text-slate-700 font-medium whitespace-nowrap">
                        {t.creator}
                      </td>
                      <td className="p-3.5 text-xs text-slate-600">
                        {t.warehouseLocation || t.destination || 'Kho chính - Zone A'}
                      </td>
                      <td className="p-3.5 text-xs font-semibold text-slate-800">
                        {(t as any).recipient ||
                          t.customerName ||
                          t.supplierName ||
                          t.summary?.split('(')[1]?.replace(')', '') ||
                          'Đơn vị nhận'}
                      </td>
                      <td className="p-3.5 text-center whitespace-nowrap">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                          {ticketTotalQty} chiếc
                        </span>
                        <p className="text-[10px] text-slate-400 mt-0.5">{t.items?.length || 1} sản phẩm</p>
                      </td>
                      <td className="p-3.5 text-right font-mono font-bold text-xs text-blue-700 whitespace-nowrap">
                        {formatCurrency(ticketAmount)}
                      </td>
                      <td className="p-3.5 text-center whitespace-nowrap">
                        <span
                          className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-xs font-semibold ${t.status === 'Chờ duyệt số lượng' || t.status === 'Chờ duyệt'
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
                              <span>Đã xuất kho</span>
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
                      <td className="p-3.5 text-right space-x-2 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setQrModalData({
                            isOpen: true,
                            title: `Phiếu Xuất Kho #${t.code || t.id}`,
                            subtitle: `${(t as any).recipient || t.customerName || t.destination || t.summary || 'Khách hàng / Đại lý'} • ${ticketTotalQty} thiết bị`,
                            value: `ISSUE:${t.code || t.id}`,
                            badgeText: 'MÃ QR PHIẾU XUẤT',
                            badgeColor: 'blue',
                          })}
                          className="p-1.5 text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition inline-flex items-center space-x-1 text-xs font-semibold cursor-pointer border border-blue-200"
                          title="Xem & in mã QR phiếu để quét bằng Mobile App"
                        >
                          <QrIcon className="w-3.5 h-3.5 text-blue-600" />
                          <span>Mã QR</span>
                        </button>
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
                        <td colSpan={9} className="p-4 pl-10 border-b border-slate-200">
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
              {exportTickets.length === 0 ? (
                <tr>
                  <td colSpan={9} className="p-8 text-center text-slate-400 text-xs">
                    Chưa có phiếu xuất kho nào. Hãy bấm "Tạo phiếu xuất kho" để bắt đầu.
                  </td>
                </tr>
              ) : filteredExportTickets.length === 0 ? (
                <tr>
                  <td colSpan={9} className="p-8 text-center text-slate-400 text-xs">
                    Không tìm thấy phiếu xuất nào phù hợp với từ khóa "{ticketSearchTerm}".
                    <button
                      type="button"
                      onClick={() => {
                        setTicketSearchTerm('');
                        setExportPage(1);
                      }}
                      className="ml-2 text-blue-600 hover:underline font-semibold cursor-pointer"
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
          currentPage={exportPage}
          totalPages={totalExportPages}
          pageSize={exportPageSize}
          totalItems={filteredExportTickets.length}
          onPageChange={setExportPage}
          onPageSizeChange={(newSize) => {
            setExportPageSize(newSize);
            setExportPage(1);
          }}
          pageSizeOptions={[10, 20, 50, 100]}
        />
      </div>

      {/* Modal hiển thị mã QR Phiếu Xuất Kho */}
      {qrModalData && (
        <QRCodeModal
          isOpen={qrModalData.isOpen}
          onClose={() => setQrModalData(null)}
          title={qrModalData.title}
          subtitle={qrModalData.subtitle}
          value={qrModalData.value}
          badgeText={qrModalData.badgeText}
          badgeColor={qrModalData.badgeColor}
          caption="Mã QR định danh phiếu xuất kho - Dùng Mobile App quét để kiểm tra"
        />
      )}
    </div>
  );
}
