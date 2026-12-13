import React, { useState, useMemo, useEffect } from 'react';
import {
  FileText,
  FileSpreadsheet,
  ArrowDownRight,
  ArrowUpRight,
  Boxes,
  Calendar,
  Clock,
  Lock,
  Unlock,
  ChevronLeft,
  ChevronRight,
  Search,
  Filter,
  DollarSign,
  Download,
  RefreshCw,
} from 'lucide-react';
import { AccountingNxtReport, Product, Receipt } from '../types';
import PageBanner from '../components/PageBanner';
import ExportConfirmModal from '../components/common/ExportConfirmModal';
import { useApp } from '../context/AppContext';
import { monthLockApi } from '../api/monthLockApi';
import { reportApi } from '../api/reportApi';

interface ReportsPageProps {
  showAlert?: (msg: string) => void;
  products?: Product[];
  approvals?: Receipt[];
}

export default function ReportsPage({ showAlert, products = [], approvals = [] }: ReportsPageProps) {
  const { monthLocks = [] } = useApp();

  const currentMonth = useMemo(() => new Date().getMonth() + 1, []);
  const currentYear = useMemo(() => new Date().getFullYear(), []);

  // State chọn Tháng và Năm
  const [selectedMonth, setSelectedMonth] = useState<number>(currentMonth);
  const [selectedYear, setSelectedYear] = useState<number>(currentYear);

  // Modal xác nhận xuất file Excel / PDF
  const [exportConfirmModal, setExportConfirmModal] = useState<{
    isOpen: boolean;
    type: 'EXCEL' | 'PDF';
  }>({
    isOpen: false,
    type: 'EXCEL',
  });

  // Bộ lọc tìm kiếm SKU/tên sản phẩm và danh mục
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');

  // Số liệu đóng băng từ kỳ đã chốt sổ (nếu có)
  const [lockedDetails, setLockedDetails] = useState<any[] | null>(null);
  const [isLoadingLockedDetails, setIsLoadingLockedDetails] = useState<boolean>(false);

  // Báo cáo Nhập - Xuất - Tồn kế toán (Giá xuất bình quân từ Backend)
  const [accountingReport, setAccountingReport] = useState<AccountingNxtReport | null>(null);
  const [isLoadingReport, setIsLoadingReport] = useState<boolean>(false);

  // Kiểm tra xem kỳ được chọn có bị khóa sổ không
  const isPeriodLocked = useMemo(() => {
    return monthLocks.some((l: any) => {
      const y = l.year ?? l.closingYear;
      const m = l.month ?? l.closingMonth;
      const locked = l.locked ?? l.isLocked ?? (l.status === 'CLOSED');
      return y === selectedYear && m === selectedMonth && Boolean(locked);
    });
  }, [monthLocks, selectedYear, selectedMonth]);

  const isCurrentPeriod = selectedYear === currentYear && selectedMonth === currentMonth;

  // Tải báo cáo NXT kế toán theo phương pháp Bình quân từ Backend
  useEffect(() => {
    let isMounted = true;
    setIsLoadingReport(true);
    reportApi
      .getAccountingNxtReport(selectedYear, selectedMonth)
      .then((res) => {
        if (!isMounted) return;
        setAccountingReport(res || null);
      })
      .catch(() => {
        if (!isMounted) return;
        setAccountingReport(null);
      })
      .finally(() => {
        if (isMounted) setIsLoadingReport(false);
      });
    return () => {
      isMounted = false;
    };
  }, [selectedYear, selectedMonth, products, approvals, monthLocks]);

  // Lấy chi tiết snapshot dự phòng nếu endpoint accounting-nxt chưa khả dụng
  useEffect(() => {
    let isMounted = true;
    if (isPeriodLocked && !accountingReport) {
      setIsLoadingLockedDetails(true);
      monthLockApi
        .getDetails(selectedYear, selectedMonth)
        .then((res: any) => {
          if (!isMounted) return;
          const details = res?.details || res?.closingDetails || (Array.isArray(res) ? res : null);
          setLockedDetails(details && details.length > 0 ? details : null);
        })
        .catch(() => {
          if (!isMounted) return;
          setLockedDetails(null);
        })
        .finally(() => {
          if (isMounted) setIsLoadingLockedDetails(false);
        });
    } else {
      setLockedDetails(null);
      setIsLoadingLockedDetails(false);
    }
    return () => {
      isMounted = false;
    };
  }, [selectedYear, selectedMonth, isPeriodLocked, accountingReport]);

  // Hàm trích xuất Date từ phiếu kho chuẩn xác
  const getTicketDate = (ticket: any): Date | null => {
    if (!ticket) return null;

    // 1. Kiểm tra các trường ngày trong object
    const candidates = [
      ticket.receiptDate,
      ticket.issueDate,
      ticket.createdAt,
      ticket.approvedAt,
      ticket.date,
    ];

    for (const dStr of candidates) {
      if (!dStr) continue;
      if (dStr instanceof Date && !isNaN(dStr.getTime())) return dStr;

      const s = String(dStr).trim();

      // Bắt định dạng ngày tháng kiểu Việt Nam: DD/MM/YYYY (ví dụ: "19:28:01 5/11/2026", "05/11/2026", "5/11/2026 19:28:01")
      const dmyMatch = s.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
      if (dmyMatch) {
        const day = parseInt(dmyMatch[1], 10);
        const month = parseInt(dmyMatch[2], 10) - 1;
        const year = parseInt(dmyMatch[3], 10);
        return new Date(year, month, day);
      }

      // Bắt định dạng chuẩn ISO: YYYY-MM-DD (ví dụ: "2026-11-05", "2026-11-05T19:28:01")
      const ymdMatch = s.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
      if (ymdMatch) {
        const year = parseInt(ymdMatch[1], 10);
        const month = parseInt(ymdMatch[2], 10) - 1;
        const day = parseInt(ymdMatch[3], 10);
        return new Date(year, month, day);
      }

      const d = new Date(s);
      if (!isNaN(d.getTime())) return d;
    }

    // 2. Dự phòng: Trích xuất từ mã phiếu PN-YYMMDD-XXXX, PNK-YYYYMMDD-XXXX, PX-YYMMDD-XXXX, PXK-YYYYMMDD-XXXX
    const code = String(ticket.code || ticket.id || '');
    const longCodeMatch = code.match(/P[NX]K?-(\d{4})(\d{2})(\d{2})/i);
    if (longCodeMatch) {
      const year = parseInt(longCodeMatch[1], 10);
      const month = parseInt(longCodeMatch[2], 10) - 1;
      const day = parseInt(longCodeMatch[3], 10);
      return new Date(year, month, day);
    }
    const codeMatch = code.match(/P[NX]-(\d{2})(\d{2})(\d{2})/i);
    if (codeMatch) {
      const year = 2000 + parseInt(codeMatch[1], 10);
      const month = parseInt(codeMatch[2], 10) - 1;
      const day = parseInt(codeMatch[3], 10);
      return new Date(year, month, day);
    }

    return null;
  };

  // Thống kê tổng số phiếu trong tháng được chọn (ưu tiên số liệu chuẩn từ Backend)
  const { selectedMonthImportTicketsCount, selectedMonthExportTicketsCount, selectedMonthTicketsCount } = useMemo(() => {
    if (accountingReport) {
      const imp = Number(accountingReport.importTicketsCount ?? 0);
      const exp = Number(accountingReport.exportTicketsCount ?? 0);
      return {
        selectedMonthImportTicketsCount: imp,
        selectedMonthExportTicketsCount: exp,
        selectedMonthTicketsCount: Number(accountingReport.ticketsCount ?? imp + exp),
      };
    }

    const startOfSelectedMonth = new Date(selectedYear, selectedMonth - 1, 1, 0, 0, 0, 0);
    const endOfSelectedMonth = new Date(selectedYear, selectedMonth, 0, 23, 59, 59, 999);

    let importCount = 0;
    let exportCount = 0;

    approvals.forEach((ticket) => {
      const statusStr = String(ticket.status || '');
      const rawStatus = String(ticket.rawStatus || '');
      const isApproved =
        statusStr.includes('Đã duyệt') ||
        statusStr.includes('Đã nhập kho') ||
        statusStr.includes('Đã xuất kho') ||
        statusStr.includes('DA_DUYET') ||
        rawStatus === 'DA_DUYET';

      if (!isApproved) return;

      const ticketDate = getTicketDate(ticket);
      if (!ticketDate) return;

      const time = ticketDate.getTime();
      if (time >= startOfSelectedMonth.getTime() && time <= endOfSelectedMonth.getTime()) {
        const ticketCode = String(ticket.id || ticket.code || '');
        const isImport =
          ticket.type === 'Nhập kho' ||
          ticket.type === 'NHAP_KHO' ||
          ticket.receiptType === 'NHAP_KHO' ||
          ticketCode.startsWith('PN') ||
          ticketCode.startsWith('#PNK');
        const isExport =
          ticket.type === 'Xuất kho' ||
          ticket.type === 'XUAT_KHO' ||
          ticket.receiptType === 'XUAT_KHO' ||
          ticketCode.startsWith('PX') ||
          ticketCode.startsWith('#PXK');

        if (isImport) importCount++;
        else if (isExport) exportCount++;
      }
    });

    return {
      selectedMonthImportTicketsCount: importCount,
      selectedMonthExportTicketsCount: exportCount,
      selectedMonthTicketsCount: importCount + exportCount,
    };
  }, [approvals, selectedYear, selectedMonth]);

  // Tính toán số liệu báo cáo Nhập - Xuất - Tồn theo tháng và năm (ưu tiên dữ liệu WAC từ Backend)
  const allReportData = useMemo(() => {
    if (accountingReport && Array.isArray(accountingReport.rows)) {
      return accountingReport.rows.map((r) => ({
        sku: r.sku || '',
        name: r.name || 'Sản phẩm',
        category: r.categoryName || 'Khác',
        unitPrice: Number(r.closingUnitCost ?? r.issuedUnitCost ?? 0),
        beginningStock: Number(r.openingQuantity ?? 0),
        openingValue: Number(r.openingValue ?? 0),
        importedQty: Number(r.receivedQuantity ?? 0),
        receivedValue: Number(r.receivedValue ?? 0),
        exportedQty: Number(r.issuedQuantity ?? 0),
        issuedUnitCost: Number(r.issuedUnitCost ?? 0),
        issuedValue: Number(r.issuedValue ?? 0),
        endingStock: Number(r.closingQuantity ?? 0),
        totalValue: Number(r.closingValue ?? 0),
        isFrozen: Boolean(r.frozen),
      }));
    }

    // Dự phòng nếu kỳ đã chốt sổ và có snapshot từ monthLockApi
    if (lockedDetails && lockedDetails.length > 0) {
      return lockedDetails.map((detail: any) => {
        const prod = detail.product || {};
        const pSku = prod.productCode || prod.sku || '';
        const matchedProd = products.find(
          (p) =>
            (p.id != null && prod.id != null && String(p.id) === String(prod.id)) ||
            ((p.sku || p.productCode || '').trim().toLowerCase() === String(pSku).trim().toLowerCase())
        );
        const pName = prod.productName || prod.name || matchedProd?.name || matchedProd?.productName || 'Sản phẩm';
        const prodCat =
          typeof prod.category === 'object' ? prod.category?.categoryName : prod.category;
        const matchedCat =
          typeof matchedProd?.category === 'object'
            ? (matchedProd.category as any)?.categoryName
            : matchedProd?.category;
        const pCat =
          prodCat ||
          prod.categoryName ||
          matchedCat ||
          matchedProd?.categoryName ||
          'Khác';
        const unitPrice = Number(
          prod.unitPrice ||
          prod.price ||
          prod.importPrice ||
          (matchedProd as any)?.unitPrice ||
          matchedProd?.importPrice ||
          matchedProd?.price ||
          0
        );
        const openingQty = detail.openingQuantity ?? 0;
        const receivedQty = detail.totalReceived ?? 0;
        const issuedQty = detail.totalIssued ?? 0;
        const issuedUnitCost = Number(detail.issuedUnitCost ?? unitPrice);

        return {
          sku: pSku,
          name: pName,
          category: pCat,
          unitPrice,
          beginningStock: openingQty,
          openingValue: detail.openingValue != null ? Number(detail.openingValue) : openingQty * unitPrice,
          importedQty: receivedQty,
          receivedValue: detail.receivedValue != null ? Number(detail.receivedValue) : receivedQty * unitPrice,
          exportedQty: issuedQty,
          issuedUnitCost,
          issuedValue: detail.issuedValue != null ? Number(detail.issuedValue) : issuedQty * issuedUnitCost,
          endingStock: detail.closingQuantity ?? 0,
          totalValue: detail.closingValue ? Number(detail.closingValue) : (detail.closingQuantity ?? 0) * unitPrice,
          isFrozen: true,
        };
      });
    }

    // Nếu kỳ chưa chốt sổ (dự phòng tính ở client khi backend chưa phản hồi)
    const startOfSelectedMonth = new Date(selectedYear, selectedMonth - 1, 1, 0, 0, 0, 0);
    const endOfSelectedMonth = new Date(selectedYear, selectedMonth, 0, 23, 59, 59, 999);

    return products.map((prod) => {
      let importedQty = 0;
      let exportedQty = 0;
      let futureImports = 0;
      let futureExports = 0;

      const pSku = prod.sku || prod.productCode || '';
      const unitPrice = Number((prod as any).unitPrice || prod.importPrice || prod.price || 0);

      approvals.forEach((ticket) => {
        const statusStr = String(ticket.status || '');
        const rawStatus = String(ticket.rawStatus || '');
        const isApproved =
          statusStr.includes('Đã duyệt') ||
          statusStr.includes('Đã nhập kho') ||
          statusStr.includes('Đã xuất kho') ||
          statusStr.includes('DA_DUYET') ||
          rawStatus === 'DA_DUYET';

        const items = ticket.items || ticket.details || (ticket as any).receiptDetails || [];
        if (isApproved && items.length > 0) {
          const matchedItems = items.filter((it: any) => {
            const iSku = String(it.sku || it.productSku || it.productCode || '').trim().toLowerCase();
            const targetSku = String(pSku).trim().toLowerCase();
            return iSku && iSku === targetSku;
          });

          if (matchedItems.length > 0) {
            const count = matchedItems.reduce(
              (sum: number, it: any) =>
                sum +
                Number(
                  it.qty ||
                  it.quantity ||
                  (it.imeis || it.imeiSerials)?.length ||
                  1
                ),
              0
            );
            const ticketCode = String(ticket.id || ticket.code || '');
            const isImport =
              ticket.type === 'Nhập kho' ||
              ticket.type === 'NHAP_KHO' ||
              ticket.receiptType === 'NHAP_KHO' ||
              ticketCode.startsWith('PN') ||
              ticketCode.startsWith('#PNK');
            const isExport =
              ticket.type === 'Xuất kho' ||
              ticket.type === 'XUAT_KHO' ||
              ticket.receiptType === 'XUAT_KHO' ||
              ticketCode.startsWith('PX') ||
              ticketCode.startsWith('#PXK');

            const ticketDate = getTicketDate(ticket);
            if (ticketDate) {
              const ticketTime = ticketDate.getTime();

              if (ticketTime >= startOfSelectedMonth.getTime() && ticketTime <= endOfSelectedMonth.getTime()) {
                if (isImport) importedQty += count;
                else if (isExport) exportedQty += count;
              } else if (ticketTime > endOfSelectedMonth.getTime()) {
                if (isImport) futureImports += count;
                else if (isExport) futureExports += count;
              }
            }
          }
        }
      });

      const currentStock = Number(prod.stock || prod.currentStock || 0);
      const endingStock = Math.max(0, currentStock - futureImports + futureExports);
      const beginningStock = Math.max(0, endingStock - importedQty + exportedQty);

      return {
        sku: pSku,
        name: prod.name || prod.productName,
        category: prod.category || prod.categoryName || 'Chung',
        unitPrice,
        beginningStock,
        openingValue: beginningStock * unitPrice,
        importedQty,
        receivedValue: importedQty * unitPrice,
        exportedQty,
        issuedUnitCost: unitPrice,
        issuedValue: exportedQty * unitPrice,
        endingStock,
        totalValue: endingStock * unitPrice,
        isFrozen: false,
      };
    });
  }, [accountingReport, products, approvals, selectedYear, selectedMonth, lockedDetails]);

  // Danh sách danh mục để filter
  const categoryList = useMemo(() => {
    const set = new Set<string>();
    allReportData.forEach((r) => {
      if (r.category) set.add(r.category);
    });
    return Array.from(set);
  }, [allReportData]);

  // Dữ liệu hiển thị sau khi lọc tìm kiếm & danh mục
  const filteredData = useMemo(() => {
    return allReportData.filter((row) => {
      const matchSearch =
        !searchTerm ||
        row.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
        row.name.toLowerCase().includes(searchTerm.toLowerCase());
      const matchCat = selectedCategory === 'ALL' || row.category === selectedCategory;
      return matchSearch && matchCat;
    });
  }, [allReportData, searchTerm, selectedCategory]);

  // Tổng hợp chỉ số kỳ này
  const totalEndingStock = allReportData.reduce((sum, r) => sum + r.endingStock, 0);
  const totalImported = allReportData.reduce((sum, r) => sum + r.importedQty, 0);
  const totalExported = allReportData.reduce((sum, r) => sum + r.exportedQty, 0);
  const totalBeginningStock = allReportData.reduce((sum, r) => sum + r.beginningStock, 0);
  const totalOpeningValue = allReportData.reduce((sum, r) => sum + (r.openingValue || 0), 0);
  const totalReceivedValue = allReportData.reduce((sum, r) => sum + (r.receivedValue || 0), 0);
  const totalIssuedValue = allReportData.reduce((sum, r) => sum + (r.issuedValue || 0), 0);
  const totalValuation = allReportData.reduce((sum, r) => sum + r.totalValue, 0);
  const valuationMethodLabel =
    accountingReport?.valuationMethodLabel || 'Bình quân cuối kỳ';

  // Điều hướng chuyển tháng
  const handlePrevMonth = () => {
    if (selectedMonth === 1) {
      setSelectedMonth(12);
      setSelectedYear((prev) => prev - 1);
    } else {
      setSelectedMonth((prev) => prev - 1);
    }
  };

  const handleNextMonth = () => {
    if (selectedMonth === 12) {
      setSelectedMonth(1);
      setSelectedYear((prev) => prev + 1);
    } else {
      setSelectedMonth((prev) => prev + 1);
    }
  };

  const handleCurrentMonth = () => {
    setSelectedMonth(currentMonth);
    setSelectedYear(currentYear);
  };

  // Format tiền tệ
  const formatVND = (num: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(num || 0);
  };

  // Xuất file Excel / CSV có BOM UTF-8
  const handleExportCSV = () => {
    const headers = [
      'Mã SKU',
      'Tên sản phẩm',
      'Danh mục',
      'Tồn đầu kỳ (SL)',
      'Giá trị đầu kỳ (VNĐ)',
      'Nhập trong kỳ (SL)',
      'Giá trị nhập (VNĐ)',
      'Xuất trong kỳ (SL)',
      'Đơn giá xuất bình quân (VNĐ)',
      'Giá trị xuất kho (VNĐ)',
      'Tồn cuối kỳ (SL)',
      'Giá trị tồn kho (VNĐ)',
    ];

    const rows = filteredData.map((r) => [
      `"${r.sku}"`,
      `"${r.name.replace(/"/g, '""')}"`,
      `"${(r.category || '').replace(/"/g, '""')}"`,
      r.beginningStock,
      r.openingValue || 0,
      r.importedQty,
      r.receivedValue || 0,
      r.exportedQty,
      r.issuedUnitCost || 0,
      r.issuedValue || 0,
      r.endingStock,
      r.totalValue,
    ]);

    const titleRow = `"BÁO CÁO NHẬP - XUẤT - TỒN (NXT) - THÁNG ${selectedMonth}/${selectedYear}"`;
    const statusRow = `"Trạng thái: ${isPeriodLocked ? 'ĐÃ KHÓA SỔ KỲ KẾ TOÁN' : 'KỲ KHO ĐANG MỞ'} | Phương pháp giá xuất: ${valuationMethodLabel}"`;
    const summaryRow = `"Tổng tồn đầu: ${totalBeginningStock}","Tổng nhập: +${totalImported}","Tổng xuất: -${totalExported}","Tổng giá trị xuất: ${totalIssuedValue}","Tổng tồn cuối: ${totalEndingStock}","Tổng giá trị tồn: ${totalValuation}"`;

    const csvContent =
      '\uFEFF' +
      [titleRow, statusRow, summaryRow, '', headers.join(','), ...rows.map((r) => r.join(','))].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `Bao_Cao_NXT_Thang_${selectedMonth}_${selectedYear}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    showAlert?.(`Đã xuất báo cáo Nhập - Xuất - Tồn Tháng ${selectedMonth}/${selectedYear} ra file CSV/Excel thành công!`);
  };

  // Xuất file PDF trực tiếp (.pdf)
  const handleExportPDF = async () => {
    try {
      const { exportNxtReportPdf } = await import('../utils/exportPdfReport');
      const fileName = await exportNxtReportPdf({
        month: selectedMonth,
        year: selectedYear,
        isPeriodLocked,
        valuationMethodLabel,
        totalBeginningStock,
        totalOpeningValue,
        totalImported,
        totalReceivedValue,
        totalExported,
        totalIssuedValue,
        totalEndingStock,
        totalValuation,
        ticketsCount: selectedMonthTicketsCount,
        importTicketsCount: selectedMonthImportTicketsCount,
        exportTicketsCount: selectedMonthExportTicketsCount,
        rows: filteredData,
      });
      showAlert?.(`Đã xuất báo cáo Nhập - Xuất - Tồn Tháng ${selectedMonth}/${selectedYear} ra file ${fileName} thành công!`);
    } catch (err: any) {
      showAlert?.(err?.message || 'Có lỗi xảy ra khi tạo file PDF!');
    }
  };

  return (
    <div className="space-y-6 pb-12 print:space-y-4 print:pb-0">
      {/* Header chỉ hiển thị khi in / xuất PDF */}
      <div className="hidden print:flex items-start justify-between border-b-2 border-slate-800 pb-3 mb-2">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            TechWMS Pro • Hệ Thống Quản Lý Kho Hàng Thông Minh
          </p>
          <h1 className="text-xl font-black text-slate-900 mt-0.5">
            BÁO CÁO NHẬP - XUẤT - TỒN (NXT) THÁNG {selectedMonth}/{selectedYear}
          </h1>
        </div>
        <div className="text-right text-xs text-slate-600 space-y-0.5">
          <p>
            Trạng thái kỳ:{' '}
            <b className="text-slate-900">
              {isPeriodLocked ? 'ĐÃ KHÓA SỔ KẾ TOÁN' : 'KỲ ĐANG MỞ'}
            </b>
          </p>
          <p>Ngày xuất: {new Date().toLocaleString('vi-VN')}</p>
          <p>Tổng mặt hàng: {filteredData.length}</p>
        </div>
      </div>

      {/* Hero Banner Chuyên Nghiệp */}
      <div className="print:hidden">
        <PageBanner
          badge="KẾ TOÁN KHO • BÁO CÁO NHẬP - XUẤT - TỒN (NXT)"
          badgeDotColor="bg-purple-400"
          title={`Báo Cáo Nhập - Xuất - Tồn Tháng ${selectedMonth}/${selectedYear}`}
          icon={FileSpreadsheet}
          iconGradient="from-purple-600 via-indigo-600 to-blue-600"
          stats={[
            { label: `Tổng phiếu (T${selectedMonth})`, value: `${selectedMonthTicketsCount} phiếu`, icon: FileText, color: 'indigo' },
            { label: `Tổng nhập (T${selectedMonth})`, value: `+${totalImported} máy`, icon: ArrowDownRight, color: 'emerald' },
            { label: `Tổng xuất (T${selectedMonth})`, value: `-${totalExported} máy`, icon: ArrowUpRight, color: 'amber' },
            { label: `Tồn cuối (T${selectedMonth})`, value: `${totalEndingStock} máy`, icon: Boxes, color: 'blue' },
          ]}
          actions={
            <div className="flex items-center space-x-2">
              <button
                onClick={() => setExportConfirmModal({ isOpen: true, type: 'EXCEL' })}
                className="bg-emerald-600 hover:bg-emerald-500 text-white px-3.5 py-2 rounded-xl text-xs font-semibold shadow-md shadow-emerald-600/30 flex items-center space-x-1.5 transition cursor-pointer active:scale-95"
                title="Xuất file Excel CSV"
              >
                <Download className="w-4 h-4" />
                <span>Xuất Excel</span>
              </button>
              <button
                onClick={() => setExportConfirmModal({ isOpen: true, type: 'PDF' })}
                className="bg-rose-600 hover:bg-rose-500 text-white px-3.5 py-2 rounded-xl text-xs font-semibold shadow-md shadow-rose-600/30 flex items-center space-x-1.5 transition cursor-pointer active:scale-95"
                title="Xuất file PDF"
              >
                <FileText className="w-4 h-4" />
                <span>Xuất PDF</span>
              </button>
            </div>
          }
        />
      </div>

      {/* Card Chọn Kỳ Báo Cáo Tháng / Năm */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl shadow-sm border border-slate-200 print:border-0 print:shadow-none print:p-0">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-100 print:hidden">
          <div>
            <div className="flex items-center space-x-2.5">
              <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
                <Calendar className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-black text-blue-700">
                  Chọn Kỳ Báo Cáo Kế Toán
                </h3>
                <p className="text-xs text-slate-500">
                  Xem báo cáo biến động Nhập - Xuất - Tồn chính xác theo từng tháng kế toán
                </p>
              </div>
            </div>
          </div>

          {/* Bộ điều khiển chọn Tháng & Năm */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Nút Tháng Trước */}
            <button
              onClick={handlePrevMonth}
              className="p-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-white text-slate-700 hover:text-blue-600 transition cursor-pointer"
              title="Tháng trước"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            {/* Selection Tháng */}
            <div className="relative">
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(Number(e.target.value))}
                className="text-xs font-black px-3.5 py-2.5 border border-slate-200 rounded-xl bg-slate-50 hover:bg-white focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition cursor-pointer appearance-none pr-8 text-slate-800 min-w-[130px]"
              >
                {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => {
                  const locked = monthLocks.some((l: any) => {
                    const y = l.year ?? l.closingYear;
                    const lm = l.month ?? l.closingMonth;
                    return y === selectedYear && lm === m && Boolean(l.locked ?? l.isLocked ?? (l.status === 'CLOSED'));
                  });
                  return (
                    <option key={m} value={m}>
                      Tháng {m} {m === currentMonth && selectedYear === currentYear ? '★ Hiện tại' : ''} {locked ? '🔒 Đã chốt' : ''}
                    </option>
                  );
                })}
              </select>
              <Calendar className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-3 pointer-events-none" />
            </div>

            {/* Selection Năm */}
            <div className="relative">
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(Number(e.target.value))}
                className="text-xs font-black px-3.5 py-2.5 border border-slate-200 rounded-xl bg-slate-50 hover:bg-white focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition cursor-pointer appearance-none pr-8 text-slate-800 min-w-[100px]"
              >
                {[currentYear - 2, currentYear - 1, currentYear, currentYear + 1].map((y) => (
                  <option key={y} value={y}>
                    Năm {y}
                  </option>
                ))}
              </select>
              <Clock className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-3 pointer-events-none" />
            </div>

            {/* Nút Tháng Sau */}
            <button
              onClick={handleNextMonth}
              className="p-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-white text-slate-700 hover:text-blue-600 transition cursor-pointer"
              title="Tháng sau"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            {/* Nút Trở về Tháng Hiện Tại */}
            {!isCurrentPeriod && (
              <button
                onClick={handleCurrentMonth}
                className="text-xs font-bold px-3 py-2.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 transition cursor-pointer flex items-center space-x-1"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Tháng này</span>
              </button>
            )}

            {/* Badge Trạng Thái Khóa/Mở */}
            <div
              className={`flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-black border ${isPeriodLocked
                ? 'bg-amber-50 border-amber-300 text-amber-800'
                : 'bg-emerald-50 border-emerald-300 text-emerald-800'
                }`}
            >
              {isPeriodLocked ? (
                <>
                  <Lock className="w-3.5 h-3.5 text-amber-600" />
                  <span>ĐÃ KHÓA SỔ</span>
                </>
              ) : (
                <>
                  <Unlock className="w-3.5 h-3.5 text-emerald-600" />
                  <span>KỲ ĐANG MỞ</span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Thông báo trạng thái kỳ & phương pháp tính giá */}
        <div className="mt-4 space-y-2">
          {isPeriodLocked ? (
            <div className="bg-amber-50/60 border border-amber-200 rounded-xl p-3 text-xs text-amber-900 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Lock className="w-4 h-4 text-amber-600 shrink-0" />
                <span>
                  <b>Kỳ Tháng {selectedMonth}/{selectedYear} đã được chốt sổ:</b> Toàn bộ số liệu tồn đầu, nhập, xuất, đơn giá xuất bình quân và tồn cuối đã được đóng băng cố định để phục vụ báo cáo kế toán & kiểm toán.
                </span>
              </div>
              {(isLoadingLockedDetails || isLoadingReport) && (
                <span className="text-[11px] text-amber-600 font-semibold animate-pulse">Đang tải snapshot...</span>
              )}
            </div>
          ) : (
            <div className="bg-emerald-50/60 border border-emerald-200 rounded-xl p-3 text-xs text-emerald-900 flex items-center justify-between gap-2">
              <div className="flex items-center space-x-2">
                <Unlock className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>
                  <b>Kỳ Tháng {selectedMonth}/{selectedYear} đang mở sổ:</b> Ghi nhận <b>{selectedMonthTicketsCount} phiếu đã duyệt</b> ({selectedMonthImportTicketsCount} phiếu nhập • {selectedMonthExportTicketsCount} phiếu xuất). Số liệu biến động NXT & đơn giá xuất bình quân được tính toán tự động từ chứng từ đã duyệt.
                </span>
              </div>
              {isLoadingReport && (
                <span className="text-[11px] text-emerald-700 font-semibold animate-pulse shrink-0">Đang cập nhật...</span>
              )}
            </div>
          )}

          <div className="bg-indigo-50/60 border border-indigo-200 rounded-xl px-3 py-2 text-xs text-indigo-900 flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center space-x-2">
              <DollarSign className="w-4 h-4 text-indigo-600 shrink-0" />
              <span>
                Phương pháp tính giá xuất kho: <b>{valuationMethodLabel}</b>
              </span>
            </div>
            <span className="text-[11px] text-indigo-700 font-mono">
              ĐG xuất BQ = (GT tồn đầu + GT nhập) / (SL đầu + SL nhập)
            </span>
          </div>
        </div>

        {/* 4 Thẻ Tổng Quan Chỉ Số Tháng Này */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 mt-5 print:grid-cols-4 print:gap-2.5 print:mt-3">
          <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Tồn đầu kỳ (01/{selectedMonth < 10 ? `0${selectedMonth}` : selectedMonth})
            </span>
            <p className="text-xl font-black text-slate-800 mt-1">{totalBeginningStock} máy</p>
            <span className="text-[11px] text-slate-600 font-semibold">
              Giá trị: {formatVND(totalOpeningValue)}
            </span>
          </div>

          <div className="bg-emerald-50/70 border border-emerald-200 p-4 rounded-xl">
            <span className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider">
              Tổng nhập duyệt (Tháng {selectedMonth})
            </span>
            <p className="text-xl font-black text-emerald-800 mt-1">+{totalImported} máy</p>
            <span className="text-[11px] text-emerald-700 font-semibold">
              {selectedMonthImportTicketsCount > 0
                ? `${selectedMonthImportTicketsCount} phiếu • ${formatVND(totalReceivedValue)}`
                : `Giá trị: ${formatVND(totalReceivedValue)}`}
            </span>
          </div>

          <div className="bg-amber-50/70 border border-amber-200 p-4 rounded-xl">
            <span className="text-[11px] font-bold text-amber-700 uppercase tracking-wider">
              Tổng xuất & Giá vốn (Tháng {selectedMonth})
            </span>
            <p className="text-xl font-black text-amber-800 mt-1">-{totalExported} máy</p>
            <span className="text-[11px] text-amber-700 font-semibold">
              {selectedMonthExportTicketsCount > 0
                ? `${selectedMonthExportTicketsCount} phiếu • ${formatVND(totalIssuedValue)}`
                : `Giá vốn xuất: ${formatVND(totalIssuedValue)}`}
            </span>
          </div>

          <div className="bg-blue-50/70 border border-blue-200 p-4 rounded-xl">
            <span className="text-[11px] font-bold text-blue-700 uppercase tracking-wider">
              Tồn cuối kỳ (Cuối T{selectedMonth})
            </span>
            <p className="text-xl font-black text-blue-800 mt-1">{totalEndingStock} máy</p>
            <span className="text-[11px] text-blue-700 font-semibold">
              ≈ {formatVND(totalValuation)}
            </span>
          </div>
        </div>

        {/* Thanh tìm kiếm & lọc danh mục */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mt-6 pt-5 border-t border-slate-100 print:hidden">
          <div className="flex flex-1 w-full sm:w-auto items-center gap-2">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                placeholder="Tìm kiếm mã SKU, tên sản phẩm..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full text-xs pl-9 pr-3 py-2.5 border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800"
              />
            </div>

            {categoryList.length > 0 && (
              <div className="relative">
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="text-xs font-semibold px-3 py-2.5 border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer text-slate-700"
                >
                  <option value="ALL">Tất cả danh mục</option>
                  {categoryList.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="text-xs text-slate-500 self-end sm:self-center">
            Hiển thị <b>{filteredData.length}</b> / {allReportData.length} sản phẩm
          </div>
        </div>

        {/* Bảng Dữ Liệu Báo Cáo NXT Tháng */}
        <div className="overflow-x-auto mt-4 rounded-xl border border-slate-300 print:overflow-visible print:mt-3">
          <table className="w-full text-left text-sm border-collapse">
            <thead className="bg-slate-100/80 text-blue-700 uppercase text-xs font-bold tracking-wider">
              <tr>
                <th className="px-3.5 py-3.5 w-12 text-center border-b border-r border-slate-300">STT</th>
                <th className="px-3.5 py-3.5 border-b border-r border-slate-300">Mã SKU</th>
                <th className="px-3.5 py-3.5 border-b border-r border-slate-300">Tên sản phẩm</th>
                <th className="px-3.5 py-3.5 border-b border-r border-slate-300">Danh mục</th>
                <th className="px-3.5 py-3.5 border-b border-r border-slate-300 text-center bg-slate-100/60">
                  Tồn đầu (T{selectedMonth})
                </th>
                <th className="px-3.5 py-3.5 border-b border-r border-slate-300 text-center text-emerald-700 bg-emerald-50/40">
                  Nhập kỳ
                </th>
                <th className="px-3.5 py-3.5 border-b border-r border-slate-300 text-center text-amber-700 bg-amber-50/40">
                  Xuất kỳ
                </th>
                <th className="px-3.5 py-3.5 border-b border-r border-slate-300 text-right text-amber-800 bg-amber-50/60 whitespace-nowrap">
                  Giá trị xuất Bình quân
                </th>
                <th className="px-3.5 py-3.5 border-b border-r border-slate-300 text-center text-blue-700 bg-blue-50/60">
                  Tồn cuối (T{selectedMonth})
                </th>
                <th className="px-3.5 py-3.5 border-b border-slate-300 text-right whitespace-nowrap">Giá trị tồn (VNĐ)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-300 text-xs">
              {filteredData.length === 0 ? (
                <tr>
                  <td colSpan={10} className="p-8 text-center text-slate-400">
                    Không tìm thấy sản phẩm nào phù hợp với bộ lọc trong Tháng {selectedMonth}/{selectedYear}.
                  </td>
                </tr>
              ) : (
                filteredData.map((row, idx) => (
                  <tr
                    key={row.sku}
                    className={`${idx % 2 === 1 ? 'bg-blue-100/70' : 'bg-white'} hover:bg-blue-200/50 transition`}
                  >
                    <td className="px-3.5 py-3 border-r border-slate-300 text-center text-slate-400 font-mono font-medium">
                      {idx + 1}
                    </td>
                    <td className="px-3.5 py-3 border-r border-slate-300 font-mono font-bold text-sm text-blue-600 whitespace-nowrap">
                      {row.sku}
                    </td>
                    <td className="px-3.5 py-3 border-r border-slate-300 font-semibold text-slate-800">
                      {row.name}
                    </td>
                    <td className="px-3.5 py-3 border-r border-slate-300 text-slate-500 font-medium whitespace-nowrap">
                      <span className="bg-slate-100 text-slate-700 px-2.5 py-1 rounded-md text-xs">
                        {row.category || 'Mặc định'}
                      </span>
                    </td>
                    <td className="px-3.5 py-3 border-r border-slate-300 text-center font-mono bg-slate-50/30">
                      <div className="font-semibold text-slate-700">{row.beginningStock}</div>
                      <div className="text-[10px] text-slate-400 whitespace-nowrap">
                        {formatVND(row.openingValue || 0)}
                      </div>
                    </td>
                    <td className="px-3.5 py-3 border-r border-slate-300 text-center font-mono bg-emerald-50/20">
                      <div className="font-black text-emerald-600">
                        {row.importedQty > 0 ? `+${row.importedQty}` : '0'}
                      </div>
                      {row.importedQty > 0 && (
                        <div className="text-[10px] text-emerald-600/80 whitespace-nowrap">
                          {formatVND(row.receivedValue || 0)}
                        </div>
                      )}
                    </td>
                    <td className="px-3.5 py-3 border-r border-slate-300 text-center font-mono font-black text-amber-600 bg-amber-50/20">
                      {row.exportedQty > 0 ? `-${row.exportedQty}` : '0'}
                    </td>
                    <td className="px-3.5 py-3 border-r border-slate-300 text-right font-mono bg-amber-50/30 whitespace-nowrap">
                      <div className="font-bold text-amber-800">
                        {formatVND(row.issuedUnitCost || 0)}
                      </div>
                      <div className="text-[10px] text-amber-600/90">
                        Tổng: {formatVND(row.issuedValue || 0)}
                      </div>
                    </td>
                    <td className="px-3.5 py-3 border-r border-slate-300 text-center font-mono font-black text-blue-700 bg-blue-50/40 text-sm">
                      {row.endingStock}
                    </td>
                    <td className="px-3.5 py-3 text-right font-mono font-semibold text-slate-700 whitespace-nowrap">
                      {formatVND(row.totalValue)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            {filteredData.length > 0 && (
              <tfoot className="bg-slate-100/80 text-xs font-black text-slate-800">
                <tr>
                  <td colSpan={4} className="p-3.5 border-t border-r border-slate-200 text-right uppercase">
                    Tổng cộng toàn kho (Tháng {selectedMonth}/{selectedYear}):
                  </td>
                  <td className="p-3.5 border-t border-r border-slate-200 text-center font-mono">
                    <div>{totalBeginningStock}</div>
                    <div className="text-[10px] font-semibold text-slate-500 whitespace-nowrap">
                      {formatVND(totalOpeningValue)}
                    </div>
                  </td>
                  <td className="p-3.5 border-t border-r border-slate-200 text-center font-mono text-emerald-700">
                    <div>+{totalImported}</div>
                    <div className="text-[10px] font-semibold text-emerald-600 whitespace-nowrap">
                      {formatVND(totalReceivedValue)}
                    </div>
                  </td>
                  <td className="p-3.5 border-t border-r border-slate-200 text-center font-mono text-amber-700">
                    -{totalExported}
                  </td>
                  <td className="p-3.5 border-t border-r border-slate-200 text-right font-mono text-amber-800 whitespace-nowrap">
                    <div>{formatVND(totalIssuedValue)}</div>
                    <div className="text-[10px] font-semibold text-amber-600">Tổng thành tiền xuất</div>
                  </td>
                  <td className="p-3.5 border-t border-r border-slate-200 text-center font-mono text-blue-800 text-sm">
                    {totalEndingStock}
                  </td>
                  <td className="p-3.5 border-t border-slate-200 text-right font-mono text-blue-800 whitespace-nowrap">
                    {formatVND(totalValuation)}
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>

        {/* Footer ghi chú công thức kế toán */}
        <div className="mt-4 text-xs text-slate-500 space-y-1">
          <p>
            * Số lượng: <b>Tồn cuối kỳ = Tồn đầu kỳ + Nhập trong kỳ - Xuất trong kỳ</b> (Kỳ Tháng {selectedMonth}/{selectedYear}).
          </p>
          <p>
            * Giá xuất bình quân cuối kỳ: <b>ĐG xuất BQ = (Giá trị tồn đầu + Giá trị nhập trong kỳ) / (SL tồn đầu + SL nhập trong kỳ)</b>; <b>Giá trị xuất = SL xuất × ĐG xuất BQ</b>; <b>Giá trị tồn cuối = Giá trị tồn đầu + Giá trị nhập - Giá trị xuất</b>.
          </p>
        </div>

        {/* Khu vực ký xác nhận chỉ hiển thị khi in / xuất PDF */}
        <div className="hidden print:grid grid-cols-3 gap-8 mt-8 pt-4 text-center text-xs text-slate-700">
          <div>
            <p className="font-bold uppercase">Người lập biểu</p>
            <p className="text-[11px] text-slate-500 italic mt-0.5">(Ký, họ tên)</p>
          </div>
          <div>
            <p className="font-bold uppercase">Thủ kho</p>
            <p className="text-[11px] text-slate-500 italic mt-0.5">(Ký, họ tên)</p>
          </div>
          <div>
            <p className="font-bold uppercase">Quản lý kho</p>
            <p className="text-[11px] text-slate-500 italic mt-0.5">(Ký, họ tên)</p>
          </div>
        </div>
      </div>

      {/* Modal xác nhận trước khi xuất file Excel hoặc PDF */}
      <ExportConfirmModal
        isOpen={exportConfirmModal.isOpen}
        onClose={() => setExportConfirmModal((prev) => ({ ...prev, isOpen: false }))}
        onConfirm={() => {
          if (exportConfirmModal.type === 'EXCEL') {
            handleExportCSV();
          } else {
            handleExportPDF();
          }
        }}
        exportType={exportConfirmModal.type}
        title={
          exportConfirmModal.type === 'EXCEL'
            ? 'Xác nhận tải báo cáo Excel / CSV'
            : 'Xác nhận tải báo cáo PDF'
        }
        fileName={
          exportConfirmModal.type === 'EXCEL'
            ? `Bao_Cao_NXT_Thang_${selectedMonth}_${selectedYear}.csv`
            : `Bao_Cao_NXT_Thang_${selectedMonth}_${selectedYear}.pdf`
        }
        recordCount={filteredData.length}
        period={`Tháng ${selectedMonth}/${selectedYear}`}
        description={
          exportConfirmModal.type === 'EXCEL'
            ? `Hệ thống sẽ tổng hợp và kết xuất báo cáo Nhập - Xuất - Tồn của ${filteredData.length} mặt hàng trong kỳ Tháng ${selectedMonth}/${selectedYear} ra định dạng bảng tính CSV/Excel (UTF-8 BOM).`
            : `Hệ thống sẽ tạo và tải xuống trực tiếp tệp báo cáo Nhập - Xuất - Tồn (.pdf) khổ A4 ngang cho ${filteredData.length} mặt hàng trong kỳ Tháng ${selectedMonth}/${selectedYear}.`
        }
      />
    </div>
  );
}
