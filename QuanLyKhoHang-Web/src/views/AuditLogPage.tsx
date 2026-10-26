import React from 'react';
import { History } from 'lucide-react';
import { AuditLog } from '../types';

interface AuditLogPageProps {
  auditLogs: AuditLog[];
  showAlert: (msg: string) => void;
}

export default function AuditLogPage({ auditLogs, showAlert }: AuditLogPageProps) {
  return (
    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
      <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Nhật ký thao tác (Audit Log)</h2>
          <p className="text-sm text-slate-500 mt-0.5">Lịch sử các thao tác của người dùng trên hệ thống.</p>
        </div>
        <History className="w-5 h-5 text-blue-600" />
      </div>
      <div className="space-y-4 text-sm">
        {auditLogs.length === 0 ? (
          <div className="p-8 text-center text-slate-400 text-xs">
            Chưa có lịch sử biến động kho nào được ghi nhận từ Database.
          </div>
        ) : (
          auditLogs.map((log, index) => (
            <div key={index} className="border-l-2 border-blue-500 pl-3 py-1">
              <div className="flex justify-between text-xs text-slate-400 mb-0.5">
                <span className="font-semibold text-slate-700">{log.user || (log as any).performedBy || 'Hệ thống'}</span>
                <span>{log.time || (log as any).performedAt}</span>
              </div>
              <p className="text-slate-600">{log.action || log.details || (log as any).description}</p>
            </div>
          ))
        )}
      </div>
      <button
        onClick={() => showAlert('Đã tải toàn bộ lịch sử nhật ký thao tác!')}
        className="w-full mt-6 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
      >
        Xem toàn bộ nhật ký
      </button>
    </div>
  );
}
