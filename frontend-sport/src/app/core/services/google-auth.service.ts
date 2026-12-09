import { Injectable } from '@angular/core';

declare global {
  interface Window {
    google: {
      accounts: {
        id: {
          initialize: (config: Record<string, unknown>) => void;
          prompt: (callback?: (notification: any) => void) => void;
          disableAutoSelect: () => void;
          revoke: (email: string, callback: () => void) => void;
        };
      };
    };
  }
}

@Injectable({ providedIn: 'root' })
export class GoogleAuthAngularService {
  private scriptLoaded = false;
  private scriptLoading: Promise<void> | null = null;

  // Évite d'appeler initialize() plusieurs fois (singleton GIS)
  private initialized = false;
  // Évite les appels prompt() simultanés
  private promptPending = false;

  loadScript(): Promise<void> {
    if (this.scriptLoaded) return Promise.resolve();
    if (this.scriptLoading) return this.scriptLoading;
    if (typeof document === 'undefined') return Promise.resolve();

    this.scriptLoading = new Promise<void>((resolve, reject) => {
      if (document.getElementById('gsi-client')) {
        this.scriptLoaded = true;
        resolve();
        return;
      }
      const script = document.createElement('script');
      script.id = 'gsi-client';
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      script.onload = () => { this.scriptLoaded = true; resolve(); };
      script.onerror = () => reject(new Error('Impossible de charger Google Sign-In'));
      document.head.appendChild(script);
    });

    return this.scriptLoading;
  }

  init(clientId: string, onCredential: (idToken: string) => void): void {
    if (this.initialized) return; // GIS ne doit être initialisé qu'une seule fois
    this.initialized = true;

    window.google.accounts.id.initialize({
      client_id: clientId,
      callback: (response: { credential: string }) => {
        this.promptPending = false;
        if (response.credential) onCredential(response.credential);
      },
      use_fedcm_for_prompt: true,   // Chrome 120+ : utilise FedCM natif
      auto_select: false,
      cancel_on_tap_outside: true
    });
  }

  showPrompt(onNotDisplayed?: () => void): boolean {
    if (this.promptPending) return false; // déjà en attente
    this.promptPending = true;
    window.google.accounts.id.prompt((notification: any) => {
      if (notification.isNotDisplayed() || notification.isSkippedMoment()) {
        this.promptPending = false;
        if (onNotDisplayed) onNotDisplayed();
      }
    });
    // Verrou de sécurité : libère après 30s si FedCM est fermé sans callback
    setTimeout(() => { this.promptPending = false; }, 30000);
    return true;
  }

  releasePrompt(): void {
    this.promptPending = false;
  }
}
