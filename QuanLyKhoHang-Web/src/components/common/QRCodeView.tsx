import React, { useState, useEffect, useRef } from 'react';
import QRCode from 'qrcode';
import { Printer, Copy, Check, QrCode as QrIcon } from 'lucide-react';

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

  const handlePrint = () => {
    const printWindow = window.open('', '_blank', 'width=600,height=700');
    if (!printWindow) return;

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>In Mã QR - ${title || value}</title>
          <style>
            @page { size: auto; margin: 15mm; }
            body {
              font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
              display: flex;
              flex-direction: column;
              align-items: center;
              justify-content: center;
              padding: 24px;
              color: #0f172a;
              text-align: center;
            }
            .card {
              border: 2px dashed #94a3b8;
              border-radius: 12px;
              padding: 24px 32px;
              max-width: 340px;
              box-sizing: border-box;
            }
            .header {
              font-size: 13px;
              text-transform: uppercase;
              letter-spacing: 1px;
              font-weight: 700;
              color: #0284c7;
              margin-bottom: 6px;
            }
            .title {
              font-size: 18px;
              font-weight: 800;
              margin-bottom: 4px;
            }
            .subtitle {
              font-size: 13px;
              color: #64748b;
              margin-bottom: 16px;
            }
            .qr-box {
              background: #ffffff;
              padding: 12px;
              display: inline-block;
              border-radius: 8px;
              box-shadow: 0 1px 4px rgba(0,0,0,0.12);
            }
            .qr-box img {
              width: 240px;
              height: 240px;
              display: block;
            }
            .code-text {
              margin-top: 12px;
              font-family: monospace;
              font-size: 13px;
              font-weight: 700;
              background: #f1f5f9;
              padding: 4px 10px;
              border-radius: 4px;
              display: inline-block;
            }
            .footer {
              margin-top: 14px;
              font-size: 11px;
              color: #94a3b8;
            }
          </style>
        </head>
        <body>
          <div class="card">
            <div class="header">Smart Warehouse System</div>
            <div class="title">${title || 'Mã Định Danh QR'}</div>
            ${subtitle ? `<div class="subtitle">${subtitle}</div>` : ''}
            <div class="qr-box">
              <img src="${dataUrl}" alt="QR Code" />
            </div>
            <div>
              <span class="code-text">${value}</span>
            </div>
            ${caption ? `<div style="font-size: 12px; color: #475569; margin-top: 8px;">${caption}</div>` : ''}
            <div class="footer">Quét mã bằng Mobile App để xem chi tiết tức thì</div>
          </div>
          <script>
            window.onload = function() {
              window.print();
              setTimeout(() => window.close(), 500);
            };
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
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

      {/* Quick Controls */}
      {showControls && (
        <div className="flex items-center gap-2 mt-4 pt-3 border-t border-slate-100 w-full justify-center">
          <button
            onClick={handlePrint}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 transition-all cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-slate-600" />
            In Tem Mã QR
          </button>
        </div>
      )}
    </div>
  );
}
