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
  Printer,
  RefreshCw,
} from 'lucide-react';
import { Product, Receipt } from '../types';
import PageBanner from '../components/PageBanner';
import { useApp } from '../context/AppContext';
import { monthLockApi } from '../api/monthLockApi';

interface ReportsPageProps {
  showAlert?: (msg: string) => void;
  products?: Product[];
  approvals?: Receipt[];
}

export default function ReportsPage({ showAlert, products = [], approvals = [] }: ReportsPageProps) {
  const { monthLocks = [] } = useApp();

  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();

  // State chọn Tháng và Năm
  const [selectedMonth, setSelectedMonth] = useState<number>(currentMonth);
  const [selectedYear, setSelectedYear] = useState<number>(currentYear);

  // Bộ lọc tìm kiếm SKU/tên sản phẩm và danh mục
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');

  // Số liệu đóng băng từ kỳ đã chốt sổ (nếu có)
  const [lockedDetails, setLockedDetails] = useState<any[] | null>(null);
  const [isLoadingLockedDetails, setIsLoadingLockedDetails] = useState<boolean>(false);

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

  // Lấy chi tiết snapshot nếu kỳ đã chốt sổ
  useEffect(() => {
    let isMounted = true;
    if (isPeriodLocked) {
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
  }, [selectedYear, selectedMonth, isPeriodLocked]);

  // Hàm trích xuất Date từ phiếu kho
  const getTicketDate = (ticket: any): Date | null => {
    const dStr = ticket.receiptDate || ticket.createdAt || ticket.issueDate || ticket.approvedAt || ticket.date;
    if (!dStr) return null;
    if (typeof dStr === 'string' && dStr.includes('/')) {
      const parts = dStr.split(/[\/\s:]+/);
      if (parts.length >= 3) {
        const day = parseInt(parts[0], 10);
        const month = parseInt(parts[1], 10) - 1;
        const year = parseInt(parts[2], 10);
        return new Date(year, month, day);
      }
    }
    const d = new Date(dStr);
    return isNaN(d.getTime()) ? null : d;
  };

  // Tính toán số liệu báo cáo Nhập - Xuất - Tồn theo tháng và năm
  const allReportData = useMemo(() => {
    // Nếu kỳ này đã chốt sổ và có snapshot trong DB, dùng snapshot chính thức
    if (lockedDetails && lockedDetails.length > 0) {
      return lockedDetails.map((detail: any) => {
        const prod = detail.product || {};
        const pSku = prod.productCode || prod.sku || '';
        const pName = prod.productName || prod.name || 'Sản phẩm';
        const pCat = prod.category?.categoryName || prod.categoryName || prod.category || 'Mặc định';
        const unitPrice = Number(prod.unitPrice || prod.price || prod.importPrice || 0);

        return {
          sku: pSku,
          name: pName,
          category: pCat,
          unitPrice,
          beginningStock: detail.openingQuantity ?? 0,
          importedQty: detail.totalReceived ?? 0,
          exportedQty: detail.totalIssued ?? 0,
          endingStock: detail.closingQuantity ?? 0,
          totalValue: detail.closingValue ? Number(detail.closingValue) : (detail.closingQuantity ?? 0) * unitPrice,
          isFrozen: true,
        };
      });
    }

    // Nếu kỳ chưa chốt sổ (hoặc đang mở), tính toán động theo chứng từ trong tháng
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
        const isApproved =
          ticket.status === 'Đã duyệt' ||
          ticket.status === 'Đã nhập kho' ||
          ticket.status === 'Đã xuất kho' ||
          ticket.status === 'DA_DUYET' ||
          ticket.rawStatus === 'DA_DUYET';

        const items = ticket.items || ticket.details || (ticket as any).receiptDetails || [];
        if (isApproved && items.length > 0) {
          const itemInTicket = items.find((it: any) => (it.sku || it.productCode) === pSku);
          if (itemInTicket) {
            const count = Number(
              (itemInTicket as any).qty ||
              itemInTicket.quantity ||
              (itemInTicket.imeis || (itemInTicket as any).imeiSerials)?.length ||
              1
            );
            const isImport = ticket.type === 'Nhập kho' || ticket.type === 'NHAP_KHO' || ticket.receiptType === 'NHAP_KHO';
            const isExport = ticket.type === 'Xuất kho' || ticket.type === 'XUAT_KHO' || ticket.receiptType === 'XUAT_KHO';

            const ticketDate = getTicketDate(ticket);
            const ticketTime = ticketDate ? ticketDate.getTime() : now.getTime();

            // Phát sinh trong tháng được chọn
            if (ticketTime >= startOfSelectedMonth.getTime() && ticketTime <= endOfSelectedMonth.getTime()) {
              if (isImport) importedQty += count;
              else if (isExport) exportedQty += count;
            }
            // Phát sinh sau tháng được chọn (trong các tháng tương lai so với tháng được chọn)
            else if (ticketTime > endOfSelectedMonth.getTime()) {
              if (isImport) futureImports += count;
              else if (isExport) futureExports += count;
            }
          }
        }
      });

      const currentStock = Number(prod.stock || prod.currentStock || 0);
      // Tồn cuối của tháng được chọn = tồn hiện tại - nhập tương lai + xuất tương lai
      const endingStock = Math.max(0, currentStock - futureImports + futureExports);
      // Tồn đầu của tháng được chọn = tồn cuối - nhập trong tháng + xuất trong tháng
      const beginningStock = Math.max(0, endingStock - importedQty + exportedQty);

      return {
        sku: pSku,
        name: prod.name || prod.productName,
        category: prod.category || prod.categoryName || 'Chung',
        unitPrice,
        beginningStock,
        importedQty,
        exportedQty,
        endingStock,
        totalValue: endingStock * unitPrice,
        isFrozen: false,
      };
    });
  }, [products, approvals, selectedYear, selectedMonth, lockedDetails, now]);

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
  const totalValuation = allReportData.reduce((sum, r) => sum + r.totalValue, 0);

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
      'Tồn đầu kỳ (Đầu tháng)',
      'Nhập trong kỳ (Tháng)',
      'Xuất trong kỳ (Tháng)',
      'Tồn cuối kỳ (Cuối tháng)',
      'Đơn giá (VNĐ)',
      'Giá trị tồn kho (VNĐ)',
    ];

    const rows = filteredData.map((r) => [
      `"${r.sku}"`,
      `"${r.name.replace(/"/g, '""')}"`,
      `"${(r.category || '').replace(/"/g, '""')}"`,
      r.beginningStock,
      r.importedQty,
      r.exportedQty,
      r.endingStock,
      r.unitPrice,
      r.totalValue,
    ]);

    const titleRow = `"BÁO CÁO NHẬP - XUẤT - TỒN (NXT) - THÁNG ${selectedMonth}/${selectedYear}"`;
    const statusRow = `"Trạng thái: ${isPeriodLocked ? 'ĐÃ KHÓA SỔ KỲ KẾ TOÁN' : 'KỲ KHO ĐANG MỞ'}"`;
    const summaryRow = `"Tổng tồn đầu: ${totalBeginningStock}","Tổng nhập: +${totalImported}","Tổng xuất: -${totalExported}","Tổng tồn cuối: ${totalEndingStock}"`;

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

    showAlert?.(`Đã xuất báo cáo Nhập - Xuất - Tồn Tháng ${selectedMonth}/${selectedYear} ra file CSV/Excel thành công!`);
  };

  // Xuất file PDF / Print
  const handleExportPDF = () => {
    showAlert?.(`Đang mở giao diện in / lưu PDF Báo cáo Tháng ${selectedMonth}/${selectedYear}`);
    setTimeout(() => {
      window.print();
    }, 300);
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Hero Banner Chuyên Nghiệp */}
      <PageBanner
        badge="KẾ TOÁN KHO • BÁO CÁO NHẬP - XUẤT - TỒN (NXT)"
        badgeDotColor="bg-purple-400"
        title={`Báo Cáo Nhập - Xuất - Tồn Tháng ${selectedMonth}/${selectedYear}`}
        icon={FileSpreadsheet}
        iconGradient="from-purple-600 via-indigo-600 to-blue-600"
        stats={[
          { label: `Tổng nhập (T${selectedMonth})`, value: `+${totalImported} máy`, icon: ArrowDownRight, color: 'emerald' },
          { label: `Tổng xuất (T${selectedMonth})`, value: `-${totalExported} máy`, icon: ArrowUpRight, color: 'amber' },
          { label: `Tồn cuối (T${selectedMonth})`, value: `${totalEndingStock} máy`, icon: Boxes, color: 'blue' },
        ]}
        actions={
          <div className="flex items-center space-x-2">
            <button
              onClick={handleExportCSV}
              className="bg-emerald-600 hover:bg-emerald-500 text-white px-3.5 py-2 rounded-xl text-xs font-semibold shadow-md shadow-emerald-600/30 flex items-center space-x-1.5 transition cursor-pointer active:scale-95"
              title="Xuất file Excel CSV"
            >
              <Download className="w-4 h-4" />
              <span>Xuất Excel</span>
            </button>
            <button
              onClick={handleExportPDF}
              className="bg-rose-600 hover:bg-rose-500 text-white px-3.5 py-2 rounded-xl text-xs font-semibold shadow-md shadow-rose-600/30 flex items-center space-x-1.5 transition cursor-pointer active:scale-95"
              title="Xuất file PDF"
            >
              <FileText className="w-4 h-4" />
              <span>Xuất PDF</span>
            </button>
          </div>
        }
      />

      {/* Card Chọn Kỳ Báo Cáo Tháng / Năm */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl shadow-sm border border-slate-200">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-100">
          <div>
            <div className="flex items-center space-x-2.5">
              <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
                <Calendar className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-black text-slate-800">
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
              className={`flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-black border ${
                isPeriodLocked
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

        {/* Thông báo trạng thái kỳ */}
        <div className="mt-4">
          {isPeriodLocked ? (
            <div className="bg-amber-50/60 border border-amber-200 rounded-xl p-3 text-xs text-amber-900 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Lock className="w-4 h-4 text-amber-600 shrink-0" />
                <span>
                  <b>Kỳ Tháng {selectedMonth}/{selectedYear} đã được chốt sổ:</b> Toàn bộ số liệu tồn đầu, nhập, xuất và tồn cuối đã được đóng băng cố định để phục vụ báo cáo kế toán & kiểm toán.
                </span>
              </div>
              {isLoadingLockedDetails && (
                <span className="text-[11px] text-amber-600 font-semibold animate-pulse">Đang tải snapshot...</span>
              )}
            </div>
          ) : (
            <div className="bg-emerald-50/60 border border-emerald-200 rounded-xl p-3 text-xs text-emerald-900 flex items-center space-x-2">
              <Unlock className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                <b>Kỳ Tháng {selectedMonth}/{selectedYear} đang mở sổ:</b> Số liệu biến động NXT được tính toán tự động theo thời gian thực từ tất cả phiếu nhập/xuất kho đã được Quản lý duyệt trong tháng này.
              </span>
            </div>
          )}
        </div>

        {/* 4 Thẻ Tổng Quan Chỉ Số Tháng Này */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 mt-5">
          <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Tồn đầu kỳ (01/{selectedMonth < 10 ? `0${selectedMonth}` : selectedMonth})
            </span>
            <p className="text-xl font-black text-slate-800 mt-1">{totalBeginningStock} máy</p>
            <span className="text-[10px] text-slate-400">Số lượng lũy kế từ tháng trước</span>
          </div>

          <div className="bg-emerald-50/70 border border-emerald-200 p-4 rounded-xl">
            <span className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider">
              Tổng nhập duyệt (Tháng {selectedMonth})
            </span>
            <p className="text-xl font-black text-emerald-800 mt-1">+{totalImported} máy</p>
            <span className="text-[10px] text-emerald-600 font-medium">Phiếu nhập kho đã duyệt</span>
          </div>

          <div className="bg-amber-50/70 border border-amber-200 p-4 rounded-xl">
            <span className="text-[11px] font-bold text-amber-700 uppercase tracking-wider">
              Tổng xuất duyệt (Tháng {selectedMonth})
            </span>
            <p className="text-xl font-black text-amber-800 mt-1">-{totalExported} máy</p>
            <span className="text-[10px] text-amber-600 font-medium">Phiếu xuất kho đã duyệt</span>
          </div>

          <div className="bg-blue-50/70 border border-blue-200 p-4 rounded-xl">
            <span className="text-[11px] font-bold text-blue-700 uppercase tracking-wider">
              Tồn cuối kỳ (Cuối T{selectedMonth})
            </span>
            <p className="text-xl font-black text-blue-800 mt-1">{totalEndingStock} máy</p>
            <span className="text-[10px] text-blue-600 font-medium">
              ≈ {formatVND(totalValuation)}
            </span>
          </div>
        </div>

        {/* Thanh tìm kiếm & lọc danh mục */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mt-6 pt-5 border-t border-slate-100">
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
        <div className="overflow-x-auto mt-4 rounded-xl border border-slate-200">
          <table className="w-full text-left text-sm border-collapse">
            <thead className="bg-slate-50 text-slate-700 uppercase text-[11px] font-black tracking-wider">
              <tr>
                <th className="p-3.5 border-b border-r border-slate-200">Mã SKU</th>
                <th className="p-3.5 border-b border-r border-slate-200">Tên sản phẩm</th>
                <th className="p-3.5 border-b border-r border-slate-200">Danh mục</th>
                <th className="p-3.5 border-b border-r border-slate-200 text-center bg-slate-100/60">
                  Tồn đầu kỳ (T{selectedMonth})
                </th>
                <th className="p-3.5 border-b border-r border-slate-200 text-center text-emerald-700 bg-emerald-50/40">
                  Nhập trong kỳ
                </th>
                <th className="p-3.5 border-b border-r border-slate-200 text-center text-amber-700 bg-amber-50/40">
                  Xuất trong kỳ
                </th>
                <th className="p-3.5 border-b border-r border-slate-200 text-center text-blue-700 bg-blue-50/60">
                  Tồn cuối kỳ (T{selectedMonth})
                </th>
                <th className="p-3.5 border-b border-slate-200 text-right">Giá trị tồn (VNĐ)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs">
              {filteredData.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-slate-400">
                    Không tìm thấy sản phẩm nào phù hợp với bộ lọc trong Tháng {selectedMonth}/{selectedYear}.
                  </td>
                </tr>
              ) : (
                filteredData.map((row) => (
                  <tr key={row.sku} className="hover:bg-slate-50/80 transition">
                    <td className="p-3 border-r border-slate-200 font-mono font-bold text-blue-600">
                      {row.sku}
                    </td>
                    <td className="p-3 border-r border-slate-200 font-semibold text-slate-800">
                      {row.name}
                    </td>
                    <td className="p-3 border-r border-slate-200 text-slate-500 font-medium">
                      <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md text-[11px]">
                        {row.category || 'Mặc định'}
                      </span>
                    </td>
                    <td className="p-3 border-r border-slate-200 text-center font-mono font-semibold text-slate-600 bg-slate-50/30">
                      {row.beginningStock}
                    </td>
                    <td className="p-3 border-r border-slate-200 text-center font-mono font-black text-emerald-600 bg-emerald-50/20">
                      {row.importedQty > 0 ? `+${row.importedQty}` : '0'}
                    </td>
                    <td className="p-3 border-r border-slate-200 text-center font-mono font-black text-amber-600 bg-amber-50/20">
                      {row.exportedQty > 0 ? `-${row.exportedQty}` : '0'}
                    </td>
                    <td className="p-3 border-r border-slate-200 text-center font-mono font-black text-blue-700 bg-blue-50/40 text-sm">
                      {row.endingStock}
                    </td>
                    <td className="p-3 text-right font-mono font-semibold text-slate-700">
                      {formatVND(row.totalValue)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            {filteredData.length > 0 && (
              <tfoot className="bg-slate-100/80 text-xs font-black text-slate-800">
                <tr>
                  <td colSpan={3} className="p-3.5 border-t border-r border-slate-200 text-right uppercase">
                    Tổng cộng toàn kho (Tháng {selectedMonth}/{selectedYear}):
                  </td>
                  <td className="p-3.5 border-t border-r border-slate-200 text-center font-mono">
                    {totalBeginningStock}
                  </td>
                  <td className="p-3.5 border-t border-r border-slate-200 text-center font-mono text-emerald-700">
                    +{totalImported}
                  </td>
                  <td className="p-3.5 border-t border-r border-slate-200 text-center font-mono text-amber-700">
                    -{totalExported}
                  </td>
                  <td className="p-3.5 border-t border-r border-slate-200 text-center font-mono text-blue-800 text-sm">
                    {totalEndingStock}
                  </td>
                  <td className="p-3.5 border-t border-slate-200 text-right font-mono text-blue-800">
                    {formatVND(totalValuation)}
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>

        {/* Footer ghi chú công thức kế toán */}
        <div className="mt-4 flex flex-col sm:flex-row items-start sm:items-center justify-between text-xs text-slate-500 gap-2">
          <div>
            * Công thức: <b>Tồn cuối kỳ = Tồn đầu kỳ + Nhập trong kỳ - Xuất trong kỳ</b> (Áp dụng cho kỳ báo cáo Tháng {selectedMonth}/{selectedYear}).
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={handleExportPDF}
              className="text-rose-600 hover:text-rose-700 font-bold flex items-center space-x-1 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>In trang báo cáo</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
