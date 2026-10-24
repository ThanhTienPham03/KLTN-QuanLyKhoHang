import React, { useState } from 'react';
import { Check, X, Lock, ArrowUpRight, ArrowDownRight, ChevronDown, ChevronUp, Eye, Sparkles, CheckCircle2, XCircle } from 'lucide-react';

export default function ApprovalsPage({ approvals = [], onApproval, isManager = true, isMonthLocked = false }) {
  const [expandedId, setExpandedId] = useState(null);

  const toggleExpand = (id) => {
    setExpandedId(prev => (prev === id ? null : id));
  };

  const pendingCount = approvals.filter(
    (a) =>
      a.status === 'Chờ duyệt' ||
      a.status === 'Chờ duyệt số lượng' ||
      a.status === 'Chờ duyệt IMEI'
  ).length;

  return (
    <div className="space-y-6">
      {/* Cảnh báo khi tháng đang bị khóa sổ */}
      {isMonthLocked && (
        <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 flex items-center space-x-3 text-amber-900 shadow-sm">
          <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-700 flex items-center justify-center shrink-0">
            <Lock className="w-5 h-5" />
          </div>
          <div className="text-xs">
            <p className="font-bold text-sm text-amber-900">Kỳ tháng 10/2026 đang ở trạng thái KHÓA SỔ (Month Locked)</p>
            <p className="text-amber-700 mt-0.5">
              Để bảo toàn số liệu kiểm toán, Quản lý kho <b>tạm thời không thể duyệt phiếu mới</b>. Vui lòng mở khóa tại mục <b>Chốt Sổ Tồn Kho</b> nếu cần xử lý phiếu.
            </p>
          </div>
        </div>
      )}

      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-6">
          <div>
            <h2 className="text-xl font-bold text-slate-800">Phê duyệt Phiếu Nhập - Xuất Kho</h2>
            <p className="text-xs text-slate-500 mt-1">
              Luồng nhập kho: <span className="font-semibold text-slate-700">1. Tạo phiếu</span> &rarr; <span className="font-semibold text-blue-600">2. QL duyệt SL</span> &rarr; <span className="font-semibold text-purple-600">3. NV nạp IMEI</span> &rarr; <span className="font-semibold text-emerald-600">4. QL duyệt lại</span> &rarr; <span className="font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">5. Tồn kho TĂNG (+)</span>
            </p>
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

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase font-semibold">
              <tr>
                <th className="p-3.5">Mã phiếu &amp; Thời gian</th>
                <th className="p-3.5">Loại &amp; Tác động</th>
                <th className="p-3.5">Người tạo</th>
                <th className="p-3.5">Quy mô hàng hóa</th>
                <th className="p-3.5">Trạng thái</th>
                <th className="p-3.5 text-right">Hành động phê duyệt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {approvals.map((item) => {
                const isImport = item.type === 'Nhập kho';
                const isExpanded = expandedId === item.id;

                return (
                  <React.Fragment key={item.id}>
                    <tr className="hover:bg-slate-50/80 transition-colors">
                      <td className="p-3.5">
                        <div className="flex items-center space-x-2">
                          <span className="font-mono font-bold text-blue-600">{item.id}</span>
                          {item.items && item.items.length > 0 && (
                            <button
                              onClick={() => toggleExpand(item.id)}
                              title="Xem chi tiết IMEI"
                              className="text-xs text-slate-400 hover:text-blue-600 p-1 rounded-md hover:bg-blue-50 transition cursor-pointer"
                            >
                              {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                            </button>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-400 mt-0.5">{item.createdAt || '24/10/2026'}</p>
                      </td>
                      <td className="p-3.5">
                        <span
                          className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg text-xs font-bold border ${
                            isImport
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-blue-50 text-blue-700 border-blue-200'
                          }`}
                        >
                          {isImport ? (
                            <>
                              <ArrowUpRight className="w-3.5 h-3.5" />
                              <span>Nhập kho (+ Tồn)</span>
                            </>
                          ) : (
                            <>
                              <ArrowDownRight className="w-3.5 h-3.5" />
                              <span>Xuất kho (- Tồn)</span>
                            </>
                          )}
                        </span>
                      </td>
                      <td className="p-3.5 text-xs text-slate-700 font-medium">{item.creator}</td>
                      <td className="p-3.5">
                        <p className="font-semibold text-slate-800 text-xs">{item.summary}</p>
                        {item.items && item.items.length > 0 && (
                          <button
                            onClick={() => toggleExpand(item.id)}
                            className="text-[11px] text-blue-600 hover:underline flex items-center space-x-1 mt-0.5 cursor-pointer"
                          >
                            <Eye className="w-3 h-3" />
                            <span>
                              {isExpanded
                                ? 'Thu gọn'
                                : `Xem chi tiết (${item.items.reduce((s, it) => s + (Number(it.qty) || it.imeis?.length || 1), 0)} chiếc)`}
                            </span>
                          </button>
                        )}
                      </td>
                      <td className="p-3.5">
                        <span
                          className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-xs font-semibold ${
                            item.status === 'Chờ duyệt số lượng' || item.status === 'Chờ duyệt'
                              ? 'bg-amber-50 text-amber-700 border border-amber-200'
                              : item.status === 'Chờ nạp IMEI'
                              ? 'bg-blue-50 text-blue-700 border border-blue-200'
                              : item.status === 'Chờ duyệt IMEI'
                              ? 'bg-indigo-50 text-indigo-700 border border-indigo-200 font-bold'
                              : item.status === 'Đã nhập kho' || item.status === 'Đã duyệt' || item.status === 'Đã xuất kho'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-rose-50 text-rose-700 border border-rose-200'
                          }`}
                        >
                          {(item.status === 'Chờ duyệt số lượng' || item.status === 'Chờ duyệt') && <span>⏳ 1. Chờ duyệt SL</span>}
                          {item.status === 'Chờ nạp IMEI' && <span>📲 2. Chờ nạp IMEI</span>}
                          {item.status === 'Chờ duyệt IMEI' && <span>🔍 3. Chờ QL duyệt lại</span>}
                          {(item.status === 'Đã nhập kho' || item.status === 'Đã duyệt' || item.status === 'Đã xuất kho') && (
                            <>
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                              <span>{item.status === 'Đã xuất kho' ? 'Đã xuất kho' : 'Đã nhập kho'}</span>
                            </>
                          )}
                          {item.status === 'Từ chối' && (
                            <>
                              <XCircle className="w-3 h-3 text-rose-600" />
                              <span>Từ chối</span>
                            </>
                          )}
                        </span>
                        {item.approvedBy && (
                          <p className="text-[10px] text-slate-400 mt-0.5">
                            Bởi: {item.approvedBy} ({item.approvedAt || 'vừa xong'})
                          </p>
                        )}
                        {item.stage1ApprovedBy && item.status === 'Chờ nạp IMEI' && (
                          <p className="text-[10px] text-slate-400 mt-0.5">
                            Duyệt SL bởi: {item.stage1ApprovedBy}
                          </p>
                        )}
                      </td>
                      <td className="p-3.5 text-right space-x-2">
                        {isManager ? (
                          (item.status === 'Chờ duyệt số lượng' || item.status === 'Chờ duyệt') ? (
                            <>
                              <button
                                onClick={() => onApproval(item.id, 'Đã duyệt')}
                                disabled={isMonthLocked}
                                title={isMonthLocked ? 'Mở khóa sổ tháng để phê duyệt' : 'Duyệt số lượng để chuyển sang bước nhân viên nạp IMEI (Tồn kho chưa tăng)'}
                                className={`px-3 py-1.5 text-white rounded-xl text-xs font-semibold shadow-md inline-flex items-center cursor-pointer transition-all ${
                                  isMonthLocked
                                    ? 'bg-slate-300 text-slate-500 cursor-not-allowed shadow-none'
                                    : 'bg-blue-600 hover:bg-blue-700 shadow-blue-600/20'
                                }`}
                              >
                                <Check className="w-3.5 h-3.5 mr-1" /> Duyệt số lượng (B1)
                              </button>
                              <button
                                onClick={() => onApproval(item.id, 'Từ chối')}
                                className="px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-semibold inline-flex items-center cursor-pointer transition-all"
                              >
                                <X className="w-3.5 h-3.5 mr-1" /> Từ chối
                              </button>
                            </>
                          ) : item.status === 'Chờ nạp IMEI' ? (
                            <span className="text-xs text-blue-700 font-semibold bg-blue-50 px-2.5 py-1 rounded-lg border border-blue-200">
                              Chờ NV nạp mã IMEI
                            </span>
                          ) : item.status === 'Chờ duyệt IMEI' ? (
                            <>
                              <button
                                onClick={() => onApproval(item.id, 'Đã duyệt')}
                                disabled={isMonthLocked}
                                title={isMonthLocked ? 'Mở khóa sổ tháng để phê duyệt' : 'Duyệt lại mã IMEI & TĂNG TỒN KHO'}
                                className={`px-3 py-1.5 text-white rounded-xl text-xs font-bold shadow-md inline-flex items-center cursor-pointer transition-all ${
                                  isMonthLocked
                                    ? 'bg-slate-300 text-slate-500 cursor-not-allowed shadow-none'
                                    : 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/20'
                                }`}
                              >
                                <Check className="w-3.5 h-3.5 mr-1" /> Duyệt lại &amp; Tăng tồn (B2)
                              </button>
                              <button
                                onClick={() => onApproval(item.id, 'Từ chối')}
                                className="px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-semibold inline-flex items-center cursor-pointer transition-all"
                              >
                                <X className="w-3.5 h-3.5 mr-1" /> Từ chối
                              </button>
                            </>
                          ) : (
                            <span className="text-xs text-slate-400 font-medium italic">
                              {item.status === 'Đã nhập kho' || item.status === 'Đã duyệt'
                                ? '✓ Đã nhập kho (Tồn tăng)'
                                : item.status === 'Đã xuất kho'
                                ? '✓ Đã xuất kho'
                                : '✕ Đã đóng phiếu'}
                            </span>
                          )
                        ) : (
                          <span className="text-xs text-slate-400 italic bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200">
                            Chỉ Quản lý duyệt
                          </span>
                        )}
                      </td>
                    </tr>

                    {/* Vùng mở rộng xem chi tiết các mặt hàng thuộc phiếu */}
                    {isExpanded && item.items && item.items.length > 0 && (
                      <tr className="bg-slate-50/70">
                        <td colSpan={6} className="p-4 pl-10 border-b border-slate-200">
                          <div className="bg-white rounded-xl p-3 border border-slate-200 space-y-2">
                            <p className="text-xs font-bold text-slate-700 flex items-center space-x-1.5">
                              <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                              <span>Danh sách mặt hàng &amp; số lượng phê duyệt:</span>
                            </p>
                            <div className="space-y-2 text-xs">
                              {item.items.map((it, idx) => (
                                <div key={idx} className="bg-slate-50 p-2.5 rounded-lg border border-slate-200 flex flex-col sm:flex-row justify-between sm:items-center gap-2">
                                  <div>
                                    <span className="font-bold text-slate-800">{it.name || it.sku}</span>
                                    <span className="text-slate-400 font-mono ml-2">({it.sku})</span>
                                    <span className="ml-3 font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                                      SL: {it.qty || it.imeis?.length || 1} chiếc
                                    </span>
                                  </div>
                                  {it.imeis && it.imeis.length > 0 && (
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <span className="text-slate-500 text-[11px]">Mã IMEI/Serial:</span>
                                      {it.imeis.map((code) => (
                                        <span key={code} className="font-mono text-[11px] font-bold bg-white text-blue-700 border border-blue-200 px-2 py-0.5 rounded shadow-2xs">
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
                  <td colSpan={6} className="p-8 text-center text-slate-400 text-xs">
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
