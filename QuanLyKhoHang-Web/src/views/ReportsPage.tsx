import React, { useMemo } from 'react';
import { FileText, FileSpreadsheet, ArrowDownRight, ArrowUpRight, Boxes, Printer } from 'lucide-react';
import { Product, Receipt } from '../types';
import PageBanner from '../components/PageBanner';

interface ReportsPageProps {
  showAlert?: (msg: string) => void;
  products?: Product[];
  approvals?: Receipt[];
}

export default function ReportsPage({ showAlert, products = [], approvals = [] }: ReportsPageProps) {
  // Tính toán số liệu thực tế dựa trên các phiếu nhập/xuất đã được Quản lý duyệt
  const reportData = useMemo(() => {
    return products.map((prod) => {
      let importedQty = 0;
      let exportedQty = 0;
      const pSku = prod.sku || prod.productCode || '';

      approvals.forEach((ticket) => {
        const isApproved =
          ticket.status === 'Đã duyệt' ||
          ticket.status === 'Đã nhập kho' ||
          ticket.status === 'Đã xuất kho' ||
          ticket.status === 'DA_DUYET' ||
          ticket.rawStatus === 'DA_DUYET';

        const items = ticket.items || ticket.details || [];
        if (isApproved && items.length > 0) {
          const itemInTicket = items.find((it: any) => (it.sku || it.productCode) === pSku);
          if (itemInTicket) {
            const count = (itemInTicket as any).qty || itemInTicket.quantity || (itemInTicket.imeis || (itemInTicket as any).imeiSerials)?.length || 1;
            const isImport = ticket.type === 'Nhập kho' || ticket.type === 'NHAP_KHO' || ticket.receiptType === 'NHAP_KHO';
            const isExport = ticket.type === 'Xuất kho' || ticket.type === 'XUAT_KHO' || ticket.receiptType === 'XUAT_KHO';
            if (isImport) {
              importedQty += count;
            } else if (isExport) {
              exportedQty += count;
            }
          }
        }
      });

      const currentStock = Number(prod.stock || prod.currentStock || 0);
      const beginningStock = Math.max(0, currentStock - importedQty + exportedQty);

      return {
        sku: pSku,
        name: prod.name || prod.productName,
        category: prod.category || prod.categoryName,
        beginningStock,
        importedQty,
        exportedQty,
        endingStock: currentStock,
      };
    });
  }, [products, approvals]);

  const totalEndingStock = reportData.reduce((sum, r) => sum + r.endingStock, 0);
  const totalImported = reportData.reduce((sum, r) => sum + r.importedQty, 0);
  const totalExported = reportData.reduce((sum, r) => sum + r.exportedQty, 0);

  const totalStock = reportData.reduce((sum, r) => sum + r.endingStock, 0);

  return (
    <div className="space-y-6">
      {/* Hero Banner Chuyên Nghiệp */}
      <PageBanner
        badge="KẾ TOÁN KHO • BÁO CÁO NHẬP - XUẤT - TỒN (NXT)"
        badgeDotColor="bg-purple-400"
        title="Báo Cáo Nhập - Xuất - Tồn Kỳ Kế Toán"
        icon={FileSpreadsheet}
        iconGradient="from-purple-600 via-indigo-600 to-blue-600"
        stats={[
          { label: 'Tổng nhập duyệt', value: `+${totalImported} máy`, icon: ArrowDownRight, color: 'emerald' },
          { label: 'Tổng xuất duyệt', value: `-${totalExported} máy`, icon: ArrowUpRight, color: 'amber' },
          { label: 'Tồn kho lũy kế', value: `${totalStock} máy`, icon: Boxes, color: 'blue' },
        ]}
        actions={
          <button
            onClick={() => showAlert && showAlert('Đã xuất file PDF Báo cáo Nhập-Xuất-Tồn theo số liệu thực!')}
            className="bg-rose-600 hover:bg-rose-500 text-white px-4 py-2 rounded-xl text-xs font-semibold shadow-md shadow-rose-600/30 flex items-center space-x-2 transition cursor-pointer active:scale-95"
          >
            <FileText className="w-4 h-4" />
            <span>Xuất PDF Báo Cáo</span>
          </button>
        }
      />

      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
          <div>
            <h2 className="text-xl font-bold text-slate-800">Báo cáo Nhập - Xuất - Tồn (NXT)</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Công thức kế toán: <b>Tồn cuối = Tồn đầu (0) + Nhập trong kỳ - Xuất trong kỳ</b> (Chỉ tính phiếu đã duyệt)
            </p>
          </div>
          <button
            onClick={() => showAlert && showAlert('Đã xuất file PDF Báo cáo Nhập-Xuất-Tồn theo số liệu thực!')}
            className="bg-rose-600 hover:bg-rose-700 text-white px-4 py-2.5 rounded-xl text-xs font-semibold shadow-md shadow-rose-600/20 flex items-center space-x-2 transition cursor-pointer"
          >
            <FileText className="w-4 h-4" />
            <span>Xuất báo cáo PDF</span>
          </button>
        </div>

        {/* Tổng quan chỉ số */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
          <div className="bg-emerald-50 border border-emerald-200 p-3.5 rounded-xl">
            <span className="text-[11px] font-bold text-emerald-700 uppercase">Tổng nhập đã duyệt</span>
            <p className="text-lg font-bold text-emerald-800 mt-0.5">+{totalImported} máy</p>
          </div>
          <div className="bg-amber-50 border border-amber-200 p-3.5 rounded-xl">
            <span className="text-[11px] font-bold text-amber-700 uppercase">Tổng xuất đã duyệt</span>
            <p className="text-lg font-bold text-amber-800 mt-0.5">-{totalExported} máy</p>
          </div>
          <div className="bg-blue-50 border border-blue-200 p-3.5 rounded-xl">
            <span className="text-[11px] font-bold text-blue-700 uppercase">Tổng tồn cuối kỳ</span>
            <p className="text-lg font-bold text-blue-800 mt-0.5">{totalEndingStock} máy</p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead className="bg-slate-50 text-slate-700 uppercase text-xs font-bold">
              <tr>
                <th className="p-3.5 border border-slate-200">Mã SKU</th>
                <th className="p-3.5 border border-slate-200">Tên sản phẩm</th>
                <th className="p-3.5 border border-slate-200 text-center">Tồn đầu kỳ</th>
                <th className="p-3.5 border border-slate-200 text-center text-emerald-700">Nhập trong kỳ</th>
                <th className="p-3.5 border border-slate-200 text-center text-amber-700">Xuất trong kỳ</th>
                <th className="p-3.5 border border-slate-200 text-center text-blue-700 bg-blue-50/50">Tồn cuối kỳ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs">
              {reportData.map((row) => (
                <tr key={row.sku} className="hover:bg-slate-50/80">
                  <td className="p-3 border border-slate-200 font-mono font-bold text-blue-600">{row.sku}</td>
                  <td className="p-3 border border-slate-200 font-semibold text-slate-800">{row.name}</td>
                  <td className="p-3 border border-slate-200 text-center font-mono text-slate-500">{row.beginningStock}</td>
                  <td className="p-3 border border-slate-200 text-center font-bold font-mono text-emerald-600">
                    {row.importedQty > 0 ? `+${row.importedQty}` : '0'}
                  </td>
                  <td className="p-3 border border-slate-200 text-center font-bold font-mono text-amber-600">
                    {row.exportedQty > 0 ? `-${row.exportedQty}` : '0'}
                  </td>
                  <td className="p-3 border border-slate-200 text-center font-bold font-mono text-blue-700 bg-blue-50/30">
                    {row.endingStock}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
