import React, { useState } from 'react';
import { Check, X, Lock, ArrowUpRight, ArrowDownRight, ChevronDown, ChevronUp, Eye, Sparkles, CheckCircle2, XCircle, ClipboardCheck, Clock } from 'lucide-react';
import { Receipt } from '../types';
import PageBanner from '../components/PageBanner';

interface ApprovalsPageProps {
  approvals?: Receipt[];
  onApproval: (id: string | number, decision: string) => Promise<void> | void;
  isManager?: boolean;
  isMonthLocked?: boolean;
}

export default function ApprovalsPage({ approvals = [], onApproval, isManager = true, isMonthLocked = false }: ApprovalsPageProps) {
  const [expandedId, setExpandedId] = useState<string | number | null>(null);
  const [processingId, setProcessingId] = useState<string | number | null>(null);

  const toggleExpand = (id: string | number) => {
    setExpandedId(prev => (prev === id ? null : id));
  };

  const handleAction = async (id: string | number, decision: string) => {
    if (processingId !== null) return;
    setProcessingId(id);
    try {
      await onApproval(id, decision);
    } finally {
      setProcessingId(null);
    }
  };

  const pendingCount = approvals.filter(
    (a) =>
      a.status === 'Chờ duyệt' ||
      a.status === 'Chờ duyệt số lượng' ||
      a.status === 'Chờ nạp IMEI' ||
      a.rawStatus === 'CHO_DUYET' ||
      a.rawStatus === 'CHO_NHAP_IMEI'
  ).length;

  const approvedCount = approvals.filter(
    (a) => a.status?.includes('Đã') || a.rawStatus === 'DA_DUYET'
  ).length;

  return (
    <div className="space-y-6">
      {/* Hero Banner Chuyên Nghiệp */}
      <PageBanner
        badge="KIỂM SOÁT NGHIỆP VỤ • QUY TRÌNH PHÊ DUYỆT"
        badgeDotColor="bg-amber-400"
        title="Phê Duyệt Chứng Từ Nhập - Xuất Kho"
        icon={ClipboardCheck}
        iconGradient="from-amber-500 via-orange-500 to-amber-600"
        stats={[
          { label: 'Cần xử lý', value: `${pendingCount} phiếu`, icon: Clock, color: pendingCount > 0 ? 'amber' : 'slate' },
          { label: 'Đã hoàn tất', value: `${approvedCount} phiếu`, icon: CheckCircle2, color: 'emerald' },
          { label: 'Tổng chứng từ', value: `${approvals.length} phiếu`, icon: ClipboardCheck, color: 'blue' },
        ]}
        actions={
          <div className="flex items-center space-x-2">
            <span className={`px-3 py-1.5 rounded-xl text-xs font-bold border ${
              isManager
                ? 'bg-blue-500/20 text-blue-300 border-blue-400/30'
                : 'bg-amber-500/20 text-amber-300 border-amber-400/30'
            }`}>
              {isManager ? '✓ Quyền Quản Lý (Đầy đủ)' : '👁️ Chỉ xem (Nhân viên)'}
            </span>
          </div>
        }
      />

      {/* Cảnh báo khi tháng đang bị khóa sổ */}
      {isMonthLocked && (
        <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 flex items-center space-x-3 text-amber-900 shadow-sm">
          <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-700 flex items-center justify-center shrink-0">
            <Lock className="w-5 h-5" />
          </div>
          <div className="text-xs">
            <p className="font-bold text-sm text-amber-900">Kỳ tháng hiện tại đang ở trạng thái KHÓA SỔ (Month Locked)</p>
            <p className="text-amber-700 mt-0.5">
              Để bảo toàn số liệu kiểm toán, Quản lý kho <b>tạm thời không thể duyệt phiếu mới</b>. Vui lòng mở khóa tại mục <b>Chốt Sổ Tồn Kho</b> nếu cần xử lý phiếu.
            </p>
          </div>
        </div>
      )}

      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-5">
          <div>
            <h2 className="text-xl font-bold text-blue-700">Phê duyệt Phiếu Nhập - Xuất Kho</h2>
          </div>
          <div className="flex items-center space-x-2">
            <span className="bg-amber-50 text-amber-700 border border-amber-200 px-3 py-1.5 rounded-xl text-xs font-bold">
              ⏳ {pendingCount} phiếu cần xử lý
            </span>
          </div>
        </div>

        {!isManager && (
          <div className="mb-4 bg-amber-50 border border-amber-200 text-amber-800 p-3 rounded-xl text-xs flex items-center space-x-2.5">
            <Lock className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              <b>Chế độ xem chỉ đọc (Nhân viên kho):</b> Bạn chỉ có thể theo dõi tiến độ phiếu. Thao tác <b>Phê duyệt</b> hoặc <b>Từ chối</b> chỉ dành cho cấp <b>Quản lý kho</b>.
            </span>
          </div>
        )}

        <div className="overflow-x-auto rounded-xl border border-slate-300">
          <table className="w-full text-left text-sm border-collapse">
            <thead className="bg-slate-100 text-blue-700 text-[11px] uppercase font-bold border-b border-slate-300">
              <tr>
                <th className="px-2.5 py-3 w-10 text-center whitespace-nowrap">STT</th>
                <th className="px-3 py-3 whitespace-nowrap">Mã phiếu</th>
                <th className="px-3 py-3 whitespace-nowrap">Loại</th>
                <th className="px-3 py-3 whitespace-nowrap">Người tạo</th>
                <th className="px-3 py-3 whitespace-nowrap">Đối tác / NCC</th>
                <th className="px-2.5 py-3 whitespace-nowrap text-center">SL</th>
                <th className="px-3 py-3 whitespace-nowrap text-center">Tổng tiền</th>
                <th className="px-3 py-3 whitespace-nowrap text-center">Trạng thái</th>
                <th className="sticky right-0 z-10 bg-slate-100 px-3 py-3 whitespace-nowrap text-center border-l border-slate-300 shadow-[-4px_0_8px_-4px_rgba(15,23,42,0.08)]">
                  Thao tác
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-300">
              {approvals.map((item, idx) => {
                const isImport = item.type === 'Nhập kho' || item.receiptType === 'NHAP_KHO' || String(item.id).startsWith('#PNK');
                const isExpanded = expandedId === item.id;
                const isPending = item.status === 'Chờ duyệt số lượng' || item.status === 'Chờ duyệt' || item.rawStatus === 'CHO_DUYET';
                const isProcessing = processingId === item.id;
                const rowBg = idx % 2 === 1 ? 'bg-blue-50/90' : 'bg-white';
                const stickyBg = idx % 2 === 1 ? 'bg-blue-50' : 'bg-white';
                const items = item.items || item.details || [];
                const formatCurrency = (val: number) =>
                  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val);

                // Tính toán chính xác quy mô hàng hóa
                const totalQty = items.length > 0
                  ? items.reduce((s, it: any) => s + (Number(it.qty || it.quantity) || it.imeis?.length || 1), 0)
                  : (item.totalQuantity || 0);
                const itemCount = items.length;

                return (
                  <React.Fragment key={String(item.id)}>
                    <tr className={`group ${rowBg} hover:bg-blue-100/70 transition-colors`}>
                      <td className="px-2.5 py-3 text-center text-xs text-slate-400 font-mono font-medium">
                        {idx + 1}
                      </td>
                      <td className="px-3 py-3 font-mono font-bold text-xs sm:text-sm text-blue-600 whitespace-nowrap">
                        <div className="flex items-center space-x-1">
                          <span>{item.code || String(item.id)}</span>
                          {items.length > 0 && (
                            <button
                              onClick={() => toggleExpand(item.id)}
                              title="Xem chi tiết hàng hóa"
                              className="text-xs text-slate-400 hover:text-blue-600 p-1 rounded-md hover:bg-blue-50 transition cursor-pointer"
                            >
                              {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center space-x-1 px-2 py-0.5 rounded-lg text-xs font-bold border ${
                            isImport
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-blue-50 text-blue-700 border-blue-200'
                          }`}
                        >
                          {isImport ? (
                            <>
                              <ArrowDownRight className="w-3.5 h-3.5" />
                              <span>Nhập kho</span>
                            </>
                          ) : (
                            <>
                              <ArrowUpRight className="w-3.5 h-3.5" />
                              <span>Xuất kho</span>
                            </>
                          )}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-xs text-slate-700 font-medium whitespace-nowrap max-w-[125px] truncate" title={item.creator || item.createdByName}>
                        {item.creator || item.createdByName}
                      </td>
                      <td className="px-3 py-3 text-xs font-semibold text-slate-800 whitespace-nowrap max-w-[160px] truncate" title={item.supplierName || (isImport ? 'Kho trung tâm' : 'Khách hàng / Showroom')}>
                        {item.supplierName || (isImport ? 'Kho trung tâm' : 'Khách hàng / Showroom')}
                      </td>
                      <td className="px-2.5 py-3 text-center whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => toggleExpand(item.id)}
                          title="Bấm để xem danh sách chi tiết các mặt hàng"
                          className="inline-flex flex-col items-center hover:bg-blue-50 px-2 py-0.5 rounded-lg transition cursor-pointer"
                        >
                          <span className="inline-flex items-center px-2 py-0.5 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                            {totalQty} chiếc
                          </span>
                          {itemCount > 0 && (
                            <span className="text-[11px] text-slate-400 mt-0.5">
                              {itemCount} sản phẩm
                            </span>
                          )}
                        </button>
                      </td>
                      <td className="px-3 py-3 text-right font-mono font-bold text-xs sm:text-sm text-emerald-700 whitespace-nowrap">
                        {formatCurrency(item.totalAmount || 0)}
                      </td>
                      <td className="px-3 py-3 text-center whitespace-nowrap">
                        <span
                          title={
                            item.approvedBy
                              ? `Phê duyệt bởi: ${item.approvedBy} (${item.approvedAt || 'vừa xong'})`
                              : (item as any).stage1ApprovedBy
                              ? `Duyệt số lượng bởi: ${(item as any).stage1ApprovedBy}`
                              : undefined
                          }
                          className={`inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-lg text-xs font-bold border whitespace-nowrap ${
                            item.status === 'Chờ duyệt số lượng' || item.status === 'Chờ duyệt' || item.rawStatus === 'CHO_DUYET'
                              ? 'bg-amber-50 text-amber-700 border-amber-200'
                              : item.status === 'Chờ nạp IMEI' || item.rawStatus === 'CHO_NHAP_IMEI'
                              ? 'bg-blue-50 text-blue-700 border-blue-200'
                              : item.status === 'Chờ duyệt IMEI'
                              ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                              : item.status === 'Đã nhập kho' || item.status === 'Đã duyệt' || item.status === 'Đã xuất kho' || item.rawStatus === 'DA_DUYET'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-rose-50 text-rose-700 border-rose-200'
                          }`}
                        >
                          {(item.status === 'Chờ duyệt số lượng' || item.status === 'Chờ duyệt' || item.rawStatus === 'CHO_DUYET') && (
                            <>
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                              <span>Chờ duyệt</span>
                            </>
                          )}
                          {(item.status === 'Chờ nạp IMEI' || item.rawStatus === 'CHO_NHAP_IMEI') && (
                            <>
                              <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse" />
                              <span>Chờ nạp IMEI</span>
                            </>
                          )}
                          {item.status === 'Chờ duyệt IMEI' && (
                            <>
                              <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-pulse" />
                              <span>Chờ duyệt IMEI</span>
                            </>
                          )}
                          {(item.status === 'Đã nhập kho' || item.status === 'Đã duyệt' || item.status === 'Đã xuất kho' || item.rawStatus === 'DA_DUYET') && (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                              <span>{item.status === 'Đã xuất kho' || item.type === 'Xuất kho' ? 'Đã xuất kho' : 'Đã nhập kho'}</span>
                            </>
                          )}
                          {(item.status === 'Từ chối' || item.rawStatus === 'TU_CHOI') && (
                            <>
                              <XCircle className="w-3.5 h-3.5 text-rose-600" />
                              <span>Từ chối</span>
                            </>
                          )}
                        </span>
                      </td>
                      <td className={`sticky right-0 z-10 ${stickyBg} group-hover:bg-blue-100/90 px-3 py-3 text-right whitespace-nowrap border-l border-slate-200 shadow-[-4px_0_8px_-4px_rgba(15,23,42,0.08)] transition-colors`}>
                        {isManager ? (
                          isPending ? (
                            <div className="inline-flex items-center justify-end space-x-1.5">
                              {/* Nút Duyệt phiếu */}
                              <button
                                type="button"
                                onClick={() => handleAction(item.id, 'Đã duyệt')}
                                disabled={isMonthLocked || isProcessing}
                                title={
                                  isMonthLocked
                                    ? 'Mở khóa sổ tháng để phê duyệt'
                                    : item.type === 'Xuất kho'
                                    ? 'Phê duyệt phiếu xuất kho'
                                    : 'Phê duyệt phiếu nhập kho'
                                }
                                className={`h-8 px-2.5 rounded-xl flex items-center space-x-1 text-xs font-bold transition-all cursor-pointer shadow-sm active:scale-95 disabled:opacity-60 ${
                                  isMonthLocked
                                    ? 'bg-slate-200 text-slate-400 cursor-not-allowed shadow-none'
                                    : item.type === 'Xuất kho'
                                    ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-600/30'
                                    : 'bg-blue-600 hover:bg-blue-500 text-white shadow-blue-600/30'
                                }`}
                              >
                                <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                                <span>{isProcessing ? 'Đang xử lý...' : 'Duyệt'}</span>
                              </button>

                              {/* Nút Từ chối phiếu */}
                              <button
                                type="button"
                                onClick={() => handleAction(item.id, 'Từ chối')}
                                disabled={isMonthLocked || isProcessing}
                                title={isMonthLocked ? 'Mở khóa sổ tháng để từ chối' : 'Từ chối phiếu'}
                                className="w-8 h-8 rounded-xl flex items-center justify-center bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200 hover:border-rose-600 transition-all cursor-pointer shadow-sm active:scale-95 disabled:opacity-50"
                              >
                                <X className="w-4 h-4 stroke-[2.5]" />
                              </button>
                            </div>
                          ) : (item.status === 'Chờ nạp IMEI' || item.rawStatus === 'CHO_NHAP_IMEI') ? (
                            <span className="text-[11px] text-blue-700 font-semibold bg-blue-50 px-2 py-1 rounded-lg border border-blue-200">
                              Chờ NV nạp mã
                            </span>
                          ) : (
                            <span className="text-xs text-slate-400 font-medium italic">
                              {item.status === 'Từ chối' || item.rawStatus === 'TU_CHOI'
                                ? '✕ Đã đóng phiếu'
                                : item.status === 'Đã xuất kho' || (item.rawStatus === 'DA_DUYET' && item.type === 'Xuất kho')
                                ? '✓ Đã xuất kho'
                                : item.status === 'Đã nhập kho' || item.status === 'Đã duyệt' || item.rawStatus === 'DA_DUYET'
                                ? '✓ Đã nhập kho'
                                : '✕ Đã đóng phiếu'}
                            </span>
                          )
                        ) : (
                          <span className="text-xs text-slate-400 italic bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200">
                            Chỉ Quản lý duyệt
                          </span>
                        )}
                      </td>
                    </tr>

                    {/* Vùng mở rộng xem chi tiết các mặt hàng thuộc phiếu */}
                    {isExpanded && items.length > 0 && (
                      <tr className="bg-slate-50/70">
                        <td colSpan={9} className="p-4 pl-10 border-b border-slate-200">
                          <div className="bg-white rounded-xl p-3.5 border border-slate-200 space-y-2.5">
                            <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2 border-b border-slate-100 pb-2 text-xs">
                              <p className="font-bold text-slate-700 flex items-center space-x-1.5">
                                <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                                <span>Chi tiết hàng hóa phiếu {item.code || item.id}:</span>
                              </p>
                              <div className="flex flex-wrap items-center gap-3 text-slate-500">
                                <span>Thời gian: <b>{item.receiptDate ? item.receiptDate : item.createdAt || 'Hôm nay'}</b></span>
                                {item.supplierName && <span>NCC: <b>{item.supplierName}</b></span>}
                                {item.warehouseLocation && <span>Nơi nhận: <b>{item.warehouseLocation}</b></span>}
                                {item.totalAmount ? (
                                  <span>Tổng tiền: <b className="text-emerald-700 font-mono">{formatCurrency(item.totalAmount)}</b></span>
                                ) : null}
                              </div>
                            </div>
                            <div className="space-y-2 text-xs">
                              {items.map((it: any, idx: number) => (
                                <div key={idx} className="bg-slate-50 p-2.5 rounded-lg border border-slate-200 flex flex-col sm:flex-row justify-between sm:items-center gap-2">
                                  <div>
                                    <span className="font-bold text-slate-800">{it.name || it.productName || it.sku}</span>
                                    <span className="text-slate-400 font-mono ml-2">({it.sku || it.productCode})</span>
                                    <span className="ml-3 font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                                      SL: {it.qty || it.quantity || it.imeis?.length || 1} chiếc
                                    </span>
                                    {it.unitPrice ? (
                                      <span className="ml-2 text-slate-500 font-mono">
                                        &times; {formatCurrency(it.unitPrice)} = <b className="text-emerald-800">{formatCurrency((Number(it.qty || it.quantity) || 1) * it.unitPrice)}</b>
                                      </span>
                                    ) : null}
                                  </div>
                                  {(it.imeis || it.imeiSerials) && (it.imeis || it.imeiSerials).length > 0 && (
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <span className="text-slate-500 text-[11px]">Mã Serial/IMEI:</span>
                                      {(it.imeis || it.imeiSerials).map((code: string) => (
                                        <span key={code} className="font-mono text-[11px] font-bold bg-white text-blue-700 border border-blue-200 px-2 py-0.5 rounded shadow-sm">
                                          {code}
                                        </span>
                                      ))}
                                    </div>
                                  )}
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
              {approvals.length === 0 && (
                <tr>
                  <td colSpan={9} className="p-8 text-center text-slate-400 text-xs">
                    Hiện chưa có phiếu nhập/xuất nào được tạo.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
