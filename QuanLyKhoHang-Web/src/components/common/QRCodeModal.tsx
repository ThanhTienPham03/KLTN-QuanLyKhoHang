import React from 'react';
import { X, QrCode as QrIcon } from 'lucide-react';
import QRCodeView from './QRCodeView';

interface QRCodeModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  value: string;
  badgeText?: string;
  badgeColor?: 'blue' | 'emerald' | 'amber' | 'purple';
  caption?: string;
}

export default function QRCodeModal({
  isOpen,
  onClose,
  title,
  subtitle,
  value,
  badgeText,
  badgeColor = 'blue',
  caption,
}: QRCodeModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-sm bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden">
        {/* Header bar */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 bg-slate-50/70">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center">
              <QrIcon className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-800">Mã QR Định Danh</h4>
              <p className="text-[11px] text-slate-500">Quét tức thì bằng Mobile App</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200/50 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5">
          <QRCodeView
            value={value}
            size={190}
            title={title}
            subtitle={subtitle}
            caption={caption || 'Mã tương thích với thiết bị máy quét hoặc camera Mobile App'}
            badgeText={badgeText}
            badgeColor={badgeColor}
            showControls={true}
          />
        </div>
      </div>
    </div>
  );
}

