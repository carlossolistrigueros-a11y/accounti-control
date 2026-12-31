import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { StatusBar, Style } from '@capacitor/status-bar';

export function isNativeAndroid() {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
}

export async function updateNativeStatusBarColor(hexColor) {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await StatusBar.setStyle({ style: Style.Dark });
    await StatusBar.setBackgroundColor({ color: hexColor || '#1d4ed8' });
  } catch {
    // ignore on unsupported devices
  }
}

export async function initNativeShell(onBackPress, initialColor = '#1d4ed8') {
  if (Capacitor.isNativePlatform()) {
    await updateNativeStatusBarColor(initialColor);
    try {
      App.addListener('backButton', ({ canGoBack }) => {
        const handled = onBackPress?.();
        if (!handled) {
          if (canGoBack) window.history.back();
          else App.exitApp();
        }
      });
    } catch {
      // ignore
    }
  }

  if (!Capacitor.isNativePlatform() && 'serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }
}

export async function hapticFeedback(type = 'tap', enabled = true) {
  if (!enabled || !Capacitor.isNativePlatform()) return;
  try {
    if (type === 'success') await Haptics.notification({ type: NotificationType.Success });
    else if (type === 'error') await Haptics.notification({ type: NotificationType.Error });
    else await Haptics.impact({ style: ImpactStyle.Light });
  } catch {
    // ignore
  }
}
