import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'sn.dasc.application',
  appName: 'DASC',
  webDir: 'dist/frontend-sport/browser',
  server: {
    androidScheme: 'http'
  },
  plugins: {
    FirebaseAuthentication: {
      skipNativeAuth: false,
      providers: ['google.com']
    }
  }
};

export default config;
