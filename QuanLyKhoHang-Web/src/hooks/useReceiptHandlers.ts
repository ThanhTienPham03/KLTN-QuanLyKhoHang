import { useApp } from '../context/AppContext';
import { receiptApi } from '../api/receiptApi';
import { supplierApi } from '../api/supplierApi';
import { ReceiptDetail, Supplier } from '../types';

export interface UseReceiptHandlersProps {
  setActiveTab: (tab: string) => void;
  showAlert: (msg: string) => void;
}

export interface ReceiptInfoInput {
  type?: string;
  supplierName?: string;
  note?: string;
  items?: any[];
  selectedDevices?: any[];
  [key: string]: any;
}

/**
 * Hook tập trung toàn bộ business logic liên quan đến phiếu nhập/xuất kho.
 * Tất cả thao tác đều ghi thẳng vào Database qua API, sau đó gọi refreshData.
 */
export function useReceiptHandlers({ setActiveTab, showAlert }: UseReceiptHandlersProps) {
  const {
    products,
    suppliers,
    currentUser,
    isMonthLocked,
    isManager,
    approvals,
    createReceipt,
    approveReceipt,
    rejectReceipt,
    createSupplier,
    deleteSupplier,
    refreshData,
    setApprovals,
    setProducts,
    setDevices,
  } = useApp();

  // ─── Phiếu kho ───────────────────────────────────────────────────

  const handleSaveReceipt = async (receiptInfo: ReceiptInfoInput) => {
    if (isMonthLocked) {
      showAlert('Kỳ tháng hiện tại đang bị KHÓA SỔ! Không thể tạo phiếu mới.');
      return;
    }

    const { type = 'import', supplierName = '', items: incomingItems = [], selectedDevices = [] } = receiptInfo || {};
    const isImport = type === 'import';
    const typeLabel = isImport ? 'Nhập kho' : 'Xuất kho';

    // Chuẩn hóa danh sách sản phẩm trong phiếu
    let finalItems: any[] = [];
    if (incomingItems.length > 0) {
      finalItems = incomingItems.map(it => {
        const prod = products.find(p => (p.sku || p.productCode) === it.sku);
        return {
          productId: prod?.id || it.productId,
          sku: it.sku,
          name: it.name || prod?.name || prod?.productName || it.sku,
          qty: Number(it.qty) || 1,
          unitPrice: it.unitPrice || prod?.importPrice || 0,
          imeis: it.imeis || [],
        };
      });
    } else if (selectedDevices.length > 0) {
      const skuMap: Record<string, any> = {};
      for (const d of selectedDevices) {
        if (!skuMap[d.sku]) {
          const prod = products.find(p => (p.sku || p.productCode) === d.sku);
          skuMap[d.sku] = {
            productId: prod?.id,
            sku: d.sku,
            name: prod?.name || prod?.productName || d.sku,
            qty: 0,
            unitPrice: prod?.importPrice || 0,
            imeis: [],
          };
        }
        skuMap[d.sku].qty += 1;
        if (d.imei) skuMap[d.sku].imeis.push(d.imei);
      }
      finalItems = Object.values(skuMap);
    } else {
      showAlert('Phiếu chưa có sản phẩm nào. Vui lòng thêm mặt hàng trước khi gửi duyệt.');
      return;
    }

    // Tìm supplierId
    const supObj = suppliers.find(
      s => s.name === supplierName || s.supplierName === supplierName || s.id === supplierName || s.code === supplierName
    );
    const supId = supObj?.dbId || (typeof supObj?.id === 'number' ? supObj.id : null) || 1;

    const receiptCode = receiptInfo.receiptCode || receiptInfo.code || `PNK-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.floor(1000 + Math.random() * 9000)}`;
    const receiptDate = receiptInfo.receiptDate || new Date().toISOString().slice(0, 10);
    const warehouseLocation = receiptInfo.warehouseLocation || receiptInfo.destination || 'Kho trung tâm (Tổng kho công nghệ)';
    const totalAmount = receiptInfo.totalAmount || finalItems.reduce((sum, it) => sum + (it.qty * (it.unitPrice || 0)), 0);

    const payload = {
      code: receiptCode,
      receiptCode,
      type: isImport ? 'NHAP_KHO' : 'XUAT_KHO',
      receiptDate,
      warehouseLocation,
      destination: warehouseLocation,
      supplierId: supId,
      supplierName: supplierName || supObj?.name || supObj?.supplierName || 'Kho trung tâm',
      note: receiptInfo.note || `Phiếu ${typeLabel}`,
      totalAmount,
      details: finalItems.map(it => ({
        productId: it.productId,
        sku: it.sku,
        productName: it.name,
        quantity: Number(it.qty) || 1,
        unitPrice: it.unitPrice || 0,
        imeiSerials: it.imeis || [],
      })),
    };

    try {
      const res = await createReceipt(payload);
      const totalQty = finalItems.reduce((sum, it) => sum + it.qty, 0);
      const moneyFormatted = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(totalAmount);
      showAlert(`Đã tạo phiếu ${receiptCode} (SL: ${totalQty} chiếc, Tổng: ${moneyFormatted}) thành công! Phiếu đang chờ Quản lý duyệt.`);
      setActiveTab('approvals');
      return res;
    } catch (err: any) {
      showAlert(`Lỗi tạo phiếu: ${err?.message || 'Lỗi máy chủ'}`);
    }
  };

  // Bước 3 & 4: Nhân viên kiểm tra nạp mã Serial/IMEI -> Tồn kho TỰ ĐỘNG TĂNG ngay sau khi nạp xong
  // Bước 3 & 4: Nhân viên kiểm tra nạp mã Serial/IMEI -> Hoàn tất nhập kho & Tồn kho tự động tăng
  const handleSubmitTicketImeis = async (ticketId: string | number, updatedItems: ReceiptDetail[]) => {
    const targetTicket = approvals.find(t => t.id === ticketId);

    if (targetTicket?.dbId) {
      try {
        const detailsPayload = updatedItems.map(it => ({
          productId: it.productId || it.id,
          sku: it.sku || it.productCode,
          productName: it.name || it.productName,
          quantity: Number(it.quantity || it.qty) || 1,
          imeiSerials: it.imeis || it.imeiSerials || [],
        }));

        // 1. Cập nhật danh sách IMEI vào Database
        await receiptApi.updateImeis(targetTicket.dbId, detailsPayload);
        
        // 2. Kích hoạt hoàn tất nhập kho trên Backend (Hợp lệ cho cả NV kho và QL)
        await receiptApi.completeImport(targetTicket.dbId);

        // 3. Đồng bộ lại dữ liệu chuẩn xác từ Database
        if (refreshData) await refreshData();

        const totalAdded = updatedItems.reduce((sum, it) => sum + (Number(it.qty || it.quantity) || it.imeis?.length || 1), 0);
        showAlert(`Đã hoàn tất kiểm tra mã Serial/IMEI! Tồn kho đã tự động tăng +${totalAdded} chiếc và phiếu chuyển sang trạng thái "Đã nhập kho".`);
        setActiveTab('inventory');
        return;
      } catch (err: any) {
        showAlert(`Lỗi khi nạp IMEI / Hoàn tất nhập kho: ${err?.message || 'Có lỗi xảy ra'}`);
        return;
      }
    }

    showAlert('Không tìm thấy ID phiếu nhập hợp lệ trong cơ sở dữ liệu!');
  };

  // Quản lý phê duyệt / từ chối phiếu
  const handleApproval = async (id: string | number, decision: string) => {
    if (!isManager) {
      showAlert('Chỉ Quản lý kho mới có quyền phê duyệt phiếu!');
      return;
    }
    if (isMonthLocked) {
      showAlert('Kỳ tháng đang bị KHÓA SỔ! Vui lòng mở khóa trước khi phê duyệt.');
      return;
    }

    const ticket = approvals.find(a => a.id === id);
    if (!ticket) return;

    const isImport = ticket.type === 'Nhập kho' || String(ticket.id).startsWith('#PNK');
    const nowTime = new Date().toLocaleTimeString('vi-VN');

    if (decision === 'Từ chối') {
      if (ticket.dbId) {
        try {
          await rejectReceipt(ticket.dbId, 'Từ chối phiếu');
          if (refreshData) await refreshData();
          showAlert(`Đã từ chối phiếu ${id}.`);
          return;
        } catch (e: any) {
          showAlert(`Lỗi từ chối phiếu: ${e?.message || 'Có lỗi xảy ra'}`);
          return;
        }
      }
      return;
    }

    // Phiếu nhập: quy trình 2 bước
    if (isImport) {
      if (ticket.status === 'Chờ duyệt số lượng' || ticket.status === 'Chờ duyệt' || ticket.rawStatus === 'CHO_DUYET') {
        if (ticket.dbId) {
          try {
            await approveReceipt(ticket.dbId, 'Quản lý duyệt kế hoạch nhập hàng');
            if (refreshData) await refreshData();
            showAlert(`Đã duyệt kế hoạch phiếu ${id}. Phiếu chuyển sang trạng thái "Chờ nạp IMEI" để nhân viên kho kiểm đếm.`);
            return;
          } catch (e: any) {
            showAlert(`Lỗi duyệt phiếu nhập: ${e?.message || 'Có lỗi xảy ra'}`);
            return;
          }
        }
      }

      if (ticket.status === 'Chờ nạp IMEI' || ticket.rawStatus === 'CHO_NHAP_IMEI') {
        showAlert(`Phiếu ${id} đang chờ nhân viên kiểm đếm & nạp mã Serial/IMEI tại mục "Phiếu Nhập Kho" trước khi có thể hoàn tất.`);
        return;
      }

      showAlert(`Phiếu ${id} đã được xử lý trước đó (${ticket.status}).`);
      return;
    }

    // Phiếu xuất
    if (decision === 'Đã duyệt') {
      if (ticket.dbId) {
        try { await approveReceipt(ticket.dbId, null); }
        catch (e: any) { console.warn('Lỗi duyệt phiếu xuất:', e?.message); }
      }

      const ticketItems = ticket.items || ticket.details || [];
      setApprovals(prev =>
        prev.map(item =>
          item.id === id
            ? { ...item, status: 'Đã xuất kho', approvedBy: currentUser?.fullName, approvedAt: nowTime }
            : item
        )
      );

      setProducts(prev =>
        prev.map(p => {
          const pSku = p.sku || p.productCode;
          const matched = ticketItems.filter(it => (it.sku || it.productCode) === pSku);
          if (matched.length > 0) {
            const diff = matched.reduce((sum, it) => sum + (Number(it.qty || it.quantity) || 1), 0);
            return { ...p, stock: Math.max(0, (Number(p.stock || p.currentStock) || 0) - diff) };
          }
          return p;
        })
      );

      setDevices(prev => {
        let updated = [...prev];
        for (const it of ticketItems) {
          const itSku = it.sku || it.productCode;
          const ticketImeis = it.imeis || it.imeiSerials || [];
          if (ticketImeis.length > 0) {
            updated = updated.map(d =>
              ticketImeis.includes(d.imei) ? { ...d, status: 'Đã xuất' } : d
            );
          } else {
            let countNeeded = Number(it.qty || it.quantity) || 1;
            updated = updated.map(d => {
              if (countNeeded > 0 && d.sku === itSku && d.status === 'Trong kho') {
                countNeeded--;
                return { ...d, status: 'Đã xuất' };
              }
              return d;
            });
          }
        }
        return updated;
      });

      const totalCount = ticketItems.reduce((s, it) => s + (Number(it.qty || it.quantity) || 1), 0);
      showAlert(`Đã duyệt phiếu xuất ${id}: Tồn kho giảm -${totalCount} chiếc.`);
    }

    refreshData();
  };

  // ─── Nhà cung cấp ────────────────────────────────────────────────

  const handleAddSupplier = async (supplierData: Partial<Supplier>) => {
    try {
      await createSupplier({
        code: supplierData?.code?.trim() || undefined,
        name: (supplierData?.name || supplierData?.supplierName || '').trim(),
        phone: supplierData?.phone?.trim() || '',
        address: supplierData?.address?.trim() || '',
        email: supplierData?.email?.trim() || '',
        taxCode: supplierData?.taxCode?.trim() || '',
        active: true,
      });
      showAlert(`Đã thêm nhà cung cấp "${supplierData.name || supplierData.supplierName}" thành công!`);
      return true;
    } catch (err: any) {
      showAlert(`Lỗi thêm nhà cung cấp: ${err?.message || 'Không thể lưu'}`);
      return false;
    }
  };

  const handleUpdateSupplier = async (id: number | string, updatedData: Partial<Supplier>) => {
    try {
      const target = suppliers.find(s => s.id === id || s.dbId === id);
      const targetId = target?.dbId || (typeof id === 'number' ? id : null);
      if (!targetId) throw new Error('Không tìm thấy nhà cung cấp');

      await supplierApi.update(targetId, {
        code: target?.code || String(target?.id),
        name: (updatedData.name || updatedData.supplierName || '').trim(),
        phone: updatedData.phone?.trim() || '',
        address: updatedData.address?.trim() || '',
        email: updatedData.email?.trim() || '',
        taxCode: updatedData.taxCode?.trim() || '',
        active: true,
      });
      await refreshData();
      showAlert(`Đã cập nhật nhà cung cấp "${updatedData.name || updatedData.supplierName}".`);
      return true;
    } catch (err: any) {
      showAlert(`Lỗi cập nhật nhà cung cấp: ${err?.message || 'Có lỗi xảy ra'}`);
      return false;
    }
  };

  const handleDeleteSupplier = async (id: number | string, name?: string) => {
    try {
      const target = suppliers.find(s => s.id === id || s.dbId === id);
      const targetId = target?.dbId || (typeof id === 'number' ? id : null);
      if (!targetId) throw new Error('Không tìm thấy nhà cung cấp');
      await deleteSupplier(targetId);
      showAlert(`Đã xóa nhà cung cấp "${name || target?.name || target?.supplierName}".`);
    } catch (err: any) {
      showAlert(`Lỗi xóa nhà cung cấp: ${err?.message || 'Có lỗi xảy ra'}`);
    }
  };

  return {
    handleSaveReceipt,
    handleSubmitTicketImeis,
    handleApproval,
    handleAddSupplier,
    handleUpdateSupplier,
    handleDeleteSupplier,
  };
}
