export const environment = {
  production: true,
  // DÉVELOPPEMENT MOBILE : mettre l'IP du PC sur le réseau Wi-Fi (change à chaque redémarrage si DHCP).
  // Mettre à jour en même temps que app.qr.verification.base-url dans application.properties.
  // Script rapide : .\update-ip.ps1 192.168.1.XX (à la racine du projet)
  // PRODUCTION : mettre le domaine définitif, ex: 'https://api.salle-dasc.ugb.edu.sn'
  apiBase: 'http://192.168.1.16:8080',
  googleClientId: '541615514738-9fbs8lv1h2aots71ojdhctnk1d6l11ig.apps.googleusercontent.com'
};
