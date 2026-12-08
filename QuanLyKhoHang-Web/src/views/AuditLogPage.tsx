import React, { useState, useMemo } from 'react';
import {
  History,
  ShieldCheck,
  Activity,
  Search,
  Filter,
  ArrowDownLeft,
  ArrowUpRight,
  RefreshCw,
  Tag,
  ChevronDown,
  ChevronUp,
  Layers,
  Sparkles,
  Calendar,
  User,
  Hash,
  LogIn,
  Globe,
} from 'lucide-react';
import { AuditLog } from '../types';
import PageBanner from '../components/PageBanner';

interface AuditLogPageProps {
  auditLogs: AuditLog[];
  showAlert: (msg: string) => void;
}

type LogCategory = 'NHAP_KHO' | 'XUAT_KHO' | 'DANG_NHAP' | 'DIEU_CHINH';

function classifyLogAction(action?: string, entityName?: string): LogCategory {
  const act = (action || '').toUpperCase();
  const ent = (entityName || '').toUpperCase();
  if (ent === 'AUTH' || act.includes('DANG_NHAP') || act.includes('LOGIN')) {
    return 'DANG_NHAP';
  }
  if (act === 'NHAP_KHO' || act.includes('NHAP_KHO') || act.includes('RECEIPT')) {
    return 'NHAP_KHO';
  }
  if (act === 'XUAT_KHO' || act.includes('XUAT_KHO') || act.includes('ISSUE')) {
    return 'XUAT_KHO';
  }
  return 'DIEU_CHINH';
}

export default function AuditLogPage({ auditLogs, showAlert }: AuditLogPageProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterAction, setFilterAction] = useState<'ALL' | 'NHAP_KHO' | 'XUAT_KHO' | 'DANG_NHAP' | 'DIEU_CHINH'>('ALL');
  const [expandedLogIds, setExpandedLogIds] = useState<Set<number | string>>(new Set());
  const [visibleCount, setVisibleCount] = useState(25);

  const toggleExpand = (id: number | string) => {
    setExpandedLogIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  // Thống kê nhanh
  const stats = useMemo(() => {
    let receiptCount = 0;
    let issueCount = 0;
    let loginCount = 0;
    let otherCount = 0;

    auditLogs.forEach((l) => {
      const category = classifyLogAction(l.action, l.entityName);
      if (category === 'NHAP_KHO') {
        receiptCount++;
      } else if (category === 'XUAT_KHO') {
        issueCount++;
      } else if (category === 'DANG_NHAP') {
        loginCount++;
      } else {
        otherCount++;
      }
    });

    return { total: auditLogs.length, receiptCount, issueCount, loginCount, otherCount };
  }, [auditLogs]);

  // Bộ lọc dữ liệu
  const filteredLogs = useMemo(() => {
    return auditLogs.filter((log) => {
      // Lọc theo loại hành động
      const category = classifyLogAction(log.action, log.entityName);
      if (filterAction !== 'ALL' && category !== filterAction) return false;

      // Tìm kiếm từ khóa
      if (!searchTerm.trim()) return true;
      const term = searchTerm.toLowerCase().trim();

      const matchUser = (log.user || log.performedBy || '').toLowerCase().includes(term);
      const matchDesc = (log.description || log.details || log.action || '').toLowerCase().includes(term);
      const matchRef = (log.referenceCode || '').toLowerCase().includes(term);
      const matchProd = (log.productName || '').toLowerCase().includes(term);
      const matchSku = (log.sku || '').toLowerCase().includes(term);
      const matchIp = (log.ipAddress || '').toLowerCase().includes(term);
      const matchSerial = Array.isArray(log.serials) && log.serials.some((s) => s.toLowerCase().includes(term));

      return matchUser || matchDesc || matchRef || matchProd || matchSku || matchIp || matchSerial;
    });
  }, [auditLogs, filterAction, searchTerm]);

  const displayedLogs = useMemo(() => {
    return filteredLogs.slice(0, visibleCount);
  }, [filteredLogs, visibleCount]);

  const handleLoadMore = () => {
    if (visibleCount >= filteredLogs.length) {
      showAlert('Đã hiển thị toàn bộ nhật ký thao tác!');
    } else {
      setVisibleCount((prev) => prev + 25);
    }
  };

  const getActionBadge = (action?: string, entityName?: string) => {
    const category = classifyLogAction(action, entityName);
    if (category === 'NHAP_KHO') {
      return {
        label: 'NHẬP KHO',
        borderColor: 'border-l-emerald-500',
        badgeBg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        icon: ArrowDownLeft,
        iconColor: 'text-emerald-600',
      };
    }
    if (category === 'XUAT_KHO') {
      return {
        label: 'XUẤT KHO',
        borderColor: 'border-l-indigo-500',
        badgeBg: 'bg-indigo-50 text-indigo-700 border-indigo-200',
        icon: ArrowUpRight,
        iconColor: 'text-indigo-600',
      };
    }
    if (category === 'DANG_NHAP') {
      return {
        label: 'ĐĂNG NHẬP',
        borderColor: 'border-l-sky-500',
        badgeBg: 'bg-sky-50 text-sky-700 border-sky-200',
        icon: LogIn,
        iconColor: 'text-sky-600',
      };
    }
    return {
      label: 'BIẾN ĐỘNG',
      borderColor: 'border-l-amber-500',
      badgeBg: 'bg-amber-50 text-amber-700 border-amber-200',
      icon: RefreshCw,
      iconColor: 'text-amber-600',
    };
  };

  return (
    <div className="space-y-6">
      {/* Hero Banner Chuyên Nghiệp */}
      <PageBanner
        badge="BẢO MẬT & GIÁM SÁT • HỆ THỐNG AUDIT TRAIL"
        badgeDotColor="bg-indigo-400"
        title="Nhật Ký Thao Tác Hệ Thống (Audit Log)"
        icon={History}
        iconGradient="from-indigo-600 via-slate-700 to-blue-600"
        stats={[
          { label: 'Tổng sự kiện', value: `${stats.total} thao tác`, icon: History, color: 'indigo' },
          { label: 'Nhập kho', value: `${stats.receiptCount} lần`, icon: ArrowDownLeft, color: 'emerald' },
          { label: 'Xuất kho', value: `${stats.issueCount} lần`, icon: ArrowUpRight, color: 'blue' },
          { label: 'Đăng nhập', value: `${stats.loginCount} lượt`, icon: LogIn, color: 'sky' },
        ]}
      />

      {/* Bộ lọc & Tìm kiếm */}
      <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 space-y-4">
        <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          {/* Thanh tìm kiếm */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tìm theo mã phiếu, sản phẩm, SKU, số serial, IP, người thao tác..."
              className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-600"
              >
                ✕
              </button>
            )}
          </div>

          {/* Tab Filter Action */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
            <button
              onClick={() => setFilterAction('ALL')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                filterAction === 'ALL'
                  ? 'bg-slate-800 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Tất cả ({stats.total})
            </button>
            <button
              onClick={() => setFilterAction('NHAP_KHO')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                filterAction === 'NHAP_KHO'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Nhập kho ({stats.receiptCount})
            </button>
            <button
              onClick={() => setFilterAction('XUAT_KHO')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                filterAction === 'XUAT_KHO'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Xuất kho ({stats.issueCount})
            </button>
            <button
              onClick={() => setFilterAction('DANG_NHAP')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                filterAction === 'DANG_NHAP'
                  ? 'bg-sky-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Đăng nhập ({stats.loginCount})
            </button>
            {stats.otherCount > 0 && (
              <button
                onClick={() => setFilterAction('DIEU_CHINH')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                  filterAction === 'DIEU_CHINH'
                    ? 'bg-amber-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                Khác ({stats.otherCount})
              </button>
            )}
          </div>
        </div>

        {/* Thông tin kết quả */}
        <div className="flex items-center justify-between text-xs text-slate-500 border-t border-slate-100 pt-3">
          <span>
            Đang hiển thị <b>{Math.min(displayedLogs.length, filteredLogs.length)}</b> / <b>{filteredLogs.length}</b> sự kiện
            {searchTerm && ` (lọc theo "${searchTerm}")`}
          </span>
          <span className="flex items-center gap-1.5 text-slate-400">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
            Dữ liệu đã tối ưu hóa, gom nhóm Serial theo phiếu
          </span>
        </div>
      </div>

      {/* Danh sách Timeline Log */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
        <div className="space-y-3">
          {displayedLogs.length === 0 ? (
            <div className="p-12 text-center text-slate-400 text-xs">
              <History className="w-10 h-10 text-slate-300 mx-auto mb-3" />
              <p className="font-semibold text-slate-600">Không tìm thấy nhật ký thao tác phù hợp</p>
              <p className="mt-1 text-slate-400">Hãy thử thay đổi từ khóa tìm kiếm hoặc bỏ chọn bộ lọc.</p>
            </div>
          ) : (
            displayedLogs.map((log) => {
              const badge = getActionBadge(log.action, log.entityName);
              const Icon = badge.icon;
              const isExpanded = expandedLogIds.has(log.id);
              const hasSerials = Array.isArray(log.serials) && log.serials.length > 0;

              return (
                <div
                  key={log.id}
                  className={`border-l-4 ${badge.borderColor} bg-slate-50/50 hover:bg-slate-50 border border-slate-100 pl-4 pr-4 py-3 rounded-xl transition-all shadow-xs`}
                >
                  {/* Dòng 1: Header (Người thao tác, loại hành động, thời gian) */}
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-2">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold border ${badge.badgeBg}`}>
                        <Icon className="w-3 h-3" />
                        {badge.label}
                      </span>

                      {log.referenceCode && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-mono font-medium bg-slate-200/80 text-slate-700">
                          <Tag className="w-2.5 h-2.5" />
                          {log.referenceCode}
                        </span>
                      )}

                      <span className="text-xs font-semibold text-slate-800 flex items-center gap-1">
                        <User className="w-3 h-3 text-slate-400" />
                        {log.user || log.performedBy || 'Hệ thống'}
                      </span>

                      {log.ipAddress && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-mono bg-slate-100 text-slate-600 border border-slate-200">
                          <Globe className="w-2.5 h-2.5 text-slate-400" />
                          IP: {log.ipAddress}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1 text-[11px] font-mono text-slate-500">
                      <Calendar className="w-3 h-3 text-slate-400" />
                      {log.time || log.performedAt}
                    </div>
                  </div>

                  {/* Dòng 2: Nội dung mô tả biến động */}
                  <div className="flex items-start justify-between gap-4 mt-1">
                    <p className="text-xs text-slate-700 leading-relaxed font-medium">
                      {log.description || log.details || log.action}
                    </p>

                    {/* Badge số lượng biến động nếu có */}
                    {typeof log.quantityChange === 'number' && (
                      <span
                        className={`text-xs font-mono font-bold px-2 py-0.5 rounded-md whitespace-nowrap ${
                          log.quantityChange > 0
                            ? 'bg-emerald-100 text-emerald-800'
                            : log.quantityChange < 0
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {log.quantityChange > 0 ? `+${log.quantityChange}` : log.quantityChange}
                      </span>
                    )}
                  </div>

                  {/* Dòng 3: Accordion danh sách số Serial/IMEI nếu có */}
                  {hasSerials && (
                    <div className="mt-2.5 pt-2 border-t border-slate-200/60">
                      <button
                        onClick={() => toggleExpand(log.id)}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 hover:text-indigo-800 transition-colors cursor-pointer"
                      >
                        <Layers className="w-3 h-3" />
                        {isExpanded
                          ? `Thu gọn (${log.serials!.length} số Serial/IMEI)`
                          : `Xem chi tiết ${log.serials!.length} số Serial/IMEI`}
                        {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                      </button>

                      {isExpanded && (
                        <div className="mt-2 p-2.5 bg-white rounded-lg border border-slate-200 shadow-inner">
                          <p className="text-[10px] text-slate-400 mb-1.5 font-medium uppercase tracking-wider">
                            Danh sách Serial / IMEI ({log.serials!.length}):
                          </p>
                          <div className="flex flex-wrap gap-1.5 max-h-48 overflow-y-auto">
                            {log.serials!.map((sn, sIdx) => (
                              <span
                                key={sIdx}
                                className="inline-flex items-center gap-1 px-2 py-0.5 bg-slate-100 hover:bg-slate-200 border border-slate-200/80 rounded font-mono text-[11px] text-slate-700 select-all"
                              >
                                <Hash className="w-2.5 h-2.5 text-slate-400" />
                                {sn}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Nút Xem thêm */}
        {filteredLogs.length > displayedLogs.length && (
          <button
            onClick={handleLoadMore}
            className="w-full mt-6 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-colors cursor-pointer flex items-center justify-center gap-1.5"
          >
            <History className="w-3.5 h-3.5" />
            Tải thêm nhật ký lịch sử ({filteredLogs.length - displayedLogs.length} sự kiện còn lại)
          </button>
        )}
      </div>
    </div>
  );
}
