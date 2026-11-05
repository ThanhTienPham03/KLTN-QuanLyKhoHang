import React, { useState } from 'react';
import {
  Search,
  X,
  Smartphone,
  Building2,
  FileCheck2,
  Calendar,
  User,
  ShieldCheck,
  Clock,
  ArrowRight,
  ExternalLink,
  DollarSign,
  AlertCircle,
  Package,
  Layers,
  MapPin,
  Phone,
  Mail,
  Copy,
  Check
} from 'lucide-react';
import { serialApi, SerialTraceResponse } from '../api/serialApi';

interface SerialTraceModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialSerial?: string;
}

export default function SerialTraceModal({
  isOpen,
  onClose,
  initialSerial = ''
}: SerialTraceModalProps) {
  const [serialInput, setSerialInput] = useState(initialSerial);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [traceData, setTraceData] = useState<SerialTraceResponse | null>(null);
  const [copied, setCopied] = useState(false);

  // Tự động tìm kiếm nếu có initialSerial truyền vào
  React.useEffect(() => {
    if (isOpen && initialSerial) {
      setSerialInput(initialSerial);
      handleSearch(initialSerial);
    }
  }, [isOpen, initialSerial]);

  if (!isOpen) return null;

  const handleSearch = async (codeToSearch?: string) => {
    const code = (codeToSearch || serialInput).trim();
    if (!code) {
      setError('Vui lòng nhập mã IMEI hoặc Serial Number cần truy vết!');
      return;
    }

    setLoading(true);
    setError(null);
    setTraceData(null);

    try {
      const data = await serialApi.traceSerial(code);
      setTraceData(data);
    } catch (err: any) {
      setError(err.message || 'Không tìm thấy thiết bị với mã này trong hệ thống kho!');
    } finally {
      setLoading(false);
    }
  };

  const handleCopyImei = () => {
    if (traceData?.serialNumber) {
      navigator.clipboard.writeText(traceData.serialNumber);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const formatCurrency = (val?: number) => {
    if (val == null) return '0 ₫';
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val);
  };

  const formatDate = (isoString?: string) => {
    if (!isoString) return 'Chưa ghi nhận';
    const d = new Date(isoString);
    return isNaN(d.getTime()) ? isoString : d.toLocaleString('vi-VN');
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'IN_STOCK':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-300">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            Đang trong kho (IN_STOCK)
          </span>
        );
      case 'PENDING_IN':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 border border-amber-300">
            <span className="w-2 h-2 rounded-full bg-amber-500" />
            Chờ nghiệm thu nhập kho (PENDING_IN)
          </span>
        );
      case 'ISSUED':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-800 border border-blue-300">
            <span className="w-2 h-2 rounded-full bg-blue-500" />
            Đã xuất kho (ISSUED)
          </span>
        );
      case 'DEFECTIVE':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-rose-100 text-rose-800 border border-rose-300">
            <span className="w-2 h-2 rounded-full bg-rose-500" />
            Hàng lỗi kỹ thuật (DEFECTIVE)
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
            {status}
          </span>
        );
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden">
        
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-slate-900 via-indigo-950 to-blue-950 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600/30 border border-blue-400/30 flex items-center justify-center text-blue-400 shadow-inner">
              <ShieldCheck className="w-6 h-6 text-emerald-400" />
            </div>
            <div>
              <h2 className="text-lg font-bold flex items-center gap-2">
                Truy Vết Nguồn Gốc Thiết Bị (IMEI/Serial Traceability)
              </h2>
              <p className="text-xs text-slate-300">
                Xác minh nguồn gốc Nhà cung cấp, chứng từ nhập kho và vòng đời thiết bị 100% minh bạch
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search Bar */}
        <div className="p-6 bg-slate-50 border-b border-slate-200 shrink-0">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSearch();
            }}
            className="flex gap-3"
          >
            <div className="relative flex-1">
              <Search className="w-5 h-5 absolute left-3.5 top-3.5 text-slate-400" />
              <input
                type="text"
                value={serialInput}
                onChange={(e) => setSerialInput(e.target.value)}
                placeholder="Nhập hoặc quét mã IMEI (15 số) hoặc Serial number của thiết bị..."
                className="w-full pl-11 pr-4 py-3 bg-white border border-slate-300 rounded-xl text-sm font-mono tracking-wider focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none shadow-sm uppercase"
                autoFocus
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-3 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-semibold text-sm rounded-xl shadow-md shadow-blue-500/20 flex items-center gap-2 transition-all disabled:opacity-50"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Đang truy vết...</span>
                </>
              ) : (
                <>
                  <Search className="w-4 h-4" />
                  <span>Truy vết ngay</span>
                </>
              )}
            </button>
          </form>

          {error && (
            <div className="mt-3 p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-2 text-rose-700 text-sm">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {!traceData && !loading && !error && (
            <div className="text-center py-12 text-slate-400">
              <Smartphone className="w-16 h-16 mx-auto mb-3 opacity-30 text-blue-500" />
              <p className="text-base font-semibold text-slate-600">Sẵn sàng tra cứu nguồn gốc thiết bị</p>
              <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto">
                Nhập mã IMEI hoặc Serial để hệ thống truy xuất toàn bộ dữ liệu Nhà cung cấp, phiếu nhập kho, giá vốn và lịch sử phân phối.
              </p>
            </div>
          )}

          {traceData && (
            <div className="space-y-6">
              
              {/* Box 1: Chứng chỉ Nguồn gốc Nhà Cung Cấp */}
              <div className="p-5 rounded-2xl bg-gradient-to-br from-emerald-50 via-teal-50 to-white border-2 border-emerald-400 shadow-sm relative overflow-hidden">
                <div className="absolute top-0 right-0 bg-emerald-500 text-white text-[11px] font-bold px-4 py-1 rounded-bl-xl shadow-sm flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  XÁC THỰC NGUỒN GỐC 100%
                </div>

                <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 mt-2">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-md shadow-emerald-500/20">
                      <Building2 className="w-6 h-6" />
                    </div>
                    <div>
                      <span className="text-xs font-semibold text-emerald-800 uppercase tracking-wider">
                        Nhà Cung Cấp Chính Thức:
                      </span>
                      <h3 className="text-xl font-extrabold text-slate-900 mt-0.5">
                        {traceData.supplierName || 'Chưa liên kết NCC'}
                      </h3>
                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600 mt-2">
                        {traceData.supplierCode && (
                          <span className="font-mono bg-white/80 px-2 py-0.5 rounded border border-emerald-200">
                            Mã NCC: <b>{traceData.supplierCode}</b>
                          </span>
                        )}
                        {traceData.supplierPhone && (
                          <span className="flex items-center gap-1">
                            <Phone className="w-3.5 h-3.5 text-slate-400" /> {traceData.supplierPhone}
                          </span>
                        )}
                        {traceData.supplierEmail && (
                          <span className="flex items-center gap-1">
                            <Mail className="w-3.5 h-3.5 text-slate-400" /> {traceData.supplierEmail}
                          </span>
                        )}
                        {traceData.supplierAddress && (
                          <span className="flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-slate-400" /> {traceData.supplierAddress}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    {getStatusBadge(traceData.status)}
                  </div>
                </div>
              </div>

              {/* Grid 2 cột: Thông tin sản phẩm & Hồ sơ Nhập kho */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                
                {/* Cột 1: Thông tin sản phẩm */}
                <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-4">
                  <div className="flex items-center gap-2 pb-3 border-b border-slate-100 text-slate-800 font-bold">
                    <Smartphone className="w-5 h-5 text-blue-600" />
                    <span>Thông tin Thiết bị / Sản phẩm</span>
                  </div>

                  <div className="space-y-2.5 text-sm">
                    <div>
                      <span className="text-xs text-slate-400 block">Tên sản phẩm:</span>
                      <span className="font-semibold text-slate-900">{traceData.productName}</span>
                    </div>

                    <div className="grid grid-cols-2 gap-3 pt-1">
                      <div>
                        <span className="text-xs text-slate-400 block">Mã SKU:</span>
                        <span className="font-mono font-medium text-slate-800">{traceData.productCode}</span>
                      </div>
                      <div>
                        <span className="text-xs text-slate-400 block">Danh mục:</span>
                        <span className="text-slate-800">{traceData.categoryName || 'Mặc định'}</span>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-100">
                      <span className="text-xs text-slate-400 block mb-1">Mã IMEI / Serial Number:</span>
                      <div className="flex items-center justify-between p-2.5 bg-slate-100 rounded-xl font-mono text-sm font-bold text-blue-700 border border-slate-200">
                        <span>{traceData.serialNumber}</span>
                        <button
                          onClick={handleCopyImei}
                          className="p-1 hover:bg-white rounded text-slate-500 hover:text-slate-800 transition-colors"
                          title="Sao chép IMEI"
                        >
                          {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    {traceData.unitPrice && (
                      <div className="pt-1">
                        <span className="text-xs text-slate-400 block">Đơn giá niêm yết:</span>
                        <span className="font-semibold text-emerald-700">{formatCurrency(traceData.unitPrice)}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Cột 2: Hồ sơ Nhập kho (Goods Receipt Origin) */}
                <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-4">
                  <div className="flex items-center gap-2 pb-3 border-b border-slate-100 text-slate-800 font-bold">
                    <FileCheck2 className="w-5 h-5 text-indigo-600" />
                    <span>Chứng từ Nhập kho (Gốc)</span>
                  </div>

                  <div className="space-y-2.5 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-slate-400">Số phiếu nhập:</span>
                      <span className="font-mono font-bold text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-lg border border-indigo-100">
                        {traceData.receiptCode || 'Chưa liên kết'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-xs text-slate-400">Thời gian nhập:</span>
                      <span className="text-slate-800 font-medium">{formatDate(traceData.receiptDate)}</span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-xs text-slate-400">Người lập phiếu:</span>
                      <span className="text-slate-800">{traceData.receiptCreatedBy || 'N/A'}</span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-xs text-slate-400">Người duyệt phiếu:</span>
                      <span className="text-slate-800 font-medium text-emerald-700">
                        {traceData.receiptConfirmedBy || 'Chưa duyệt'}
                      </span>
                    </div>

                    {traceData.importUnitCost != null && (
                      <div className="flex items-center justify-between pt-1 border-t border-slate-100">
                        <span className="text-xs text-slate-400">Giá vốn nhập từ NCC:</span>
                        <span className="font-bold text-slate-900">{formatCurrency(traceData.importUnitCost)}</span>
                      </div>
                    )}

                    {traceData.receiptNote && (
                      <div className="pt-1 text-xs text-slate-500 italic">
                        Ghi chú: "{traceData.receiptNote}"
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Box 3: Hồ sơ Xuất kho (nếu có) */}
              {traceData.issueCode && (
                <div className="p-5 rounded-2xl bg-blue-50/50 border border-blue-200 shadow-sm space-y-3">
                  <div className="flex items-center gap-2 text-blue-900 font-bold">
                    <Package className="w-5 h-5 text-blue-600" />
                    <span>Hồ sơ Xuất kho (Thiết bị đã rời kho)</span>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div>
                      <span className="text-xs text-slate-500 block">Số phiếu xuất:</span>
                      <span className="font-mono font-bold text-blue-700">{traceData.issueCode}</span>
                    </div>
                    <div>
                      <span className="text-xs text-slate-500 block">Ngày xuất kho:</span>
                      <span className="text-slate-800 font-medium">{formatDate(traceData.issueDate)}</span>
                    </div>
                    <div>
                      <span className="text-xs text-slate-500 block">Đơn vị / Người nhận:</span>
                      <span className="text-slate-800 font-semibold">{traceData.recipient || 'N/A'}</span>
                    </div>
                    <div>
                      <span className="text-xs text-slate-500 block">Người phụ trách xuất:</span>
                      <span className="text-slate-800">{traceData.issueCreatedBy || 'N/A'}</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Box 4: Lịch sử di chuyển thẻ kho (Timeline) */}
              {traceData.history && traceData.history.length > 0 && (
                <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-4">
                  <div className="flex items-center gap-2 pb-3 border-b border-slate-100 text-slate-800 font-bold">
                    <Clock className="w-5 h-5 text-slate-600" />
                    <span>Lịch sử thẻ kho điện tử (Audit Trail)</span>
                  </div>

                  <div className="space-y-3">
                    {traceData.history.map((item, idx) => (
                      <div
                        key={idx}
                        className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs"
                      >
                        <div className="w-2 h-2 rounded-full bg-blue-600 mt-1.5 shrink-0" />
                        <div className="flex-1 grid grid-cols-1 md:grid-cols-4 gap-2">
                          <div>
                            <span className="font-bold text-slate-800">
                              {item.transactionType === 'RECEIPT'
                                ? '📥 Nhập kho từ NCC'
                                : item.transactionType === 'ISSUE'
                                ? '📤 Xuất kho'
                                : item.transactionType}
                            </span>
                          </div>
                          <div>
                            <span className="text-slate-500">Mã tham chiếu: </span>
                            <span className="font-mono font-semibold text-slate-700">{item.referenceCode || '-'}</span>
                          </div>
                          <div>
                            <span className="text-slate-500">Người thực hiện: </span>
                            <span className="text-slate-700">{item.employeeName || 'Hệ thống'}</span>
                          </div>
                          <div className="text-right text-slate-500 font-mono">
                            {formatDate(item.transactionDate)}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-slate-100 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500 shrink-0">
          <span>Hệ thống Quản lý kho thông minh TechWMS Pro</span>
          <button
            onClick={onClose}
            className="px-5 py-2 bg-slate-200 hover:bg-slate-300 active:bg-slate-400 text-slate-800 font-semibold rounded-xl transition-colors"
          >
            Đóng
          </button>
        </div>

      </div>
    </div>
  );
}
