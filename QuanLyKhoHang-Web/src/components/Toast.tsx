import React from 'react';
import { CheckCircle2, XCircle, AlertCircle, Info, LucideIcon } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ToastType } from '../types';

interface ToastStyle {
  icon: LucideIcon;
  color: string;
  bg: string;
  border: string;
}

const cfg: Record<ToastType, ToastStyle> = {
  success: { icon: CheckCircle2, color: '#34d399', bg: 'rgba(16,185,129,.12)', border: 'rgba(16,185,129,.25)' },
  error:   { icon: XCircle,      color: '#fb7185', bg: 'rgba(244,63,94,.12)',  border: 'rgba(244,63,94,.25)' },
  warning: { icon: AlertCircle,  color: '#fbbf24', bg: 'rgba(245,158,11,.12)', border: 'rgba(245,158,11,.25)' },
  info:    { icon: Info,         color: '#60a5fa', bg: 'rgba(59,130,246,.12)', border: 'rgba(59,130,246,.25)' },
};

export default function Toast() {
  const { toast } = useApp();
  if (!toast) return null;

  const { icon: Icon, color, bg, border } = cfg[toast.type] || cfg.success;

  return (
    <div className="anim-slide-r print:hidden" style={{
      position: 'fixed', top: 24, right: 24, zIndex: 200,
      background: 'rgba(10,16,35,.95)',
      border: `1px solid ${border}`,
      borderRadius: 14,
      padding: '14px 18px',
      display: 'flex', alignItems: 'center', gap: 12,
      minWidth: 280, maxWidth: 380,
      boxShadow: `0 8px 40px rgba(0,0,0,.4), 0 0 0 1px ${border}`,
      backdropFilter: 'blur(20px)',
    }}>
      <div style={{ background: bg, borderRadius: 8, padding: 6, display:'flex', flexShrink:0 }}>
        <Icon size={16} color={color} />
      </div>
      <span style={{ fontSize: 13.5, color: '#e2e8f0', fontWeight: 500, lineHeight: 1.4 }}>
        {toast.msg}
      </span>
    </div>
  );
}
