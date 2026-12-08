import React from 'react';
import { Download, FileSpreadsheet, FileText, X, Info } from 'lucide-react';

export interface ExportConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  exportType: 'EXCEL' | 'PDF';
  title?: string;
  fileName?: string;
  recordCount?: number;
  period?: string;
  description?: string;
}

export default function ExportConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  exportType,
  title,
  fileName,
  recordCount,
  period,
  description,
}: ExportConfirmModalProps) {
  if (!isOpen) return null;

  const isExcel = exportType === 'EXCEL';
  const defaultTitle = isExcel ? 'Xác nhận xuất file Excel' : 'Xác nhận xuất file PDF';
  const displayTitle = title || defaultTitle;

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 print:hidden">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-100 animate-in fade-in zoom-in-95 duration-150">
        {/* Modal Header */}
        <div className={`p-5 border-b border-slate-100 flex items-start space-x-3.5 ${isExcel ? 'bg-emerald-50/70' : 'bg-rose-50/70'}`}>
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
              isExcel ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
            }`}
          >
            {isExcel ? <FileSpreadsheet className="w-5 h-5" /> : <FileText className="w-5 h-5" />}
          </div>
          <div className="flex-1">
            <h3 className="font-bold text-slate-900 text-base">{displayTitle}</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {isExcel ? 'Xuất dữ liệu dạng bảng tính .CSV / Excel' : 'Chuẩn bị bản in và xuất tài liệu PDF'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 cursor-pointer transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 space-y-4">
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500 font-medium">Định dạng file:</span>
              <span
                className={`font-semibold px-2 py-0.5 rounded-md ${
                  isExcel ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                }`}
              >
                {isExcel ? 'Excel / CSV (.csv)' : 'Tài liệu PDF (.pdf)'}
              </span>
            </div>

            {fileName && (
              <div className="flex items-start justify-between text-xs gap-2">
                <span className="text-slate-500 font-medium shrink-0">Tên file dự kiến:</span>
                <span className="font-mono text-slate-700 font-semibold text-right break-all">{fileName}</span>
              </div>
            )}

            {typeof recordCount === 'number' && (
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500 font-medium">Số lượng dòng dữ liệu:</span>
                <span className="font-bold text-slate-800">{recordCount.toLocaleString('vi-VN')} bản ghi</span>
              </div>
            )}

            {period && (
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500 font-medium">Kỳ báo cáo:</span>
                <span className="font-semibold text-indigo-700">{period}</span>
              </div>
            )}
          </div>

          <div
            className={`p-3 rounded-xl border text-xs leading-relaxed flex items-start space-x-2 ${
              isExcel ? 'bg-emerald-50/60 border-emerald-200/70 text-emerald-900' : 'bg-rose-50/60 border-rose-200/70 text-rose-900'
            }`}
          >
            <Info className={`w-4 h-4 shrink-0 mt-0.5 ${isExcel ? 'text-emerald-600' : 'text-rose-600'}`} />
            <div>
              {description ||
                (isExcel
                  ? 'Tệp xuất ra sử dụng chuẩn UTF-8 BOM, đảm bảo hiển thị đúng font tiếng Việt không bị lỗi font khi mở bằng Microsoft Excel hoặc Google Sheets.'
                  : 'Hệ thống sẽ mở giao diện in của trình duyệt để bạn kiểm tra trang in hoặc lưu trực tiếp thành tệp PDF.')}
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 text-xs font-semibold text-slate-600 hover:text-slate-800 hover:bg-slate-200/70 rounded-xl transition cursor-pointer"
          >
            Hủy bỏ
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className={`px-4 py-2.5 text-xs font-bold text-white rounded-xl shadow-md transition flex items-center space-x-1.5 cursor-pointer active:scale-95 ${
              isExcel
                ? 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/20'
                : 'bg-rose-600 hover:bg-rose-700 shadow-rose-600/20'
            }`}
          >
            <Download className="w-3.5 h-3.5" />
            <span>{isExcel ? 'Xác nhận xuất Excel' : 'Xác nhận xuất PDF'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
