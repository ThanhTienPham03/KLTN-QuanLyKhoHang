import React, { useEffect, useRef } from 'react';
import { StyleProp, ViewStyle } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';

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

export const isSystemScannerSupported = (): boolean => {
  try {
    return Boolean(CameraView.isModernBarcodeScannerAvailable);
  } catch {
    return false;
  }
};

export async function launchSystemBarcodeScanner(barcodeTypes: string[]): Promise<boolean> {
  try {
    if (CameraView.isModernBarcodeScannerAvailable) {
      await CameraView.launchScanner({
        barcodeTypes: barcodeTypes as any,
      });
      return true;
    }
  } catch {
    // Fallback handled by caller
  }
  return false;
}

export function useSystemBarcodeListener(
  enabled: boolean,
  onScanned: (event: BarcodeScanEvent) => void
) {
  const onScannedRef = useRef(onScanned);
  onScannedRef.current = onScanned;

  useEffect(() => {
    if (!enabled) return;
    let sub: any;
    try {
      if (CameraView.isModernBarcodeScannerAvailable) {
        sub = CameraView.onModernBarcodeScanned(async (event: any) => {
          try {
            await CameraView.dismissScanner();
          } catch {
            // ignore
          }
          if (event?.data) {
            onScannedRef.current({ data: String(event.data) });
          }
        });
      }
    } catch {
      // ignore
    }
    return () => {
      try {
        sub?.remove?.();
      } catch {
        // ignore
      }
    };
  }, [enabled]);
}

export function usePlatformCameraPermission() {
  return useCameraPermissions();
}

export default function PlatformBarcodeScanner({
  style,
  torch = false,
  paused = false,
  barcodeTypes = ['qr'],
  onBarcodeScanned,
}: PlatformBarcodeScannerProps) {
  return (
    <CameraView
      style={style}
      facing="back"
      enableTorch={torch}
      barcodeScannerSettings={{
        barcodeTypes: barcodeTypes as any,
      }}
      onBarcodeScanned={
        paused || !onBarcodeScanned
          ? undefined
          : (event) => onBarcodeScanned({ data: event.data })
      }
    />
  );
}
