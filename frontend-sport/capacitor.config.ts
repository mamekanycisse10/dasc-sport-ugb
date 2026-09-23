import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'sn.dasc.application',
  appName: 'DASC',
  webDir: 'dist/frontend-sport/browser',
  server: {
    // 'http' est requis pour le développement car Spring Boot tourne en HTTP.
    // En production avec HTTPS, changer en 'https' et mettre à jour environment.production.ts.
    androidScheme: 'http'
  }
};

export default config;
