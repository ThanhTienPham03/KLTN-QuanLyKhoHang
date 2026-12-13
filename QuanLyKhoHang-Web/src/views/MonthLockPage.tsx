import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Lock,
  Unlock,
  Calendar,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  History,
  Info,
  Eye,
  X,
  Package,
  Layers,
  ArrowLeftRight,
  Clock,
  RotateCcw,
} from 'lucide-react';
import { User } from '../types';
import { useApp } from '../context/AppContext';
import { monthLockApi } from '../api/monthLockApi';

interface MonthLockPageProps {
  isMonthLocked: boolean;
  setIsMonthLocked?: (locked: boolean) => void;
  onToggleMonthLock?: () => Promise<void> | void;
  onToggleLock?: () => Promise<void> | void;
  showAlert: (msg: string, type?: 'success' | 'error' | 'warning') => void;
  isManager?: boolean;
  currentUser?: User | null;
  onSwitchRole?: () => void;
  onGoHome?: () => void;
}

export default function MonthLockPage({
  isMonthLocked,
  setIsMonthLocked,
  onToggleMonthLock,
  onToggleLock,
  showAlert,
  isManager = true,
  currentUser,
  onSwitchRole,
  onGoHome,
}: MonthLockPageProps) {
  const { monthLocks: contextLocks = [], lockMonth, unlockMonth, products = [], refreshData } = useApp();
  const [localLocks, setLocalLocks] = useState<any[]>(contextLocks || []);
  const [loadingLocks, setLoadingLocks] = useState<boolean>(false);

  const fetchLocks = useCallback(async () => {
    try {
      setLoadingLocks(true);
      const res = await monthLockApi.getAll();
      if (Array.isArray(res)) {
        setLocalLocks(res);
      }
    } catch (e) {
      console.error('Failed to load month locks:', e);
    } finally {
      setLoadingLocks(false);
    }
  }, []);

  useEffect(() => {
    fetchLocks();
  }, [fetchLocks]);

  useEffect(() => {
    setLocalLocks(contextLocks || []);
  }, [contextLocks]);

  const monthLocks = localLocks;

  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();

  // Selection tháng & năm do người dùng chọn
  const [selectedMonth, setSelectedMonth] = useState<number>(currentMonth);
  const [selectedYear, setSelectedYear] = useState<number>(currentYear);
  const [customYearMode, setCustomYearMode] = useState<boolean>(false);

  // Tạo danh sách năm linh hoạt: từ 2020 đến currentYear + 5, kèm tất cả các năm có trong DB
  const availableYears = useMemo(() => {
    const set = new Set<number>();
    const startYear = Math.min(2020, currentYear - 5);
    const endYear = Math.max(2030, currentYear + 5);
    for (let y = startYear; y <= endYear; y++) {
      set.add(y);
    }
    monthLocks.forEach((l: any) => {
      const y = l.year ?? l.closingYear;
      if (y) set.add(Number(y));
    });
    if (selectedYear) set.add(Number(selectedYear));
    return Array.from(set).sort((a, b) => a - b);
  }, [currentYear, monthLocks, selectedYear]);

  // Modal xác nhận thao tác (Khóa / Mở khóa)
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    type: 'lock' | 'unlock';
    year: number;
    month: number;
  } | null>(null);

  // Modal xem chi tiết số liệu snapshot kỳ chốt sổ
  const [detailModal, setDetailModal] = useState<{
    isOpen: boolean;
    loading: boolean;
    data: any | null;
    year: number;
    month: number;
  }>({
    isOpen: false,
    loading: false,
    data: null,
    year: currentYear,
    month: currentMonth,
  });

  const [isProcessing, setIsProcessing] = useState<boolean>(false);

  // Helper tính giá trị tổng kho hiện tại
  const totalInventoryValue = products.reduce((sum: number, p: any) => {
    const qty = Number(p.stock ?? p.currentStock ?? p.quantity ?? 0);
    const price = Number(p.importPrice ?? p.price ?? p.unitPrice ?? 0);
    return sum + qty * price;
  }, 0);

  // Format tiền tệ VND
  const formatVND = (num: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(num || 0);
  };

  // Kiểm tra tháng bất kỳ có bị khóa sổ không
  const isPeriodLocked = (year: number, month: number) => {
    return monthLocks.some((l: any) => {
      const y = l.year ?? l.closingYear;
      const m = l.month ?? l.closingMonth;
      const locked = l.locked ?? l.isLocked ?? (l.status === 'CLOSED');
      return y === year && m === month && Boolean(locked);
    });
  };

  // Thông tin kỳ đang được chọn qua Selection
  const isSelectedLocked = isPeriodLocked(selectedYear, selectedMonth);
  const isSelectedCurrent = selectedYear === currentYear && selectedMonth === currentMonth;
  const isCurrentMonthLocked = isPeriodLocked(currentYear, currentMonth);

  useEffect(() => {
    if (setIsMonthLocked) {
      setIsMonthLocked(isCurrentMonthLocked);
    }
  }, [isCurrentMonthLocked, setIsMonthLocked]);
  const selectedLockInfo = monthLocks.find((l: any) => {
    const y = l.year ?? l.closingYear;
    const m = l.month ?? l.closingMonth;
    return y === selectedYear && m === selectedMonth;
  });

  // Mở modal xác nhận
  const requestToggleLock = (year: number, month: number) => {
    const isLocked = isPeriodLocked(year, month);
    setConfirmModal({
      isOpen: true,
      type: isLocked ? 'unlock' : 'lock',
      year,
      month,
    });
  };

  // Thực hiện Khóa hoặc Mở khóa sau khi xác nhận
  const handleExecuteToggle = async () => {
    if (!confirmModal || isProcessing) return;
    const { type, year, month } = confirmModal;

    setIsProcessing(true);
    try {
      if (type === 'unlock') {
        await unlockMonth(year, month);
        showAlert(`Đã mở khóa sổ kỳ tháng ${month}/${year} thành công! Nhân viên có thể tạo phiếu bình thường.`, 'success');
      } else {
        await lockMonth(year, month);
        showAlert(`Đã khóa sổ kỳ tháng ${month}/${year} thành công! Số liệu đã được đóng băng.`, 'success');
      }
      await fetchLocks();
      setConfirmModal(null);
    } catch (err: any) {
      showAlert(`Lỗi thao tác: ${err?.message || err}`, 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  // Xem chi tiết số liệu snapshot của kỳ
  const handleViewDetails = async (year: number, month: number) => {
    setDetailModal({
      isOpen: true,
      loading: true,
      data: null,
      year,
      month,
    });

    try {
      const res: any = await monthLockApi.getDetails(year, month);
      const closingData = res?.data || res;
      setDetailModal({
        isOpen: true,
        loading: false,
        data: closingData,
        year,
        month,
      });
    } catch (err: any) {
      showAlert(`Không thể tải chi tiết số liệu kỳ ${month}/${year}: ${err?.message || err}`, 'error');
      setDetailModal(prev => ({ ...prev, loading: false }));
    }
  };

  // ─── Guard: Chỉ Quản lý kho mới được thao tác ─────────────────────────
  if (!isManager) {
    return (
      <div className="bg-white rounded-3xl p-10 max-w-lg mx-auto mt-12 shadow-sm border border-slate-200/80 text-center space-y-5">
        <div className="w-16 h-16 bg-amber-50 text-amber-600 rounded-2xl flex items-center justify-center mx-auto border border-amber-200">
          <Lock className="w-8 h-8" />
        </div>
        <div>
          <h3 className="text-xl font-bold text-slate-800">Giới hạn quyền chốt sổ</h3>
          <p className="text-xs text-amber-600 font-semibold mt-1">Yêu cầu quyền: Quản lý kho (WAREHOUSE_MANAGER)</p>
        </div>
        <p className="text-sm text-slate-600 leading-relaxed">
          Bạn đang đăng nhập với vai trò <span className="font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200 text-xs">{currentUser?.role}</span> ({currentUser?.fullName || currentUser?.name}).
          Thao tác <b>Khóa / Mở chốt sổ kho</b> chỉ có <b>Quản lý kho</b> mới được phép thực hiện để bảo vệ số liệu kế toán và kiểm toán kho hàng.
        </p>
        <div className="pt-2 flex flex-col sm:flex-row justify-center gap-3">
          <button
            onClick={onGoHome}
            className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50 transition cursor-pointer"
          >
            Về Dashboard
          </button>
          <button
            onClick={onSwitchRole}
            className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-md shadow-blue-500/20 transition flex items-center justify-center space-x-1.5 cursor-pointer"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
            <span>Chuyển sang Quản lý kho</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12">
      {/* ── 1. Thẻ KPI Thống Kê Tổng Quan ────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Kỳ hiện tại */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm relative overflow-hidden group hover:shadow-md transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Kỳ hiện tại</span>
            <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${isCurrentMonthLocked ? 'bg-amber-50 text-amber-600' : 'bg-emerald-50 text-emerald-600'}`}>
              <Calendar className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline space-x-2">
            <h4 className="text-2xl font-black text-slate-800">Tháng {currentMonth}/{currentYear}</h4>
          </div>
          <div className="mt-2 flex items-center space-x-1.5">
            <span className={`inline-block w-2 h-2 rounded-full ${isCurrentMonthLocked ? 'bg-amber-500 animate-pulse' : 'bg-emerald-500'}`} />
            <span className={`text-xs font-bold ${isCurrentMonthLocked ? 'text-amber-700' : 'text-emerald-700'}`}>
              {isCurrentMonthLocked ? 'ĐÃ KHÓA SỔ' : 'ĐANG MỞ SỔ'}
            </span>
          </div>
        </div>

        {/* Card 2: Số kỳ đã đóng băng */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm relative overflow-hidden group hover:shadow-md transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Số kỳ đã chốt sổ</span>
            <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <h4 className="text-2xl font-black text-slate-800">{monthLocks.length} <span className="text-sm font-semibold text-slate-500">kỳ kho</span></h4>
          </div>
          <p className="mt-2 text-xs text-slate-500">Đã chốt số liệu và lưu snapshot</p>
        </div>

        {/* Card 3: Sản phẩm quản lý */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm relative overflow-hidden group hover:shadow-md transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Mặt hàng quản lý</span>
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Package className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <h4 className="text-2xl font-black text-slate-800">{products.length} <span className="text-sm font-semibold text-slate-500">mã SKU</span></h4>
          </div>
          <p className="mt-2 text-xs text-slate-500">Tính tồn đầu/cuối kỳ khi chốt sổ</p>
        </div>

        {/* Card 4: Tổng giá trị kho */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm relative overflow-hidden group hover:shadow-md transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Giá trị tồn kho ước tính</span>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Layers className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <h4 className="text-lg font-black text-emerald-700 truncate">{formatVND(totalInventoryValue)}</h4>
          </div>
          <p className="mt-2 text-xs text-slate-500">Căn cứ tính giá trị chốt sổ</p>
        </div>
      </div>

      {/* ── 2. Bộ Selection Chọn Tháng & Năm (Giao diện tinh gọn, tập trung) ── */}
      <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/80 shadow-sm space-y-6">
        {/* Header của Khối Selection */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
          <div>
            <h3 className="text-lg font-black text-blue-700 flex items-center space-x-2">
              <Calendar className="w-5 h-5 text-blue-600" />
              <span>Chọn kỳ kế toán cần khóa hoặc mở sổ</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Chọn tháng và năm để kiểm tra trạng thái đóng băng hoặc thực hiện chốt sổ kho
            </p>
          </div>

          {/* Nút quay về tháng hiện tại nếu đang chọn tháng khác */}
          {(!isSelectedCurrent) && (
            <button
              onClick={() => {
                setSelectedMonth(currentMonth);
                setSelectedYear(currentYear);
              }}
              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-blue-50 text-blue-700 hover:bg-blue-100 transition inline-flex items-center space-x-1.5 cursor-pointer shrink-0 self-start sm:self-auto border border-blue-200"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Về kỳ hiện tại (T{currentMonth}/{currentYear})</span>
            </button>
          )}
        </div>

        {/* Form Selection Tháng & Năm */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-xl">
          {/* Dropdown Chọn Tháng */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Tháng kế toán
            </label>
            <div className="relative">
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(Number(e.target.value))}
                className="w-full text-xs font-bold px-3.5 py-3 border border-slate-200 rounded-2xl bg-slate-50 hover:bg-white focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition cursor-pointer appearance-none pr-8 text-slate-800"
              >
                {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                  <option key={m} value={m}>
                    Tháng {m}
                  </option>
                ))}
              </select>
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-slate-400">
                <Calendar className="w-4 h-4" />
              </div>
            </div>
          </div>

          {/* Bộ Chọn Năm Linh Hoạt */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-bold text-slate-700">
                Năm kế toán
              </label>
              <button
                type="button"
                onClick={() => setCustomYearMode(!customYearMode)}
                className="text-[11px] text-blue-600 hover:text-blue-800 font-semibold cursor-pointer underline"
              >
                {customYearMode ? 'Chọn danh sách' : 'Tự nhập năm'}
              </button>
            </div>

            {customYearMode ? (
              <div className="relative flex items-center">
                <button
                  type="button"
                  onClick={() => setSelectedYear((y) => Math.max(2000, y - 1))}
                  className="absolute left-1.5 w-7 h-7 rounded-xl bg-slate-200/70 hover:bg-slate-300 text-slate-700 font-bold flex items-center justify-center text-xs transition cursor-pointer"
                  title="Năm trước"
                >
                  ◀
                </button>
                <input
                  type="number"
                  min={2000}
                  max={2099}
                  value={selectedYear}
                  onChange={(e) => {
                    const val = parseInt(e.target.value, 10);
                    if (!isNaN(val)) setSelectedYear(Math.min(2099, Math.max(2000, val)));
                  }}
                  className="w-full text-center text-xs font-bold py-3 px-9 border border-slate-200 rounded-2xl bg-slate-50 hover:bg-white focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition text-slate-800"
                  placeholder="Nhập năm..."
                />
                <button
                  type="button"
                  onClick={() => setSelectedYear((y) => Math.min(2099, y + 1))}
                  className="absolute right-1.5 w-7 h-7 rounded-xl bg-slate-200/70 hover:bg-slate-300 text-slate-700 font-bold flex items-center justify-center text-xs transition cursor-pointer"
                  title="Năm sau"
                >
                  ▶
                </button>
              </div>
            ) : (
              <div className="relative flex items-center space-x-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedYear((y) => Math.max(2000, y - 1))}
                  className="w-9 h-10 rounded-2xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 font-bold flex items-center justify-center text-xs transition cursor-pointer shrink-0"
                  title="Năm trước"
                >
                  ◀
                </button>
                <div className="relative flex-1">
                  <select
                    value={selectedYear}
                    onChange={(e) => setSelectedYear(Number(e.target.value))}
                    className="w-full text-xs font-bold px-3 py-3 border border-slate-200 rounded-2xl bg-slate-50 hover:bg-white focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition cursor-pointer appearance-none pr-7 text-slate-800"
                  >
                    {availableYears.map((y) => (
                      <option key={y} value={y}>
                        Năm {y}
                      </option>
                    ))}
                  </select>
                  <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-slate-400">
                    <Clock className="w-3.5 h-3.5" />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedYear((y) => Math.min(2099, y + 1))}
                  className="w-9 h-10 rounded-2xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 font-bold flex items-center justify-center text-xs transition cursor-pointer shrink-0"
                  title="Năm sau"
                >
                  ▶
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Khung Chi Tiết & Nút Hành Động cho Kỳ Được Chọn */}
        <div className={`p-5 rounded-2xl border transition-all flex flex-col md:flex-row justify-between items-start md:items-center gap-4 ${
          isSelectedLocked
            ? 'bg-gradient-to-r from-amber-50/90 to-orange-50/50 border-amber-200'
            : 'bg-gradient-to-r from-slate-50 to-blue-50/40 border-slate-200'
        }`}>
          <div className="space-y-1">
            <h4 className="text-sm font-black text-slate-800 flex items-center space-x-2">
              <span>Kỳ tháng {selectedMonth}/{selectedYear}</span>
              <span className={`text-[11px] font-extrabold px-2 py-0.5 rounded-full ${
                isSelectedLocked ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
              }`}>
                {isSelectedLocked ? 'Đã chốt sổ' : 'Chưa chốt sổ'}
              </span>
            </h4>
            <p className="text-xs text-slate-600 leading-relaxed max-w-xl">
              {isSelectedLocked
                ? `Kỳ tháng ${selectedMonth}/${selectedYear} đã được chốt sổ${selectedLockInfo ? ` bởi ${(selectedLockInfo as any)?.closedBy?.fullName || (selectedLockInfo as any)?.closedBy?.username || selectedLockInfo?.lockedBy || 'Quản lý kho'}` : ''}. Nhân viên kho bị ngăn chặn lập phiếu hoặc xuất kho trong kỳ này.`
                : `Kỳ tháng ${selectedMonth}/${selectedYear} đang mở bình thường. Nhân viên kho có thể tạo phiếu nhập/xuất và xử lý hàng hóa tự do.`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
            {/* Nút Xem chi tiết số liệu nếu kỳ đó đã khóa */}
            {isSelectedLocked && (
              <button
                onClick={() => handleViewDetails(selectedYear, selectedMonth)}
                className="px-4 py-2.5 rounded-xl bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold border border-slate-200 shadow-sm transition inline-flex items-center space-x-1.5 cursor-pointer"
              >
                <Eye className="w-4 h-4 text-slate-500" />
                <span>Xem số liệu chốt</span>
              </button>
            )}

            {/* Nút Khóa / Mở khóa kỳ được chọn */}
            <button
              disabled={isProcessing}
              onClick={() => requestToggleLock(selectedYear, selectedMonth)}
              className={`px-5 py-2.5 rounded-xl text-xs font-black transition-all shadow-md flex items-center space-x-2 cursor-pointer disabled:opacity-50 ${
                isSelectedLocked
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/20 hover:scale-[1.02]'
                  : 'bg-amber-500 hover:bg-amber-600 text-slate-950 shadow-amber-500/20 hover:scale-[1.02]'
              }`}
            >
              {isSelectedLocked ? <Unlock className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
              <span>
                {isProcessing
                  ? 'Đang xử lý...'
                  : isSelectedLocked
                  ? `Mở khóa kỳ tháng ${selectedMonth}/${selectedYear}`
                  : `Khóa sổ kỳ tháng ${selectedMonth}/${selectedYear}`}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* ── 3. Bảng Lịch Sử Các Kỳ Đã Khóa Sổ & Snapshot ─────────────── */}
      <div className="bg-white rounded-3xl shadow-sm border border-slate-200/80 overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center">
              <History className="w-4 h-4" />
            </div>
            <div>
              <h4 className="font-bold text-sm text-blue-700">Danh sách các kỳ kho đã khóa sổ</h4>
              <p className="text-xs text-slate-500">Dữ liệu các kỳ đang được đóng băng số liệu trong Database</p>
            </div>
          </div>
          <span className="text-xs font-bold px-3 py-1 rounded-full bg-slate-100 text-slate-700">
            Tổng cộng: {monthLocks.length} kỳ đã khóa
          </span>
        </div>

        {monthLocks.length === 0 ? (
          <div className="py-14 text-center text-slate-400 space-y-2.5">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
              <Unlock className="w-6 h-6" />
            </div>
            <p className="text-sm font-bold text-slate-700">Chưa có kỳ kế toán nào bị khóa sổ</p>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              Tất cả các kỳ kho hiện đang mở cho phép lập phiếu nhập, xuất hàng và quản lý kho bình thường.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-300">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-100/80 border-b border-slate-300 text-blue-700 font-bold uppercase tracking-wider text-xs">
                  <th className="py-3.5 px-4 w-12 text-center">STT</th>
                  <th className="py-3.5 px-5">Kỳ kế toán</th>
                  <th className="py-3.5 px-5">Mã chốt sổ</th>
                  <th className="py-3.5 px-5">Trạng thái</th>
                  <th className="py-3.5 px-5">Người chốt sổ</th>
                  <th className="py-3.5 px-5 text-center">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-300 font-medium">
                {monthLocks.map((lock: any, index: number) => {
                  const y = lock.year ?? lock.closingYear;
                  const m = lock.month ?? lock.closingMonth;
                  const code = lock.closingCode || `CLOSING-${y}${String(m).padStart(2, '0')}`;
                  const performer = lock.lockedBy || lock.closedBy?.fullName || lock.closedBy?.username || 'Quản lý kho';

                  return (
                    <tr
                      key={lock.id || index}
                      className={`${index % 2 === 1 ? 'bg-blue-100/70' : 'bg-white'} hover:bg-blue-200/50 transition`}
                    >
                      <td className="py-4 px-4 text-center text-slate-400 font-mono font-medium">
                        {index + 1}
                      </td>
                      <td className="py-4 px-5">
                        <div className="flex items-center space-x-2.5 font-black text-slate-800 text-sm">
                          <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                            <Calendar className="w-3.5 h-3.5" />
                          </div>
                          <span>Tháng {m}/{y}</span>
                        </div>
                      </td>
                      <td className="py-4 px-5 font-mono text-sm text-slate-700 font-bold">{code}</td>
                      <td className="py-4 px-5">
                        <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-extrabold bg-amber-100 text-amber-800 border border-amber-200">
                          <Lock className="w-3 h-3" />
                          <span>ĐÃ KHÓA SỔ</span>
                        </span>
                      </td>
                      <td className="py-4 px-5">
                        <div className="flex items-center space-x-2 text-slate-700">
                          <div className="w-6 h-6 rounded-full bg-slate-200 text-slate-600 flex items-center justify-center text-[10px] font-bold">
                            {performer.charAt(0).toUpperCase()}
                          </div>
                          <span>{performer}</span>
                        </div>
                      </td>
                      <td className="py-4 px-5 text-right">
                        <div className="inline-flex items-center space-x-2">
                          <button
                            onClick={() => handleViewDetails(y, m)}
                            className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold transition text-xs inline-flex items-center space-x-1.5 cursor-pointer shadow-sm"
                          >
                            <Eye className="w-3.5 h-3.5 text-slate-500" />
                            <span>Xem số liệu chốt</span>
                          </button>
                          <button
                            disabled={isProcessing}
                            onClick={() => requestToggleLock(y, m)}
                            className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold border border-emerald-200 transition text-xs inline-flex items-center space-x-1.5 cursor-pointer disabled:opacity-50 shadow-sm"
                          >
                            <Unlock className="w-3.5 h-3.5" />
                            <span>Mở khóa kỳ này</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── 4. Khối Hướng Dẫn Nghiệp Vụ Tinh Gọn (Policy Guide) ───────── */}
      <div className="bg-slate-50 rounded-3xl p-6 border border-slate-200/80 space-y-3">
        <div className="flex items-center space-x-2 text-slate-700 font-bold text-xs uppercase tracking-wider">
          <Info className="w-4 h-4 text-blue-600" />
          <span>Nguyên tắc vận hành & Kiểm soát chốt sổ kho</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-slate-600 leading-relaxed">
          <div className="bg-white p-4 rounded-2xl border border-slate-200/60 space-y-1.5">
            <div className="flex items-center space-x-1.5 font-bold text-amber-800">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>Khi kỳ kho ở trạng thái KHÓA:</span>
            </div>
            <ul className="list-disc list-inside space-y-1 text-slate-600 pl-1">
              <li><b>Nhân viên kho</b> không thể tạo phiếu nhập mới hoặc phiếu xuất mới.</li>
              <li>Hệ thống chặn duyệt phiếu, nạp IMEI hoặc xuất kho thực tế trong kỳ đó.</li>
              <li>Số liệu tồn kho, giá trị tồn đầu kỳ / cuối kỳ được bảo toàn tuyệt đối cho kiểm toán.</li>
            </ul>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200/60 space-y-1.5">
            <div className="flex items-center space-x-1.5 font-bold text-emerald-800">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Khi Quản lý kho MỞ KHÓA lại:</span>
            </div>
            <ul className="list-disc list-inside space-y-1 text-slate-600 pl-1">
              <li>Chỉ tài khoản vai trò <b>Quản lý kho</b> mới có thẩm quyền mở khóa.</li>
              <li>Sau khi mở khóa, nhân viên kho có thể tiếp tục lập phiếu và xuất/nhập bình thường.</li>
              <li>Mọi thao tác khóa / mở sổ đều được lưu vết chi tiết trong Nhật ký kiểm toán (Audit Logs).</li>
            </ul>
          </div>
        </div>
      </div>

      {/* ── 5. Modal Xác Nhận An Toàn (Confirmation Dialog) ─────────── */}
      {confirmModal?.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-5 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center space-x-2.5">
                <div className={`w-10 h-10 rounded-2xl flex items-center justify-center ${
                  confirmModal.type === 'lock' ? 'bg-amber-50 text-amber-600' : 'bg-emerald-50 text-emerald-600'
                }`}>
                  {confirmModal.type === 'lock' ? <Lock className="w-5 h-5" /> : <Unlock className="w-5 h-5" />}
                </div>
                <div>
                  <h4 className="font-black text-base text-slate-800">
                    {confirmModal.type === 'lock' ? 'Xác nhận khóa sổ kỳ kho' : 'Xác nhận mở khóa sổ kỳ kho'}
                  </h4>
                  <p className="text-xs text-slate-500">Kỳ tháng {confirmModal.month}/{confirmModal.year}</p>
                </div>
              </div>
              <button
                onClick={() => setConfirmModal(null)}
                className="w-8 h-8 rounded-full hover:bg-slate-100 text-slate-400 flex items-center justify-center transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs leading-relaxed text-slate-600">
              {confirmModal.type === 'lock' ? (
                <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 space-y-2">
                  <div className="flex items-center space-x-2 font-bold text-amber-800">
                    <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600" />
                    <span>Lưu ý quan trọng khi khóa sổ:</span>
                  </div>
                  <p>
                    Khi khóa sổ kỳ <b>tháng {confirmModal.month}/{confirmModal.year}</b>, hệ thống sẽ:
                  </p>
                  <ul className="list-disc list-inside space-y-1 text-slate-700 pl-1">
                    <li>Tính toán tồn kho cuối kỳ và đóng băng giá trị tài sản.</li>
                    <li>Chặn nhân viên kho lập mới phiếu nhập, xuất hàng trong kỳ này.</li>
                  </ul>
                </div>
              ) : (
                <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 space-y-2">
                  <div className="flex items-center space-x-2 font-bold text-emerald-800">
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                    <span>Hệ thống sẽ mở lại chứng từ:</span>
                  </div>
                  <p>
                    Sau khi mở khóa kỳ <b>tháng {confirmModal.month}/{confirmModal.year}</b>, nhân viên kho có thể tiếp tục thao tác lập phiếu xuất / nhập bình thường.
                  </p>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end space-x-3 pt-2">
              <button
                onClick={() => setConfirmModal(null)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-50 transition cursor-pointer"
              >
                Hủy bỏ
              </button>
              <button
                disabled={isProcessing}
                onClick={handleExecuteToggle}
                className={`px-5 py-2.5 rounded-xl text-xs font-black transition cursor-pointer shadow-md disabled:opacity-50 flex items-center space-x-2 ${
                  confirmModal.type === 'lock'
                    ? 'bg-amber-500 hover:bg-amber-600 text-slate-950 shadow-amber-500/20'
                    : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/20'
                }`}
              >
                {isProcessing ? 'Đang xử lý...' : confirmModal.type === 'lock' ? 'Đồng ý Khóa sổ' : 'Đồng ý Mở khóa'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── 6. Modal Xem Chi Tiết Snapshot Tồn Kho Của Kỳ Đã Chốt ─────── */}
      {detailModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-4xl w-full p-6 sm:p-7 shadow-2xl border border-slate-200 space-y-5 animate-in zoom-in-95 duration-200 max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 shrink-0">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Package className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-black text-base text-slate-800">
                    Báo cáo Snapshot Tồn Kho Kỳ Tháng {detailModal.month}/{detailModal.year}
                  </h4>
                  <p className="text-xs text-slate-500 font-mono">
                    Mã chứng từ: {detailModal.data?.closingCode || `CLOSING-${detailModal.year}${String(detailModal.month).padStart(2, '0')}`}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setDetailModal(prev => ({ ...prev, isOpen: false }))}
                className="w-8 h-8 rounded-full hover:bg-slate-100 text-slate-400 flex items-center justify-center transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {detailModal.loading ? (
              <div className="py-20 text-center space-y-3">
                <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
                <p className="text-xs font-bold text-slate-600">Đang tải số liệu snapshot kỳ kho...</p>
              </div>
            ) : detailModal.data?.details && detailModal.data.details.length > 0 ? (
              <div className="overflow-y-auto space-y-4 pr-1">
                {/* Thống kê nhanh trong snapshot */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-200/70 text-xs">
                  <div>
                    <span className="text-slate-500 font-medium">Người chốt sổ:</span>
                    <p className="font-bold text-slate-800 mt-0.5">
                      {detailModal.data.closedBy?.fullName || detailModal.data.closedBy?.username || 'Quản lý kho'}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500 font-medium">Thời gian chốt:</span>
                    <p className="font-bold text-slate-800 mt-0.5">
                      {detailModal.data.closedAt ? new Date(detailModal.data.closedAt).toLocaleString('vi-VN') : '—'}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500 font-medium">Tổng mặt hàng:</span>
                    <p className="font-bold text-slate-800 mt-0.5">
                      {detailModal.data.details.length} SKU
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500 font-medium">Tổng giá trị xuất:</span>
                    <p className="font-black text-amber-700 mt-0.5">
                      {formatVND(
                        detailModal.data.details.reduce((sum: number, it: any) => sum + Number(it.issuedValue || 0), 0)
                      )}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500 font-medium">Tổng giá trị tồn:</span>
                    <p className="font-black text-emerald-700 mt-0.5">
                      {formatVND(
                        detailModal.data.details.reduce((sum: number, it: any) => sum + Number(it.closingValue || 0), 0)
                      )}
                    </p>
                  </div>
                </div>

                {/* Bảng chi tiết sản phẩm */}
                <div className="border border-slate-300 rounded-2xl overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-100/80 border-b border-slate-300 text-blue-700 font-bold uppercase tracking-wider text-xs">
                        <th className="py-3.5 px-3 w-12 text-center">STT</th>
                        <th className="py-3.5 px-3">Mã SKU</th>
                        <th className="py-3.5 px-3">Tên sản phẩm</th>
                        <th className="py-3.5 px-3 text-center">Tồn đầu</th>
                        <th className="py-3.5 px-3 text-center">Tổng nhập</th>
                        <th className="py-3.5 px-3 text-center">Tổng xuất</th>
                        <th className="py-3.5 px-3 text-right">Giá trị xuất Bình quân</th>
                        <th className="py-3.5 px-3 text-center">Tồn chốt</th>
                        <th className="py-3.5 px-3 text-right">Giá trị tồn</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-300 font-medium">
                      {detailModal.data.details.map((item: any, idx: number) => (
                        <tr
                          key={item.id || idx}
                          className={`${idx % 2 === 1 ? 'bg-blue-100/70' : 'bg-white'} hover:bg-blue-200/50 transition`}
                        >
                          <td className="py-3 px-3 text-center text-slate-400 font-mono font-medium">
                            {idx + 1}
                          </td>
                          <td className="py-3 px-3 font-mono font-bold text-sm text-blue-600 whitespace-nowrap">
                            {item.product?.productCode || item.product?.sku || '—'}
                          </td>
                          <td className="py-3 px-3 text-slate-800 font-semibold">
                            {item.product?.productName || item.product?.name || 'Sản phẩm'}
                          </td>
                          <td className="py-3 px-3 text-right font-mono text-slate-600">
                            {item.openingQuantity ?? 0}
                          </td>
                          <td className="py-3 px-3 text-right font-mono text-emerald-600 font-bold">
                            +{item.totalReceived ?? 0}
                          </td>
                          <td className="py-3 px-3 text-right font-mono text-rose-600 font-bold">
                            -{item.totalIssued ?? 0}
                          </td>
                          <td className="py-3 px-3 text-right font-mono bg-amber-50/30 whitespace-nowrap">
                            <div className="font-bold text-amber-800">
                              {formatVND(Number(item.issuedUnitCost ?? item.product?.unitPrice ?? 0))}
                            </div>
                            <div className="text-[10px] text-amber-600">
                              Tổng: {formatVND(Number(item.issuedValue ?? 0))}
                            </div>
                          </td>
                          <td className="py-3 px-3 text-right font-mono font-black text-slate-900 bg-slate-50/60">
                            {item.closingQuantity ?? 0}
                          </td>
                          <td className="py-3 px-3 text-right font-mono font-bold text-emerald-700 whitespace-nowrap">
                            {formatVND(Number(item.closingValue || 0))}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <div className="py-14 text-center text-slate-400 space-y-2">
                <p className="text-xs font-bold text-slate-600">Kỳ kho này chưa có số liệu chi tiết snapshot được lưu trữ.</p>
              </div>
            )}

            <div className="pt-3 border-t border-slate-100 flex justify-end shrink-0">
              <button
                onClick={() => setDetailModal(prev => ({ ...prev, isOpen: false }))}
                className="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition cursor-pointer"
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
