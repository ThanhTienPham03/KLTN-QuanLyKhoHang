import { Alert, AlertButton, Platform } from 'react-native';

/**
 * Cross-platform alert that works on both Native (Alert.alert) and React Native Web
 * (where Alert.alert is a no-op).
 */
export function showPlatformAlert(
  title: string,
  message?: string,
  buttons?: AlertButton[]
): void {
  if (Platform.OS !== 'web') {
    Alert.alert(title, message, buttons);
    return;
  }

  const text = message ? `${title}\n\n${message}` : title;

  if (!buttons || buttons.length <= 1) {
    if (typeof window !== 'undefined' && typeof window.alert === 'function') {
      window.alert(text);
    }
    buttons?.[0]?.onPress?.();
    return;
  }

  const confirmBtn =
    buttons.find((b) => b.style === 'destructive') ||
    buttons.find((b) => b.style !== 'cancel') ||
    buttons[buttons.length - 1];
  const cancelBtn = buttons.find((b) => b.style === 'cancel');

  if (typeof window !== 'undefined' && typeof window.confirm === 'function') {
    const confirmed = window.confirm(text);
    if (confirmed) {
      confirmBtn?.onPress?.();
    } else {
      cancelBtn?.onPress?.();
    }
  } else {
    confirmBtn?.onPress?.();
  }
}
