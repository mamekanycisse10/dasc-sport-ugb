import { Routes } from '@angular/router';
import { authGuard, adminGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  { path: '', redirectTo: '/home', pathMatch: 'full' },
  {
    path: 'home',
    canActivate: [authGuard],
    loadComponent: () => import('./public/home/home.component').then(m => m.HomeComponent)
  },
  {
    path: 'activites',
    loadComponent: () => import('./public/activites/activites.component').then(m => m.ActivitesPublicComponent)
  },
  {
    // Page publique de vérification — ouverte par le téléphone lors du scan QR, sans auth
    path: 'verification-carte',
    loadComponent: () => import('./public/verification-carte-publique/verification-carte-publique.component').then(m => m.VerificationCartePubliqueComponent)
  },
  {
    path: 'coachs',
    loadComponent: () => import('./public/coachs/coachs.component').then(m => m.CoachsPublicComponent)
  },
  {
    path: 'contact',
    loadComponent: () => import('./public/contact/contact.component').then(m => m.ContactComponent)
  },
  {
    path: 'annonces',
    loadComponent: () => import('./public/annonces/annonces.component').then(m => m.AnnoncesPublicComponent)
  },
  {
    path: 'culture',
    loadComponent: () => import('./public/culture/culture.component').then(m => m.CultureComponent)
  },
  {
    path: 'auth',
    children: [
      {
        path: 'login',
        loadComponent: () => import('./auth/login/login.component').then(m => m.LoginComponent)
      },
      {
        path: 'register',
        loadComponent: () => import('./auth/register/register.component').then(m => m.RegisterComponent)
      },
      {
        path: 'forgot-password',
        loadComponent: () => import('./auth/forgot-password/forgot-password.component').then(m => m.ForgotPasswordComponent)
      },
      {
        path: 'reset-password',
        loadComponent: () => import('./auth/reset-password/reset-password.component').then(m => m.ResetPasswordComponent)
      }
    ]
  },
  {
    path: 'admin/login',
    loadComponent: () => import('./admin/login/admin-login.component').then(m => m.AdminLoginComponent)
  },
  {
    path: 'admin',
    canActivate: [adminGuard],
    loadComponent: () => import('./admin/admin-layout/admin-layout.component').then(m => m.AdminLayoutComponent),
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      {
        path: 'dashboard',
        loadComponent: () => import('./admin/dashboard/dashboard.component').then(m => m.DashboardComponent)
      },
      {
        path: 'etudiants',
        loadComponent: () => import('./admin/etudiants/etudiants.component').then(m => m.EtudiantsComponent)
      },
      {
        path: 'coachs',
        loadComponent: () => import('./admin/coachs/coachs.component').then(m => m.CoachsComponent)
      },
      {
        path: 'activites',
        loadComponent: () => import('./admin/activites/activites.component').then(m => m.ActivitesAdminComponent)
      },
      {
        path: 'reservations',
        loadComponent: () => import('./admin/reservations/reservations.component').then(m => m.ReservationsComponent)
      },
      {
        path: 'messages',
        loadComponent: () => import('./admin/messages/messages.component').then(m => m.MessagesAdminComponent)
      },
      {
        path: 'annonces',
        loadComponent: () => import('./admin/annonces/annonces.component').then(m => m.AnnoncesAdminComponent)
      },
      {
        path: 'historique',
        loadComponent: () => import('./admin/historique/historique.component').then(m => m.HistoriqueComponent)
      },
      {
        path: 'utilisateurs',
        loadComponent: () => import('./admin/utilisateurs/utilisateurs.component').then(m => m.UtilisateursComponent)
      },
      {
        path: 'inscriptions-activites',
        loadComponent: () => import('./admin/inscriptions-activites/inscriptions-activites.component').then(m => m.InscriptionsActivitesAdminComponent)
      },
      {
        path: 'temoignages',
        loadComponent: () => import('./admin/temoignages/temoignages.component').then(m => m.TemoignagesAdminComponent)
      },
      {
        path: 'mensualites',
        loadComponent: () => import('./admin/mensualites/mensualites.component').then(m => m.MensualitesAdminComponent)
      },
      {
        path: 'evenements-culturels',
        loadComponent: () => import('./admin/evenements-culturels/evenements-culturels.component').then(m => m.EvenementsCulturelsAdminComponent)
      },
      {
        path: 'verification-carte',
        loadComponent: () => import('./admin/verification-carte/verification-carte.component').then(m => m.VerificationCarteComponent)
      }
    ]
  },
  {
    path: 'espace-etudiant',
    canActivate: [authGuard],
    loadComponent: () => import('./etudiant/etudiant-layout/etudiant-layout.component').then(m => m.EtudiantLayoutComponent),
    children: [
      { path: '', redirectTo: 'profil', pathMatch: 'full' },
      {
        path: 'profil',
        loadComponent: () => import('./etudiant/profil/profil.component').then(m => m.ProfilComponent)
      },
      {
        path: 'reservations',
        loadComponent: () => import('./etudiant/reservations/reservations.component').then(m => m.EtudiantReservationsComponent)
      },
      {
        path: 'paiements',
        loadComponent: () => import('./etudiant/paiements/paiements.component').then(m => m.EtudiantPaiementsComponent)
      },
      {
        path: 'activites',
        loadComponent: () => import('./etudiant/activites/activites.component').then(m => m.EtudiantActivitesComponent)
      },
      {
        path: 'activites/:id',
        loadComponent: () => import('./etudiant/activite-detail/activite-detail.component').then(m => m.EtudiantActiviteDetailComponent)
      },
      {
        path: 'annonces',
        loadComponent: () => import('./etudiant/annonces/annonces.component').then(m => m.EtudiantAnnoncesComponent)
      },
      {
        path: 'messages',
        loadComponent: () => import('./etudiant/messages/messages.component').then(m => m.EtudiantMessagesComponent)
      },
      {
        path: 'historique',
        loadComponent: () => import('./etudiant/historique/historique.component').then(m => m.EtudiantHistoriqueComponent)
      },
      {
        path: 'payer-mensualite',
        loadComponent: () => import('./etudiant/payer-mensualite/payer-mensualite.component').then(m => m.PayerMensualiteComponent)
      },
      {
        path: 'carte-membre',
        loadComponent: () => import('./etudiant/carte-membre/carte-membre.component').then(m => m.EtudiantCarteMembreComponent)
      }
    ]
  },
  {
    path: 'deconnexion',
    loadComponent: () => import('./auth/deconnexion/deconnexion.component').then(m => m.DeconnexionComponent)
  },
  { path: '**', redirectTo: '/home' }
];
