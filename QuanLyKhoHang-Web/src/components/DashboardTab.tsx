import React from 'react';
import {
  Boxes,
  ClipboardCheck,
  TrendingUp,
  Clock,
  AlertTriangle,
  UserCheck,
  Users,
  Bell,
  LucideIcon,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Receipt } from '../types';

interface DashboardTabProps {
  approvals: Receipt[];
  onNavigate: (tab: string) => void;
}

interface StatItem {
  label: string;
  value: string;
  icon: LucideIcon;
  iconBg: string;
  sub: string;
  subColor: string;
  subIcon: LucideIcon;
}

/**
 * Tab Tổng quan (Dashboard).
 * Hiển thị thống kê nhanh và danh sách hoạt động gần đây.
 */
export default function DashboardTab({ approvals, onNavigate }: DashboardTabProps) {
  const { products, staffList } = useApp();

  const totalStock = products.reduce((acc, p) => acc + (p.stock || p.currentStock || 0), 0);
  const pendingCount = approvals.filter(
    a => a.status === 'Chờ duyệt' || a.status === 'Chờ duyệt số lượng' || a.rawStatus === 'CHO_DUYET'
  ).length;
  const outOfStockCount = products.filter(p => (p.stock || p.currentStock || 0) <= 0).length;

  const stats: StatItem[] = [
    {
      label: 'Tổng tồn kho',
      value: `${totalStock} chiếc`,
      icon: Boxes,
      iconBg: 'bg-blue-50 text-blue-600',
      sub: 'Cập nhật theo thời gian thực',
      subColor: 'text-emerald-600',
      subIcon: TrendingUp,
    },
    {
      label: 'Chờ duyệt phiếu',
      value: `${pendingCount} phiếu`,
      icon: ClipboardCheck,
      iconBg: 'bg-amber-50 text-amber-600',
      sub: 'Cần Quản lý duyệt',
      subColor: 'text-amber-600',
      subIcon: Clock,
    },
    {
      label: 'Cảnh báo tồn thấp',
      value: `${outOfStockCount} SP`,
      icon: Bell,
      iconBg: 'bg-rose-50 text-rose-600',
      sub: 'Chưa có hàng tồn',
      subColor: 'text-rose-600',
      subIcon: AlertTriangle,
    },
    {
      label: 'Nhân sự kho',
      value: `${staffList.length} người`,
      icon: Users,
      iconBg: 'bg-indigo-50 text-indigo-600',
      sub: 'Hoạt động tốt',
      subColor: 'text-blue-600',
      subIcon: UserCheck,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-800">Tổng quan hệ thống kho</h2>
        <p className="text-sm text-slate-500 mt-0.5">Số liệu cập nhật theo thời gian thực tại kho trung tâm.</p>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {stats.map(({ label, value, icon: Icon, iconBg, sub, subColor, subIcon: SubIcon }) => (
          <div key={label} className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex items-center justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">{label}</p>
              <h3 className="text-2xl font-bold text-slate-800 mt-1">{value}</h3>
              <p className={`text-xs font-semibold mt-1.5 flex items-center ${subColor}`}>
                <SubIcon className="w-3.5 h-3.5 mr-1" /> {sub}
              </p>
            </div>
            <div className={`w-12 h-12 ${iconBg} rounded-2xl flex items-center justify-center`}>
              <Icon className="w-6 h-6" />
            </div>
          </div>
        ))}
      </div>

      {/* Recent Activity */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-6 border-b border-slate-200 flex justify-between items-center">
          <h3 className="font-bold text-slate-800">Hoạt động xuất nhập kho gần đây</h3>
          <button
            onClick={() => onNavigate('import')}
            className="text-xs font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
          >
            Xem tất cả
          </button>
        </div>
        <table className="w-full text-left text-sm border-collapse">
          <thead className="bg-slate-50 text-slate-500 uppercase text-xs font-semibold">
            <tr>
              <th className="p-4">Mã phiếu</th>
              <th className="p-4">Loại</th>
              <th className="p-4">Người tạo &amp; Tóm tắt</th>
              <th className="p-4">Số lượng</th>
              <th className="p-4">Trạng thái</th>
              <th className="p-4 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {approvals.slice(0, 5).map(item => {
              const isImport = item.type === 'Nhập kho';
              const totalQty = (item.items || item.details || []).reduce(
                (sum, it) => sum + (it.imeis?.length || Number(it.qty || it.quantity) || 1),
                0
              );
              return (
                <tr key={String(item.id)} className="hover:bg-slate-50/80">
                  <td className="p-4 font-mono font-bold text-blue-600">{String(item.id)}</td>
                  <td className="p-4">
                    <span className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${isImport ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-blue-50 text-blue-700 border border-blue-200'}`}>
                      {item.type}
                    </span>
                  </td>
                  <td className="p-4">
                    <p className="font-semibold text-slate-800 text-xs">{item.summary}</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">{item.creator}</p>
                  </td>
                  <td className="p-4 font-mono text-xs font-bold text-slate-700">{totalQty} máy</td>
                  <td className="p-4">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                      item.status?.includes('Chờ') ? 'bg-amber-50 text-amber-700 border border-amber-200'
                      : item.status?.includes('Đã') ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-rose-50 text-rose-700 border border-rose-200'
                    }`}>
                      {item.status}
                    </span>
                  </td>
                  <td className="p-4 text-right">
                    <button
                      onClick={() => onNavigate('approvals')}
                      className="text-blue-600 hover:underline font-semibold text-xs cursor-pointer"
                    >
                      Chi tiết →
                    </button>
                  </td>
                </tr>
              );
            })}
            {approvals.length === 0 && (
              <tr>
                <td colSpan={6} className="p-8 text-center text-slate-400 text-xs">
                  Chưa có phiếu xuất nhập kho nào. Vào <b>Phiếu Nhập kho</b> để tạo phiếu đầu tiên!
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
