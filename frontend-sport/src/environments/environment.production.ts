export const environment = {
  production: true,
  // DÉVELOPPEMENT MOBILE : mettre l'IP du PC sur le réseau Wi-Fi (change à chaque redémarrage si DHCP).
  // Mettre à jour en même temps que app.qr.verification.base-url dans application.properties.
  // Script rapide : .\update-ip.ps1 192.168.1.XX (à la racine du projet)
  // PRODUCTION : mettre le domaine définitif, ex: 'https://api.salle-dasc.ugb.edu.sn'
  apiBase: 'http://10.0.2.2:8080',
  googleClientId: '541615514738-9fbs8lv1h2aots71ojdhctnk1d6l11ig.apps.googleusercontent.com',
  firebase: {
    apiKey: 'AIzaSyAKr2V1Pg6r5U3fmhOyUdjZfV9G9wPxeAg',
    projectId: 'dasc-sport-ugb-3552a',
    storageBucket: 'dasc-sport-ugb-3552a.firebasestorage.app',
    messagingSenderId: '638861439945',
    appId: '1:638861439945:android:aa3e7daa316476aeda2e18'
  }
};
