import React, { useState, useEffect, useRef } from 'react';
import QRCode from 'qrcode';
import { Copy, Check, QrCode as QrIcon } from 'lucide-react';

interface QRCodeViewProps {
  value: string;
  size?: number;
  title?: string;
  subtitle?: string;
  caption?: string;
  badgeText?: string;
  badgeColor?: 'blue' | 'emerald' | 'amber' | 'purple';
  showControls?: boolean;
}

export default function QRCodeView({
  value,
  size = 220,
  title,
  subtitle,
  caption,
  badgeText,
  badgeColor = 'blue',
  showControls = true,
}: QRCodeViewProps) {
  const [dataUrl, setDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let isMounted = true;
    QRCode.toDataURL(value, {
      width: size * 2, // 2x for Retina/HD displays so phone camera scans instantly
      margin: 2,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#000000',
        light: '#ffffff',
      },
    })
      .then((url) => {
        if (isMounted) setDataUrl(url);
      })
      .catch((err) => {
        console.error('Lỗi sinh mã QR chuẩn:', err);
      });

    return () => {
      isMounted = false;
    };
  }, [value, size]);

  const badgeClasses = {
    blue: 'bg-blue-50 text-blue-700 border-blue-200',
    emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    amber: 'bg-amber-50 text-amber-700 border-amber-200',
    purple: 'bg-purple-50 text-purple-700 border-purple-200',
  }[badgeColor];

  const handleCopy = () => {
    navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div ref={containerRef} className="flex flex-col items-center p-4 bg-white rounded-xl border border-slate-200 shadow-sm">
      {/* Header Badge */}
      {badgeText && (
        <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border mb-2.5 ${badgeClasses}`}>
          {badgeText}
        </span>
      )}

      {/* Title */}
      {title && <h3 className="text-base font-bold text-slate-800 text-center">{title}</h3>}
      {subtitle && <p className="text-xs text-slate-500 text-center mt-0.5 mb-3">{subtitle}</p>}

      {/* QR Image chuẩn quốc tế */}
      <div className="p-3 bg-white border border-slate-200 rounded-xl shadow-xs flex items-center justify-center">
        {dataUrl ? (
          <img
            src={dataUrl}
            alt="Mã QR định danh"
            width={size}
            height={size}
            className="rounded-md select-none"
            style={{ width: size, height: size }}
          />
        ) : (
          <div className="w-[180px] h-[180px] flex items-center justify-center text-slate-400">
            <QrIcon className="w-12 h-12 stroke-[1.5] animate-pulse" />
          </div>
        )}
      </div>

      {/* Raw Code Caption */}
      <div className="mt-3 flex items-center gap-1.5 bg-slate-50 px-3 py-1 rounded-md border border-slate-200">
        <span className="font-mono text-xs font-bold text-slate-700 select-all">{value}</span>
        <button
          onClick={handleCopy}
          title="Sao chép chuỗi mã"
          className="text-slate-400 hover:text-slate-600 transition-colors p-0.5"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
        </button>
      </div>

      {caption && <p className="text-[11px] text-slate-400 text-center mt-1.5">{caption}</p>}
    </div>
  );
}
