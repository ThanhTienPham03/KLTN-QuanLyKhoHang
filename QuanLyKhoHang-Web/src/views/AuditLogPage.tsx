import React from 'react';
import { History, ShieldCheck, Activity, Clock } from 'lucide-react';
import { AuditLog } from '../types';
import PageBanner from '../components/PageBanner';

interface AuditLogPageProps {
  auditLogs: AuditLog[];
  showAlert: (msg: string) => void;
}

export default function AuditLogPage({ auditLogs, showAlert }: AuditLogPageProps) {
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
          { label: 'Tổng bản ghi', value: `${auditLogs.length} thao tác`, icon: History, color: 'indigo' },
          { label: 'Cơ chế giám sát', value: '24/7 Tự động', icon: Activity, color: 'emerald' },
          { label: 'Phân quyền xem', value: 'Quản lý kho', icon: ShieldCheck, color: 'blue' },
        ]}
      />

      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
          <div>
            <h3 className="text-base font-bold text-slate-800">Dòng Thời Gian Thao Tác Gần Đây</h3>
            <p className="text-xs text-slate-500 mt-0.5">Thời gian thực cập nhật từ máy chủ cơ sở dữ liệu.</p>
          </div>
          <span className="text-xs bg-slate-100 text-slate-600 font-semibold px-2.5 py-1 rounded-lg">
            {auditLogs.length} sự kiện
          </span>
        </div>

        <div className="space-y-4 text-sm">
          {auditLogs.length === 0 ? (
            <div className="p-12 text-center text-slate-400 text-xs">
              <History className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p>Chưa có lịch sử biến động kho nào được ghi nhận từ Database.</p>
            </div>
          ) : (
            auditLogs.map((log, index) => (
              <div key={index} className="border-l-2 border-blue-500 pl-3.5 py-1.5 hover:bg-slate-50/80 rounded-r-xl transition-colors">
                <div className="flex justify-between text-xs text-slate-400 mb-0.5">
                  <span className="font-semibold text-slate-700">{log.user || (log as any).performedBy || 'Hệ thống'}</span>
                  <span className="font-mono text-[11px]">{log.time || (log as any).performedAt}</span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">{log.action || log.details || (log as any).description}</p>
              </div>
            ))
          )}
        </div>

        {auditLogs.length > 0 && (
          <button
            onClick={() => showAlert('Đã tải toàn bộ lịch sử nhật ký thao tác!')}
            className="w-full mt-6 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
          >
            Tải thêm nhật ký lịch sử cũ hơn
          </button>
        )}
      </div>
    </div>
  );
}
