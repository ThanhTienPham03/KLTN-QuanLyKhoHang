import React, { useEffect, useId, useRef, useState } from 'react';
import { ActivityIndicator, StyleProp, StyleSheet, Text, TouchableOpacity, View, ViewStyle } from 'react-native';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';

export interface BarcodeScanEvent {
  data: string;
}

export interface PlatformBarcodeScannerProps {
  style?: StyleProp<ViewStyle>;
  torch?: boolean;
  paused?: boolean;
  barcodeTypes?: string[];
  onBarcodeScanned?: (event: BarcodeScanEvent) => void;
}

const FORMAT_MAP: Record<string, Html5QrcodeSupportedFormats> = {
  qr: Html5QrcodeSupportedFormats.QR_CODE,
  aztec: Html5QrcodeSupportedFormats.AZTEC,
  codabar: Html5QrcodeSupportedFormats.CODABAR,
  code39: Html5QrcodeSupportedFormats.CODE_39,
  code93: Html5QrcodeSupportedFormats.CODE_93,
  code128: Html5QrcodeSupportedFormats.CODE_128,
  datamatrix: Html5QrcodeSupportedFormats.DATA_MATRIX,
  itf: Html5QrcodeSupportedFormats.ITF,
  ean13: Html5QrcodeSupportedFormats.EAN_13,
  ean8: Html5QrcodeSupportedFormats.EAN_8,
  pdf417: Html5QrcodeSupportedFormats.PDF_417,
  upc_a: Html5QrcodeSupportedFormats.UPC_A,
  upc_e: Html5QrcodeSupportedFormats.UPC_E,
};

export const isSystemScannerSupported = (): boolean => false;

export async function launchSystemBarcodeScanner(_barcodeTypes: string[]): Promise<boolean> {
  return false;
}

export function useSystemBarcodeListener(
  _enabled: boolean,
  _onScanned: (event: BarcodeScanEvent) => void
) {
  // System scanner is native-only; web uses the inline HTML5 camera stream.
}

export function usePlatformCameraPermission() {
  const permission = {
    granted: true,
    canAskAgain: true,
    expires: 'never' as const,
    status: 'granted' as const,
  };
  const requestPermission = async () => permission;
  return [permission, requestPermission] as const;
}

function mapFormats(barcodeTypes?: string[]): Html5QrcodeSupportedFormats[] {
  if (!barcodeTypes || barcodeTypes.length === 0) {
    return [Html5QrcodeSupportedFormats.QR_CODE];
  }
  const mapped = barcodeTypes
    .map((t) => FORMAT_MAP[t.toLowerCase()])
    .filter((f): f is Html5QrcodeSupportedFormats => f !== undefined);
  return mapped.length > 0 ? Array.from(new Set(mapped)) : [Html5QrcodeSupportedFormats.QR_CODE];
}

function formatCameraError(err: any): string {
  const msg = String(err?.message || err || '');
  if (!window.isSecureContext) {
    return 'Trình duyệt yêu cầu kết nối HTTPS để bật Camera.';
  }
  if (/NotAllowedError|Permission/i.test(msg)) {
    return 'Bạn đã từ chối quyền Camera. Hãy cấp quyền Camera cho trình duyệt và bấm Thử lại.';
  }
  if (/NotFoundError|DevicesNotFound/i.test(msg)) {
    return 'Không tìm thấy thiết bị Camera trên máy này.';
  }
  if (/NotReadableError|TrackStartError/i.test(msg)) {
    return 'Camera đang được ứng dụng khác sử dụng.';
  }
  return 'Không thể khởi động Camera trên trình duyệt. Hãy thử lại hoặc dùng nút Nhập mã.';
}

export default function PlatformBarcodeScanner({
  style,
  torch = false,
  paused = false,
  barcodeTypes = ['qr'],
  onBarcodeScanned,
}: PlatformBarcodeScannerProps) {
  const reactId = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const containerId = `techwms-web-scanner-${reactId}`;

  const [isStarting, setIsStarting] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [retryToken, setRetryToken] = useState(0);

  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  const torchRef = useRef(torch);
  torchRef.current = torch;

  const onScannedRef = useRef(onBarcodeScanned);
  onScannedRef.current = onBarcodeScanned;

  const scannerRef = useRef<Html5Qrcode | null>(null);
  const formatsKey = (barcodeTypes || ['qr']).join(',');

  // Ensure the injected <video> fills the viewport smoothly on iOS Safari & mobile Chrome.
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const styleId = `${containerId}-css`;
    if (document.getElementById(styleId)) return;
    const styleEl = document.createElement('style');
    styleEl.id = styleId;
    styleEl.textContent = `
      #${containerId} {
        position: relative;
        width: 100%;
        height: 100%;
        overflow: hidden;
        background: #000;
      }
      #${containerId} video {
        width: 100% !important;
        height: 100% !important;
        object-fit: cover !important;
        display: block !important;
      }
    `;
    document.head.appendChild(styleEl);
    return () => {
      styleEl.remove();
    };
  }, [containerId]);

  useEffect(() => {
    let cancelled = false;
    let started = false;
    const formats = mapFormats(formatsKey ? formatsKey.split(',') : ['qr']);
    const scanner = new Html5Qrcode(containerId, {
      formatsToSupport: formats,
      useBarCodeDetectorIfSupported: true,
      verbose: false,
    });
    scannerRef.current = scanner;

    const handleDecode = (decodedText: string) => {
      if (cancelled || pausedRef.current) return;
      onScannedRef.current?.({ data: decodedText });
    };

    const startCamera = async () => {
      setIsStarting(true);
      setErrorMsg(null);
      const scanConfig = { fps: 12, disableFlip: false };

      try {
        await scanner.start({ facingMode: 'environment' }, scanConfig, handleDecode, () => {});
        started = true;
      } catch (primaryErr) {
        if (cancelled) return;
        try {
          const cameras = await Html5Qrcode.getCameras();
          if (!cameras || cameras.length === 0) {
            throw primaryErr;
          }
          const preferred =
            cameras.find((c) => /back|rear|environment/i.test(c.label || '')) ||
            cameras[cameras.length - 1];
          await scanner.start(preferred.id, scanConfig, handleDecode, () => {});
          started = true;
        } catch (fallbackErr) {
          if (!cancelled) {
            setErrorMsg(formatCameraError(fallbackErr));
          }
        }
      } finally {
        if (!cancelled) {
          setIsStarting(false);
          if (started && torchRef.current) {
            scanner
              .applyVideoConstraints({ advanced: [{ torch: true }] } as any)
              .catch(() => {});
          }
        } else if (started) {
          scanner
            .stop()
            .then(() => scanner.clear())
            .catch(() => {});
        }
      }
    };

    void startCamera();

    return () => {
      cancelled = true;
      scannerRef.current = null;
      if (started || scanner.isScanning) {
        scanner
          .stop()
          .then(() => {
            try {
              scanner.clear();
            } catch {
              // ignore
            }
          })
          .catch(() => {});
      } else {
        try {
          scanner.clear();
        } catch {
          // ignore
        }
      }
    };
  }, [containerId, formatsKey, retryToken]);

  useEffect(() => {
    const scanner = scannerRef.current;
    if (!scanner || !scanner.isScanning) return;
    scanner
      .applyVideoConstraints({ advanced: [{ torch }] } as any)
      .catch(() => {
        // Torch constraint is unsupported on iOS Safari; ignore silently.
      });
  }, [torch]);

  return (
    <View style={[styles.wrapper, style]}>
      {React.createElement('div', {
        id: containerId,
        style: {
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
        },
      })}

      {isStarting && !errorMsg && (
        <View style={styles.overlayState}>
          <ActivityIndicator size="large" color="#10b981" />
          <Text style={styles.stateText}>Đang bật Camera trình duyệt...</Text>
        </View>
      )}

      {errorMsg && (
        <View style={styles.overlayState}>
          <Text style={styles.errorText}>{errorMsg}</Text>
          <TouchableOpacity
            style={styles.retryBtn}
            onPress={() => setRetryToken((t) => t + 1)}
          >
            <Text style={styles.retryBtnText}>Thử bật lại Camera</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    backgroundColor: '#000000',
    overflow: 'hidden',
  },
  overlayState: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.88)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 28,
    zIndex: 20,
  },
  stateText: {
    color: '#cbd5e1',
    marginTop: 12,
    fontSize: 14,
    textAlign: 'center',
  },
  errorText: {
    color: '#fca5a5',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 16,
  },
  retryBtn: {
    backgroundColor: '#10b981',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
  },
  retryBtnText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 14,
  },
});
