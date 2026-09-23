import { Injectable } from '@angular/core';
import { Capacitor } from '@capacitor/core';

@Injectable({ providedIn: 'root' })
export class PushService {
  private initialized = false;

  async init(): Promise<void> {
    if (this.initialized || !Capacitor.isNativePlatform()) return;
    this.initialized = true;

    // Dynamic import to avoid breaking the web build
    const { PushNotifications } = await import('@capacitor/push-notifications');

    const permission = await PushNotifications.requestPermissions();
    if (permission.receive !== 'granted') return;

    await PushNotifications.register();

    PushNotifications.addListener('registration', token => {
      // TODO Phase Firebase: envoyer token au backend pour cibler cet appareil
      console.log('[Push] Device token:', token.value);
    });

    PushNotifications.addListener('registrationError', err => {
      console.error('[Push] Registration error:', err.error);
    });

    PushNotifications.addListener('pushNotificationReceived', notification => {
      console.log('[Push] Notification reçue:', notification);
    });

    PushNotifications.addListener('pushNotificationActionPerformed', action => {
      console.log('[Push] Action:', action.actionId, action.notification);
    });
  }
}
