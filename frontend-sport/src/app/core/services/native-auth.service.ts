import { Injectable } from '@angular/core';
import { Capacitor } from '@capacitor/core';

@Injectable({ providedIn: 'root' })
export class NativeAuthService {

  isNative(): boolean {
    return Capacitor.isNativePlatform();
  }

  /**
   * Sur Android/iOS : utilise Firebase Auth pour obtenir le Google ID Token.
   * Retourne le Google ID Token (credential.idToken) — identique au token GIS —
   * envoyé ensuite à /api/auth/google sans modifier le backend.
   */
  async signInWithGoogle(): Promise<string> {
    if (!this.isNative()) {
      throw new Error('NativeAuthService uniquement disponible sur Android/iOS');
    }

    // Import dynamique pour éviter l'erreur si le plugin n'est pas installé en mode web
    const { FirebaseAuthentication } = await import('@capacitor-firebase/authentication');

    const result = await FirebaseAuthentication.signInWithGoogle();

    const idToken = result.credential?.idToken;
    if (!idToken) {
      throw new Error('Impossible de récupérer le Google ID Token depuis Firebase');
    }

    // Déconnexion Firebase locale — on gère la session côté backend avec JWT DASC
    await FirebaseAuthentication.signOut();

    return idToken;
  }
}
