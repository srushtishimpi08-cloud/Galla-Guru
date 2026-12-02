import type { SmartAlert } from '../types/shop.ts';

const SENT_ALERTS_KEY = 'gg_notified_alerts';

export function isNotificationSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export async function requestAlertPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (!isNotificationSupported()) return 'unsupported';
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

export function dispatchInventoryPushAlerts(alerts: SmartAlert[]): void {
  if (!isNotificationSupported() || Notification.permission !== 'granted') return;

  let sentMap: Record<string, number> = {};
  try {
    sentMap = JSON.parse(sessionStorage.getItem(SENT_ALERTS_KEY) || '{}') as Record<string, number>;
  } catch {
    sentMap = {};
  }

  const urgent = alerts.filter((a) => a.priority === 'critical' || a.priority === 'warning');
  const now = Date.now();
  let updated = false;

  for (const alert of urgent.slice(0, 3)) {
    const lastSent = sentMap[alert.key] || 0;
    if (now - lastSent > 1000 * 60 * 30) {
      try {
        new Notification(`Galla Guru: ${alert.title}`, {
          body: alert.detail,
          icon: '/pwa-192x192.png',
          tag: alert.key,
        });
        sentMap[alert.key] = now;
        updated = true;
      } catch {
        // Ignore if browser blocks Notification constructor in iframe
      }
    }
  }

  if (updated) {
    try {
      sessionStorage.setItem(SENT_ALERTS_KEY, JSON.stringify(sentMap));
    } catch {
      // Ignore
    }
  }
}
