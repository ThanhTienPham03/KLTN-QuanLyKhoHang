import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  Bell,
  ClipboardCheck,
  CheckCircle2,
  ArrowUpRight,
  ArrowDownRight,
  Clock,
  X,
  ExternalLink,
  RefreshCw,
  Check,
  AlertTriangle,
  Building2,
  User,
  Boxes,
} from 'lucide-react';
import { Receipt } from '../types';
import { useApp } from '../context/AppContext';

interface NotificationBellProps {
  approvals: Receipt[];
  onNavigate: (tab: string) => void;
  onApproval?: (id: string | number, decision: string) => Promise<void> | void;
  isManager?: boolean;
}

export default function NotificationBell({
  approvals = [],
  onNavigate,
  onApproval,
  isManager = true,
}: NotificationBellProps) {
  const { refreshData } = useApp();
  const [isOpen, setIsOpen] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [approvingId, setApprovingId] = useState<string | number | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Lọc ra các chứng từ đang cần phê duyệt / xử lý
  const pendingApprovals = useMemo(() => {
    return approvals.filter(
      (a) =>
        a.status === 'Chờ duyệt' ||
        a.status === 'Chờ duyệt số lượng' ||
        a.status === 'Chờ nạp IMEI' ||
        a.rawStatus === 'CHO_DUYET' ||
        a.rawStatus === 'CHO_NHAP_IMEI'
    );
  }, [approvals]);

  const count = pendingApprovals.length;

  // Đóng dropdown khi click bên ngoài hoặc nhấn phím ESC
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  // Làm mới dữ liệu từ server
  const handleRefresh = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsRefreshing(true);
    try {
      if (refreshData) await refreshData();
    } finally {
      setIsRefreshing(false);
    }
  };

  // Duyệt nhanh chứng từ trực tiếp ngay trong menu thông báo
  const handleQuickApprove = async (ticket: Receipt, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!onApproval) return;
    setApprovingId(ticket.id);
    try {
      const decision = ticket.type === 'Nhập kho' ? 'Duyệt kế hoạch' : 'Đã duyệt';
      await onApproval(ticket.id, decision);
    } finally {
      setApprovingId(null);
    }
  };

  // Xem chi tiết và chuyển tới trang duyệt
  const handleGoToApprovals = () => {
    setIsOpen(false);
    onNavigate('approvals');
  };

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Nút Chuông Thông Báo */}
      <button
        id="btn-notification-bell"
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`relative p-2 rounded-xl transition-all cursor-pointer ${
          isOpen
            ? 'bg-blue-50 text-blue-600 ring-2 ring-blue-200'
            : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100'
        }`}
        title={isOpen ? undefined : (count > 0 ? `Có ${count} chứng từ chờ duyệt` : 'Thông báo chứng từ')}
        aria-label="Thông báo chứng từ chờ duyệt"
      >
        <Bell className={`w-5 h-5 transition-transform ${count > 0 ? 'animate-[wiggle_1s_ease-in-out_infinite]' : ''}`} />

        {/* Huy hiệu số lượng chứng từ chờ duyệt */}
        {count > 0 && (
          <>
            <span className="absolute -top-1 -right-1 min-w-[19px] h-[19px] px-1 bg-rose-500 text-white text-[10px] font-black rounded-full flex items-center justify-center ring-2 ring-white shadow-sm">
              {count > 99 ? '99+' : count}
            </span>
            <span className="absolute -top-1 -right-1 w-[19px] h-[19px] bg-rose-400 rounded-full animate-ping pointer-events-none opacity-40" />
          </>
        )}
      </button>

      {/* Popover Danh Sách Chứng Từ Chờ Duyệt */}
      {isOpen && (
        <div className="absolute right-0 top-full mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-2xl border border-slate-200/90 z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-150 origin-top-right">
          {/* Header Thông báo */}
          <div className="px-4 py-3 bg-gradient-to-r from-slate-900 to-slate-800 text-white flex items-center justify-between">
            <div className="flex items-center space-x-2.5">
              <div className="w-8 h-8 rounded-xl bg-blue-500/20 border border-blue-400/30 flex items-center justify-center text-blue-400">
                <ClipboardCheck className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-xs font-bold tracking-tight">Chứng từ chờ duyệt</h3>
                <p className="text-[10px] text-slate-300">
                  {count > 0 ? `${count} chứng từ cần xử lý` : 'Đã duyệt tất cả'}
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-1">
              <button
                type="button"
                onClick={handleRefresh}
                disabled={isRefreshing}
                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-700/60 transition cursor-pointer"
                title="Làm mới danh sách"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-blue-400' : ''}`} />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-700/60 transition cursor-pointer"
                title="Đóng"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Danh Sách Chứng Từ */}
          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 bg-slate-50/50">
            {count === 0 ? (
              <div className="p-8 text-center bg-white">
                <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-3 shadow-inner">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <h4 className="text-xs font-bold text-slate-800 mb-1">
                  Không có chứng từ tồn đọng
                </h4>
                <p className="text-[11px] text-slate-500 leading-relaxed max-w-[240px] mx-auto">
                  Tất cả các phiếu xuất / nhập kho đã được phê duyệt và điều phối hoàn tất.
                </p>
              </div>
            ) : (
              pendingApprovals.map((ticket) => {
                const isImport = ticket.type === 'Nhập kho' || String(ticket.code || '').startsWith('PN') || String(ticket.id).startsWith('#PNK');
                const isWaitingImei = ticket.status === 'Chờ nạp IMEI' || ticket.rawStatus === 'CHO_NHAP_IMEI';

                return (
                  <div
                    key={ticket.id}
                    onClick={handleGoToApprovals}
                    className="p-3.5 bg-white hover:bg-blue-50/50 transition cursor-pointer group"
                  >
                    {/* Hàng 1: Mã phiếu + Loại + Trạng thái */}
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center space-x-1.5">
                        <span
                          className={`inline-flex items-center space-x-1 text-[10px] font-bold px-2 py-0.5 rounded-md border ${
                            isImport
                              ? 'bg-blue-50 text-blue-700 border-blue-200'
                              : 'bg-purple-50 text-purple-700 border-purple-200'
                          }`}
                        >
                          {isImport ? (
                            <ArrowDownRight className="w-3 h-3 text-blue-600" />
                          ) : (
                            <ArrowUpRight className="w-3 h-3 text-purple-600" />
                          )}
                          <span>{isImport ? 'Nhập kho' : 'Xuất kho'}</span>
                        </span>
                        <span className="text-xs font-mono font-bold text-slate-800 group-hover:text-blue-600 transition">
                          {ticket.code || ticket.id}
                        </span>
                      </div>

                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                          isWaitingImei
                            ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                            : 'bg-amber-50 text-amber-700 border-amber-200'
                        }`}
                      >
                        {ticket.status}
                      </span>
                    </div>

                    {/* Hàng 2: Đối tác & Người lập */}
                    <div className="text-[11px] text-slate-600 space-y-0.5 mb-2">
                      {(ticket.supplierName || ticket.warehouseLocation) && (
                        <div className="flex items-center space-x-1.5 text-slate-700 font-medium truncate">
                          <Building2 className="w-3 h-3 text-slate-400 shrink-0" />
                          <span className="truncate">
                            {ticket.supplierName || ticket.warehouseLocation}
                          </span>
                        </div>
                      )}
                      <div className="flex items-center justify-between text-[10px] text-slate-400">
                        <div className="flex items-center space-x-1">
                          <User className="w-3 h-3 text-slate-400" />
                          <span>{ticket.creator || 'Nhân viên'}</span>
                        </div>
                        {ticket.receiptDate && <span>{ticket.receiptDate}</span>}
                      </div>
                    </div>

                    {/* Hàng 3: Tóm tắt & Nút hành động */}
                    <div className="flex items-center justify-between pt-1 border-t border-slate-100">
                      <div className="flex items-center space-x-1 text-[11px] font-bold text-slate-700">
                        <Boxes className="w-3.5 h-3.5 text-slate-400" />
                        <span>{ticket.summary || `${ticket.totalQuantity || 0} chiếc`}</span>
                      </div>

                      <div className="flex items-center space-x-1.5">
                        {isManager && !isWaitingImei && onApproval && (
                          <button
                            type="button"
                            onClick={(e) => handleQuickApprove(ticket, e)}
                            disabled={approvingId === ticket.id}
                            className="px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold rounded-lg shadow-sm transition flex items-center space-x-1 cursor-pointer disabled:opacity-60"
                            title="Duyệt nhanh"
                          >
                            <Check className="w-3 h-3" />
                            <span>{approvingId === ticket.id ? 'Đang duyệt...' : 'Duyệt nhanh'}</span>
                          </button>
                        )}

                        <span className="text-[11px] font-semibold text-blue-600 group-hover:translate-x-0.5 transition flex items-center space-x-0.5">
                          <span>Chi tiết</span>
                          <ExternalLink className="w-3 h-3" />
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer Popover */}
          <div className="p-2.5 bg-slate-50 border-t border-slate-200/80 flex items-center justify-between">
            <span className="text-[10px] text-slate-500 font-medium">
              TechWMS • Phê duyệt 2 cấp
            </span>
            <button
              type="button"
              onClick={handleGoToApprovals}
              className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition flex items-center space-x-1 shadow-sm cursor-pointer active:scale-95"
            >
              <span>Xem tất cả ({count})</span>
              <ExternalLink className="w-3 h-3" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
