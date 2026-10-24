import React, { useState } from 'react';
import { FileText, Save, Keyboard, Lock, AlertTriangle, ArrowUpRight, ArrowDownRight } from 'lucide-react';

export default function InventoryPage({
  receiptType,
  setReceiptType,
  suppliers = [],
  devices = [],
  products = [],
  showAlert,
  goTo,
  onSaveReceipt,
  isMonthLocked = false
}) {
  const [selectedSupplier, setSelectedSupplier] = useState(
    suppliers[0]?.name || 'Công ty TNHH Apple Việt Nam'
  );

  const handleSaveAndSubmit = () => {
    if (isMonthLocked) {
      if (showAlert) showAlert('Kỳ tháng hiện tại đang bị KHÓA SỔ! Vui lòng mở khóa sổ trước khi tạo phiếu mới.');
      return;
    }
    if (devices.length === 0) {
      if (showAlert) showAlert('Chưa có thiết bị nào trong phiếu. Hãy sang trang "Quản lý IMEI" để thêm máy trước khi gửi duyệt!');
      return;
    }
    if (onSaveReceipt) {
      onSaveReceipt({
        type: receiptType,
        supplierName: selectedSupplier
      });
    } else if (showAlert) {
      showAlert('Đã lưu phiếu và gửi chờ Quản lý kho phê duyệt!');
    }
  };

  return (
    <div className="space-y-6">
      {/* Cảnh báo khi tháng đang bị khóa sổ */}
      {isMonthLocked && (
        <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 flex items-center space-x-3 text-amber-900 shadow-sm">
          <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-700 flex items-center justify-center shrink-0">
            <Lock className="w-5 h-5" />
          </div>
          <div className="text-xs">
            <p className="font-bold text-sm text-amber-900">Kỳ tháng hiện tại đang ở trạng thái KHÓA SỔ (Month Locked)</p>
            <p className="text-amber-700 mt-0.5">
              Hệ thống tạm ngưng tiếp nhận và xử lý phiếu mới để bảo toàn số liệu kế toán. Cần mở khóa sổ tại mục <b>Chốt Sổ Tồn Kho</b> để tạo phiếu.
            </p>
          </div>
        </div>
      )}

      {/* Header thanh công cụ */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Lập Phiếu Nhập / Xuất Kho</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Nhân viên tạo phiếu &rarr; Gửi chờ Quản lý duyệt &rarr; Tồn kho &amp; trạng thái IMEI tự động cập nhật.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            onClick={() => showAlert && showAlert('Đã xuất file PDF phiếu kho thành công!')}
            className="px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold rounded-xl text-xs border border-rose-200 transition-all flex items-center space-x-1.5 cursor-pointer"
          >
            <FileText className="w-4 h-4" />
            <span>Xuất PDF</span>
          </button>
          <button
            onClick={handleSaveAndSubmit}
            disabled={isMonthLocked}
            className={`px-4 py-2 font-semibold rounded-xl text-xs transition-all flex items-center space-x-1.5 shadow-md cursor-pointer ${
              isMonthLocked
                ? 'bg-slate-200 text-slate-400 cursor-not-allowed shadow-none'
                : 'bg-blue-600 hover:bg-blue-700 text-white shadow-blue-600/20'
            }`}
          >
            <Save className="w-4 h-4" />
            <span>Lưu &amp; Gửi Quản lý duyệt</span>
          </button>
        </div>
      </div>

      {/* Thông tin nghiệp vụ phiếu */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
        <h3 className="font-bold text-slate-800 mb-4 text-xs uppercase tracking-wider flex items-center justify-between">
          <span>Thông tin nghiệp vụ phiếu</span>
          <span className="text-[11px] font-semibold px-2.5 py-1 rounded-lg border flex items-center space-x-1 ${receiptType === 'import' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-blue-50 text-blue-700 border-blue-200'}">
            {receiptType === 'import' ? (
              <>
                <ArrowUpRight className="w-3.5 h-3.5 text-emerald-600" />
                <span>Quy trình: [Nhập] NCC &rarr; Duyệt &rarr; Tồn kho TĂNG</span>
              </>
            ) : (
              <>
                <ArrowDownRight className="w-3.5 h-3.5 text-blue-600" />
                <span>Quy trình: [Xuất] Khách &rarr; Duyệt &rarr; Tồn kho GIẢM</span>
              </>
            )}
          </span>
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <div>
            <label className="block text-slate-600 mb-1 text-xs font-bold">Loại phiếu yêu cầu *</label>
            <select
              value={receiptType}
              onChange={(e) => setReceiptType(e.target.value)}
              className="w-full border border-slate-200 bg-slate-50 rounded-xl p-3 font-semibold text-blue-700 outline-none focus:border-blue-500 cursor-pointer"
            >
              <option value="import">📥 Phiếu Nhập Kho (Từ Nhà Cung Cấp &rarr; Tồn kho tăng)</option>
              <option value="export">📤 Yêu cầu Phiếu Xuất Kho (Xuất bán &rarr; Tồn kho giảm)</option>
            </select>
          </div>
          <div>
            <label className="block text-slate-600 mb-1 text-xs font-bold">Nhà cung cấp / Đối tác giao nhận *</label>
            <select
              value={selectedSupplier}
              onChange={(e) => setSelectedSupplier(e.target.value)}
              className="w-full border border-slate-200 bg-slate-50 rounded-xl p-3 outline-none focus:border-blue-500 font-medium cursor-pointer"
            >
              {suppliers.map((s) => (
                <option key={s.id} value={s.name}>
                  {s.name} ({s.id})
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Danh sách hàng hóa trong phiếu */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
        <div className="flex justify-between items-center mb-4">
          <div>
            <h3 className="font-bold text-slate-800 text-xs uppercase tracking-wider">Danh sách hàng hóa &amp; IMEI trong phiếu</h3>
            <p className="text-xs text-slate-500 mt-0.5">Tổng số lượng: {devices.length} máy (mỗi máy gắn 1 mã IMEI/Serial duy nhất)</p>
          </div>
          <button
            onClick={() => goTo('imei')}
            className="text-xs font-semibold text-blue-600 hover:text-blue-700 inline-flex items-center bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded-xl border border-blue-200 transition-colors cursor-pointer"
          >
            <Keyboard className="w-3.5 h-3.5 mr-1" /> Đi tới Quản lý mã IMEI &rarr;
          </button>
        </div>
        <table className="w-full text-left text-sm border-collapse">
          <thead className="bg-slate-50 text-slate-500 text-xs uppercase font-semibold">
            <tr>
              <th className="p-3">Sản phẩm &amp; SKU</th>
              <th className="p-3">Số lượng phiếu</th>
              <th className="p-3">Mã IMEI / Serial</th>
              <th className="p-3 text-right">Tác động tồn kho</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {Object.entries(
              devices.reduce((acc, d) => ({ ...acc, [d.sku]: (acc[d.sku] || 0) + 1 }), {})
            ).map(([sku, count]) => {
              const prod = products.find((p) => p.sku === sku);
              return (
                <tr key={sku} className="hover:bg-slate-50/70">
                  <td className="p-3">
                    <p className="font-bold text-slate-800 text-xs">{prod?.name || sku}</p>
                    <p className="text-[11px] font-mono text-slate-400 mt-0.5">{sku}</p>
                  </td>
                  <td className="p-3 font-bold text-blue-600 text-sm">{count} máy</td>
                  <td className="p-3">
                    <span className="bg-indigo-50 text-indigo-700 px-2.5 py-1 rounded-lg text-xs font-medium border border-indigo-100">
                      {count} IMEI (1 máy = 1 IMEI)
                    </span>
                  </td>
                  <td className="p-3 text-right">
                    <span
                      className={`text-xs font-bold px-2.5 py-1 rounded-lg border ${
                        receiptType === 'import'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-rose-50 text-rose-700 border-rose-200'
                      }`}
                    >
                      {receiptType === 'import' ? `+${count} khi Quản lý duyệt` : `-${count} khi Quản lý duyệt`}
                    </span>
                  </td>
                </tr>
              );
            })}
            {devices.length === 0 && (
              <tr>
                <td colSpan={4} className="p-8 text-center text-slate-400 text-xs">
                  Chưa có máy nào trong phiếu. Hãy sang trang <b>Quản lý IMEI</b> để nạp máy vào phiếu.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
