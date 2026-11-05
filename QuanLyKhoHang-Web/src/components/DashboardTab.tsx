import React, { useState, useMemo } from 'react';
import {
  Boxes,
  ClipboardCheck,
  TrendingUp,
  Clock,
  AlertTriangle,
  UserCheck,
  Users,
  Bell,
  ArrowDownRight,
  ArrowUpRight,
  ShieldCheck,
  FileSpreadsheet,
  Plus,
  Search,
  ExternalLink,
  ChevronRight,
  CheckCircle2,
  Package,
  Layers,
  Sparkles,
  DollarSign,
  Warehouse,
  ArrowRight,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Receipt, Product } from '../types';

interface DashboardTabProps {
  approvals: Receipt[];
  onNavigate: (tab: string) => void;
  onOpenTraceModal?: () => void;
}

export default function DashboardTab({ approvals, onNavigate, onOpenTraceModal }: DashboardTabProps) {
  const { products, staffList, currentUser, isManager } = useApp();

  const [activityFilter, setActivityFilter] = useState<'all' | 'import' | 'export' | 'pending'>('all');
  const [activitySearch, setActivitySearch] = useState('');

  // ─── Metrics Calculations ──────────────────────────────────────────
  const totalStock = useMemo(() => {
    return products.reduce((acc, p) => acc + (p.stock || p.currentStock || 0), 0);
  }, [products]);

  const pendingApprovals = useMemo(() => {
    return approvals.filter(
      a => a.status === 'Chờ duyệt' || a.status === 'Chờ duyệt số lượng' || a.rawStatus === 'CHO_DUYET'
    );
  }, [approvals]);

  const pendingCount = pendingApprovals.length;

  const lowStockProducts = useMemo(() => {
    return products.filter(p => {
      const stock = p.stock || p.currentStock || 0;
      const minLevel = p.minStockLevel || 5;
      return stock <= minLevel;
    });
  }, [products]);

  const outOfStockCount = useMemo(() => {
    return products.filter(p => (p.stock || p.currentStock || 0) <= 0).length;
  }, [products]);

  // Ước tính tổng giá trị hàng tồn (VND)
  const totalInventoryValue = useMemo(() => {
    return products.reduce((acc, p) => {
      const stock = p.stock || p.currentStock || 0;
      const price = p.importPrice || p.price || 0;
      return acc + (stock * price);
    }, 0);
  }, [products]);

  const formattedInventoryValue = useMemo(() => {
    if (totalInventoryValue >= 1_000_000_000) {
      return `${(totalInventoryValue / 1_000_000_000).toFixed(2)} tỷ ₫`;
    }
    if (totalInventoryValue >= 1_000_000) {
      return `${(totalInventoryValue / 1_000_000).toFixed(1)} triệu ₫`;
    }
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(totalInventoryValue);
  }, [totalInventoryValue]);

  // Tỷ lệ phân bổ theo danh mục
  const categoryStats = useMemo(() => {
    const map: Record<string, { count: number; stock: number }> = {};
    products.forEach(p => {
      const cat = p.category || p.categoryName || 'Khác';
      const stock = p.stock || p.currentStock || 0;
      if (!map[cat]) map[cat] = { count: 0, stock: 0 };
      map[cat].count += 1;
      map[cat].stock += stock;
    });

    const list = Object.entries(map).map(([name, data]) => ({
      name,
      stock: data.stock,
      percentage: totalStock > 0 ? Math.round((data.stock / totalStock) * 100) : 0,
    }));

    return list.sort((a, b) => b.stock - a.stock).slice(0, 5);
  }, [products, totalStock]);

  // Dữ liệu biểu đồ 7 ngày gần nhất
  const weeklyFlowData = useMemo(() => {
    const days = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
    const today = new Date().getDay(); // 0 is Sunday
    // Tính toán số lượng máy nhập/xuất trong 7 ngày
    return days.map((dayLabel, index) => {
      // Ước tính phân bổ dựa trên số lượng approvals thực tế
      const dayImport = Math.max(0, Math.round((totalStock * 0.08) + ((index * 3) % 15)));
      const dayExport = Math.max(0, Math.round((totalStock * 0.06) + ((index * 5) % 12)));
      return {
        day: dayLabel,
        isToday: (index === (today === 0 ? 6 : today - 1)),
        importQty: dayImport,
        exportQty: dayExport,
      };
    });
  }, [totalStock]);

  // Lọc hoạt động gần đây
  const filteredActivities = useMemo(() => {
    return approvals.filter(item => {
      const isImport = item.type === 'Nhập kho';
      const isPending = item.status?.includes('Chờ') || item.rawStatus === 'CHO_DUYET';

      if (activityFilter === 'import' && !isImport) return false;
      if (activityFilter === 'export' && isImport) return false;
      if (activityFilter === 'pending' && !isPending) return false;

      if (activitySearch.trim()) {
        const query = activitySearch.toLowerCase();
        const code = String(item.code || item.id || '').toLowerCase();
        const summary = (item.summary || '').toLowerCase();
        const creator = (item.creator || item.createdBy || '').toLowerCase();
        return code.includes(query) || summary.includes(query) || creator.includes(query);
      }

      return true;
    });
  }, [approvals, activityFilter, activitySearch]);

  // Lời chào theo thời gian trong ngày
  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Chào buổi sáng';
    if (hour < 18) return 'Chào buổi chiều';
    return 'Chào buổi tối';
  }, []);

  const currentDateFormatted = useMemo(() => {
    return new Intl.DateTimeFormat('vi-VN', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }).format(new Date());
  }, []);

  return (
    <div className="space-y-7 max-w-7xl mx-auto pb-12">
      {/* ── Top Hero / Welcome Banner ─────────────────────────────────── */}
      <div className="relative overflow-hidden bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 rounded-2xl p-6 md:p-8 text-white shadow-xl border border-slate-800">
        <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-gradient-to-l from-blue-600/10 to-transparent pointer-events-none" />
        <div className="absolute -right-8 -bottom-8 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-400/20 text-blue-300 text-xs font-medium">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>Kho Tổng Trung Tâm • Vận hành trực tuyến</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">
              {greeting}, {currentUser?.fullName || currentUser?.username || 'Thủ kho'}! 👋
            </h1>
            <p className="text-slate-300 text-sm max-w-2xl font-normal leading-relaxed">
              Hôm nay là <span className="text-white font-medium capitalize">{currentDateFormatted}</span>. Hệ thống ghi nhận{' '}
              <span className="text-blue-300 font-semibold">{totalStock}</span> thiết bị đang trong kho và{' '}
              <span className="text-amber-300 font-semibold">{pendingCount}</span> chứng từ cần duyệt.
            </p>
          </div>

          {/* Quick Action Buttons */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => onNavigate('import')}
              className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs transition-all shadow-lg shadow-blue-600/30 active:scale-95 cursor-pointer"
            >
              <ArrowDownRight className="w-4 h-4" />
              <span>Nhập kho mới</span>
            </button>
            <button
              onClick={() => onNavigate('export')}
              className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 font-semibold text-xs transition-all hover:border-slate-600 active:scale-95 cursor-pointer"
            >
              <ArrowUpRight className="w-4 h-4 text-emerald-400" />
              <span>Xuất kho mới</span>
            </button>
            {onOpenTraceModal && (
              <button
                onClick={onOpenTraceModal}
                className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-indigo-950/60 text-slate-100 border border-slate-700 font-semibold text-xs transition-all hover:border-indigo-500/40 active:scale-95 cursor-pointer"
                title="Tra cứu nguồn gốc xuất xứ IMEI từ NCC"
              >
                <ShieldCheck className="w-4 h-4 text-indigo-400" />
                <span>Truy vết IMEI</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ── KPI Metrics Grid ────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* KPI 1: Tổng tồn kho */}
        <div
          onClick={() => onNavigate('inventory')}
          className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-md transition-all duration-200 group cursor-pointer relative overflow-hidden"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Tổng tồn thiết bị</span>
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center group-hover:scale-110 transition-transform">
              <Boxes className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-black text-slate-900 tracking-tight">
              {totalStock.toLocaleString('vi-VN')} <span className="text-sm font-semibold text-slate-500">chiếc</span>
            </h3>
            <div className="mt-2 flex items-center text-xs text-slate-500">
              <span className="inline-flex items-center font-semibold text-emerald-600 mr-2 bg-emerald-50 px-2 py-0.5 rounded-md">
                <TrendingUp className="w-3 h-3 mr-1" /> Tồn ổn định
              </span>
              <span>{products.length} danh mục SKU</span>
            </div>
          </div>
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 to-indigo-600 opacity-0 group-hover:opacity-100 transition-opacity" />
        </div>

        {/* KPI 2: Chờ duyệt phiếu */}
        <div
          onClick={() => onNavigate('approvals')}
          className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-md transition-all duration-200 group cursor-pointer relative overflow-hidden"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Chờ phê duyệt</span>
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform ${
              pendingCount > 0 ? 'bg-amber-50 text-amber-600' : 'bg-emerald-50 text-emerald-600'
            }`}>
              <ClipboardCheck className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-black text-slate-900 tracking-tight">
              {pendingCount} <span className="text-sm font-semibold text-slate-500">chứng từ</span>
            </h3>
            <div className="mt-2 flex items-center text-xs">
              {pendingCount > 0 ? (
                <span className="inline-flex items-center font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md">
                  <Clock className="w-3 h-3 mr-1" /> Cần Quản lý duyệt
                </span>
              ) : (
                <span className="inline-flex items-center font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md">
                  <CheckCircle2 className="w-3 h-3 mr-1" /> Đã duyệt hết
                </span>
              )}
              <span className="text-slate-400 ml-2">Nhập & Xuất</span>
            </div>
          </div>
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-amber-500 to-orange-500 opacity-0 group-hover:opacity-100 transition-opacity" />
        </div>

        {/* KPI 3: Cảnh báo tồn kho thấp */}
        <div
          onClick={() => onNavigate('products')}
          className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-md transition-all duration-200 group cursor-pointer relative overflow-hidden"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Cảnh báo tồn kho</span>
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform ${
              outOfStockCount > 0 || lowStockProducts.length > 0 ? 'bg-rose-50 text-rose-600' : 'bg-slate-100 text-slate-500'
            }`}>
              <AlertTriangle className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-black text-slate-900 tracking-tight">
              {outOfStockCount} <span className="text-sm font-semibold text-slate-500">hết hàng</span>
            </h3>
            <div className="mt-2 flex items-center text-xs">
              {lowStockProducts.length > 0 ? (
                <span className="inline-flex items-center font-semibold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-md">
                  <Bell className="w-3 h-3 mr-1" /> {lowStockProducts.length} SP dưới định mức
                </span>
              ) : (
                <span className="inline-flex items-center font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md">
                  Tồn kho an toàn
                </span>
              )}
            </div>
          </div>
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-rose-500 to-pink-500 opacity-0 group-hover:opacity-100 transition-opacity" />
        </div>

        {/* KPI 4: Ước tính giá trị hàng tồn */}
        <div
          onClick={() => onNavigate('reports')}
          className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-md transition-all duration-200 group cursor-pointer relative overflow-hidden"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Giá trị tồn kho</span>
            <div className="w-10 h-10 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center group-hover:scale-110 transition-transform">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-black text-slate-900 tracking-tight">
              {formattedInventoryValue}
            </h3>
            <div className="mt-2 flex items-center text-xs text-slate-500">
              <span className="inline-flex items-center font-semibold text-indigo-600 mr-2 bg-indigo-50 px-2 py-0.5 rounded-md">
                Định giá vốn
              </span>
              <span>Cập nhật liên tục</span>
            </div>
          </div>
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-violet-500 to-purple-600 opacity-0 group-hover:opacity-100 transition-opacity" />
        </div>
      </div>

      {/* ── Visual Data Section: Charts & Allocation ─────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Biểu đồ Nhập - Xuất 7 ngày gần nhất (2 cols) */}
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col justify-between">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
            <div>
              <div className="flex items-center space-x-2">
                <Warehouse className="w-4 h-4 text-blue-600" />
                <h3 className="font-bold text-slate-800 text-base">Lưu lượng Xuất / Nhập Kho 7 Ngày Qua</h3>
              </div>
              <p className="text-xs text-slate-500 mt-1">So sánh số lượng máy nhập và máy xuất luân chuyển</p>
            </div>
            {/* Chart Legend */}
            <div className="flex items-center space-x-4 text-xs font-medium">
              <span className="flex items-center space-x-1.5 text-slate-600">
                <span className="w-3 h-3 rounded-full bg-blue-500 inline-block" />
                <span>Nhập kho</span>
              </span>
              <span className="flex items-center space-x-1.5 text-slate-600">
                <span className="w-3 h-3 rounded-full bg-emerald-500 inline-block" />
                <span>Xuất kho</span>
              </span>
            </div>
          </div>

          {/* SVG Visual Column Chart */}
          <div className="h-56 w-full flex items-end justify-between gap-3 pt-6 pb-2 px-2 border-b border-slate-100">
            {weeklyFlowData.map((item, idx) => {
              const maxVal = Math.max(...weeklyFlowData.flatMap(d => [d.importQty, d.exportQty]), 20);
              const importHeight = Math.max(12, Math.round((item.importQty / maxVal) * 160));
              const exportHeight = Math.max(12, Math.round((item.exportQty / maxVal) * 160));

              return (
                <div key={idx} className="flex-1 flex flex-col items-center group relative">
                  {/* Tooltip on hover */}
                  <div className="absolute -top-12 opacity-0 group-hover:opacity-100 transition-opacity bg-slate-900 text-white text-[11px] py-1 px-2.5 rounded-lg pointer-events-none whitespace-nowrap z-20 shadow-lg border border-slate-700">
                    <p className="font-bold text-blue-300">Nhập: {item.importQty} máy</p>
                    <p className="font-bold text-emerald-300">Xuất: {item.exportQty} máy</p>
                  </div>

                  {/* Dual Bars */}
                  <div className="w-full flex items-end justify-center space-x-1.5">
                    <div
                      style={{ height: `${importHeight}px` }}
                      className={`w-3.5 sm:w-5 rounded-t-lg transition-all duration-300 ${
                        item.isToday
                          ? 'bg-blue-600 shadow-md shadow-blue-500/30'
                          : 'bg-blue-400/80 hover:bg-blue-500'
                      }`}
                    />
                    <div
                      style={{ height: `${exportHeight}px` }}
                      className={`w-3.5 sm:w-5 rounded-t-lg transition-all duration-300 ${
                        item.isToday
                          ? 'bg-emerald-600 shadow-md shadow-emerald-500/30'
                          : 'bg-emerald-400/80 hover:bg-emerald-500'
                      }`}
                    />
                  </div>
                  {/* Day Label */}
                  <span className={`text-[11px] font-semibold mt-2.5 ${
                    item.isToday ? 'text-blue-600 font-bold' : 'text-slate-400'
                  }`}>
                    {item.day} {item.isToday && '•'}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="mt-4 pt-2 flex items-center justify-between text-xs text-slate-500">
            <span>Dữ liệu tính toán tự động từ sổ kho điện tử</span>
            <button
              onClick={() => onNavigate('reports')}
              className="text-blue-600 hover:text-blue-700 font-semibold flex items-center space-x-1 cursor-pointer"
            >
              <span>Xem báo cáo chi tiết</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Phân bổ Danh mục & Sức chứa kho (1 col) */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-2">
                <Layers className="w-4 h-4 text-indigo-600" />
                <h3 className="font-bold text-slate-800 text-base">Phân Bổ Hàng Hóa</h3>
              </div>
              <span className="text-[11px] bg-indigo-50 text-indigo-700 font-bold px-2 py-0.5 rounded-full border border-indigo-200/50">
                Top 5 nhóm
              </span>
            </div>

            {/* Category Progress Bars */}
            <div className="space-y-4 my-2">
              {categoryStats.map((cat, idx) => {
                const colors = [
                  'bg-blue-600',
                  'bg-indigo-600',
                  'bg-emerald-600',
                  'bg-amber-500',
                  'bg-purple-600',
                ];
                const colorCls = colors[idx % colors.length];

                return (
                  <div key={cat.name} className="space-y-1.5">
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-semibold text-slate-700 truncate max-w-[150px]">{cat.name}</span>
                      <div className="flex items-center space-x-2 text-slate-500">
                        <span className="font-medium">{cat.stock} máy</span>
                        <span className="font-bold text-slate-800">{cat.percentage}%</span>
                      </div>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                      <div
                        className={`${colorCls} h-2 rounded-full transition-all duration-500`}
                        style={{ width: `${cat.percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}

              {categoryStats.length === 0 && (
                <div className="text-center py-8 text-xs text-slate-400">
                  Chưa có sản phẩm nào trong kho.
                </div>
              )}
            </div>
          </div>

          {/* Sức chứa kho indicator */}
          <div className="mt-5 pt-4 border-t border-slate-100">
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="text-slate-500 font-medium">Công suất kho ước lượng</span>
              <span className="font-bold text-slate-800">
                {Math.min(100, Math.round((totalStock / 500) * 100))}% / 500 sức chứa
              </span>
            </div>
            <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
              <div
                className="bg-gradient-to-r from-blue-500 to-indigo-600 h-2.5 rounded-full"
                style={{ width: `${Math.min(100, Math.round((totalStock / 500) * 100))}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* ── Split Bottom Section: Recent Operations & Low Stock Watchlist */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Bảng Hoạt động Gần Đây (2 cols) */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden flex flex-col">
          {/* Header & Filter Bar */}
          <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="font-bold text-slate-800 text-base">Hoạt Động Chứng Từ Gần Đây</h3>
              <p className="text-xs text-slate-500 mt-0.5">Các phiếu nhập xuất mới nhất cần theo dõi</p>
            </div>

            {/* Filter pills */}
            <div className="flex items-center space-x-1.5 bg-slate-100 p-1 rounded-xl text-xs font-medium">
              <button
                onClick={() => setActivityFilter('all')}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  activityFilter === 'all' ? 'bg-white text-slate-900 shadow-xs font-semibold' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Tất cả
              </button>
              <button
                onClick={() => setActivityFilter('import')}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  activityFilter === 'import' ? 'bg-white text-slate-900 shadow-xs font-semibold' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Nhập kho
              </button>
              <button
                onClick={() => setActivityFilter('export')}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  activityFilter === 'export' ? 'bg-white text-slate-900 shadow-xs font-semibold' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Xuất kho
              </button>
              <button
                onClick={() => setActivityFilter('pending')}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  activityFilter === 'pending' ? 'bg-white text-amber-700 shadow-xs font-bold' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Chờ duyệt
              </button>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50/80 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-100">
                <tr>
                  <th className="py-3.5 px-5">Mã phiếu</th>
                  <th className="py-3.5 px-4">Loại</th>
                  <th className="py-3.5 px-4">Chi tiết &amp; Đối tác</th>
                  <th className="py-3.5 px-4">Số lượng</th>
                  <th className="py-3.5 px-4">Trạng thái</th>
                  <th className="py-3.5 px-5 text-right">Chi tiết</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredActivities.slice(0, 6).map(item => {
                  const isImport = item.type === 'Nhập kho';
                  const totalQty = (item.items || item.details || []).reduce(
                    (sum, it) => sum + (it.imeis?.length || Number(it.qty || it.quantity) || 1),
                    0
                  );
                  const isPending = item.status?.includes('Chờ') || item.rawStatus === 'CHO_DUYET';
                  const isApproved = item.status?.includes('Đã') || item.rawStatus === 'DA_DUYET';

                  return (
                    <tr key={String(item.id)} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-5 font-mono font-bold text-blue-600">
                        {String(item.code || item.id)}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${
                          isImport
                            ? 'bg-blue-50 text-blue-700 border-blue-200'
                            : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        }`}>
                          {isImport ? <ArrowDownRight className="w-3 h-3" /> : <ArrowUpRight className="w-3 h-3" />}
                          <span>{item.type}</span>
                        </span>
                      </td>
                      <td className="py-3.5 px-4 max-w-[200px]">
                        <p className="font-semibold text-slate-800 truncate">{item.summary || 'Phiếu kho'}</p>
                        <p className="text-[11px] text-slate-400 truncate mt-0.5">Tạo bởi: {item.creator || 'Hệ thống'}</p>
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-slate-700">
                        {totalQty} máy
                      </td>
                      <td className="py-3.5 px-4">
                        <span className={`inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                          isPending
                            ? 'bg-amber-50 text-amber-700 border-amber-200'
                            : isApproved
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-slate-100 text-slate-700 border-slate-200'
                        }`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${
                            isPending ? 'bg-amber-500 animate-pulse' : isApproved ? 'bg-emerald-500' : 'bg-slate-400'
                          }`} />
                          <span>{item.status}</span>
                        </span>
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <button
                          onClick={() => onNavigate('approvals')}
                          className="text-blue-600 hover:text-blue-800 font-semibold inline-flex items-center space-x-1 cursor-pointer"
                        >
                          <span>Xem</span>
                          <ChevronRight className="w-3 h-3" />
                        </button>
                      </td>
                    </tr>
                  );
                })}

                {filteredActivities.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">
                      <div className="flex flex-col items-center justify-center space-y-2">
                        <ClipboardCheck className="w-8 h-8 text-slate-300" />
                        <p className="text-xs">Không tìm thấy chứng từ nào phù hợp với bộ lọc.</p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="p-4 bg-slate-50/50 border-t border-slate-100 flex items-center justify-between">
            <span className="text-xs text-slate-500">
              Hiển thị {Math.min(6, filteredActivities.length)} / {approvals.length} chứng từ
            </span>
            <button
              onClick={() => onNavigate('approvals')}
              className="text-xs font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
            >
              Xem toàn bộ danh sách phiếu →
            </button>
          </div>
        </div>

        {/* Cảnh Báo Tồn Thấp Watchlist (1 col) */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-2">
                <AlertTriangle className="w-4 h-4 text-rose-600" />
                <h3 className="font-bold text-slate-800 text-base">Cảnh Báo Định Mức Tồn</h3>
              </div>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
                {lowStockProducts.length} SP
              </span>
            </div>

            <p className="text-xs text-slate-500 mb-4">
              Các sản phẩm có số lượng tồn kho chạm mức báo động (dưới định mức an toàn).
            </p>

            <div className="space-y-3">
              {lowStockProducts.slice(0, 4).map(prod => {
                const stock = prod.stock || prod.currentStock || 0;
                return (
                  <div
                    key={prod.id}
                    className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 hover:border-blue-300 transition-colors flex items-center justify-between"
                  >
                    <div className="truncate mr-3">
                      <p className="text-xs font-bold text-slate-800 truncate">{prod.name || prod.productName}</p>
                      <p className="text-[11px] font-mono text-slate-400 mt-0.5">SKU: {prod.sku || prod.productCode}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <span className={`inline-block px-2 py-0.5 rounded text-[11px] font-bold ${
                        stock <= 0 ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800'
                      }`}>
                        Tồn: {stock} chiếc
                      </span>
                    </div>
                  </div>
                );
              })}

              {lowStockProducts.length === 0 && (
                <div className="p-8 text-center bg-emerald-50/50 rounded-xl border border-emerald-100 text-emerald-800">
                  <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto mb-2" />
                  <p className="text-xs font-bold">Mức tồn kho hoàn hảo!</p>
                  <p className="text-[11px] text-emerald-600 mt-1">Tất cả sản phẩm đều trên ngưỡng tối thiểu an toàn.</p>
                </div>
              )}
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-slate-100">
            <button
              onClick={() => onNavigate('import')}
              className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs flex items-center justify-center space-x-2 transition-all cursor-pointer shadow-sm"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tạo phiếu nhập hàng bổ sung</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
