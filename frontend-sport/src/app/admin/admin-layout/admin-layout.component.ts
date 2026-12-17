import { Component, inject, signal, computed, OnInit, OnDestroy, HostListener } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet, Router } from '@angular/router';
import { NgIf, NgClass, DatePipe } from '@angular/common';
import { AuthService } from '../../core/services/auth.service';
import { MessageService } from '../../core/services/message.service';
import { NotificationService, Notification } from '../../core/services/notification.service';
import { ToastService } from '../../core/services/toast.service';
import { UtilisateurService } from '../../core/services/utilisateur.service';
import { LanguageService } from '../../core/services/language.service';
import { InscriptionService } from '../../core/services/inscription.service';
import { IconComponent } from '../../shared/ui/icon/icon.component';

export interface AdminSearchItem {
  route: string;
  labelKey: string;
  keywords: string;
}

@Component({
  selector: 'app-admin-layout',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, RouterOutlet, NgIf, NgClass, DatePipe, IconComponent],
  templateUrl: './admin-layout.component.html',
  styleUrls: ['./admin-layout.component.css']
})
export class AdminLayoutComponent implements OnInit, OnDestroy {
  authService = inject(AuthService);
  messageService = inject(MessageService);
  private notificationService = inject(NotificationService);
  private toastService = inject(ToastService);
  private utilisateurService = inject(UtilisateurService);
  private inscriptionService = inject(InscriptionService);
  private router = inject(Router);
  lang = inject(LanguageService);

  private heartbeatInterval: ReturnType<typeof setInterval> | null = null;
  private refreshInterval: ReturnType<typeof setInterval> | null = null;

  sidebarOpen = signal(false);
  notifications = signal<Notification[]>([]);
  notifOpen = signal(false);
  notifCount = signal(0);
  notifNonLues = computed(() => this.notifications().filter(n => !n.lu));
  inscriptionsEnAttente = signal(0);

  // Dérivé du signal partagé MessageService.messagesNonLus, mis à jour instantanément
  // dès que l'admin ouvre/lit un message (pas seulement au prochain rafraîchissement).
  messagesNonLus = computed(() => this.messageService.messagesNonLus().length);

  private readonly searchCatalog: AdminSearchItem[] = [
    { route: '/admin/dashboard', labelKey: 'admin.nav.dashboard', keywords: 'dashboard accueil stats kpi tableau bord' },
    { route: '/admin/etudiants', labelKey: 'admin.nav.students', keywords: 'etudiants students membres members' },
    { route: '/admin/activites', labelKey: 'admin.nav.activities', keywords: 'activites activities sport' },
    { route: '/admin/inscriptions-activites', labelKey: 'admin.nav.inscriptions', keywords: 'inscriptions demandes pending activites' },
    { route: '/admin/coachs', labelKey: 'admin.nav.coaches', keywords: 'coachs coaches entraineurs trainers' },
    { route: '/admin/reservations', labelKey: 'admin.nav.reservations', keywords: 'reservations bookings salle terrain espace' },
    { route: '/admin/mensualites', labelKey: 'admin.nav.mensualites', keywords: 'mensualites paiements payments wave qr' },
    { route: '/admin/messages', labelKey: 'admin.nav.messages', keywords: 'messages chat support' },
    { route: '/admin/annonces', labelKey: 'admin.nav.announcements', keywords: 'annonces announcements news' },
    { route: '/admin/temoignages', labelKey: 'admin.nav.temoignages', keywords: 'temoignages testimonials avis reviews' },
    { route: '/admin/evenements-culturels', labelKey: 'admin.nav.evenements_culturels', keywords: 'culture evenements events culturel' },
    { route: '/admin/verification-carte', labelKey: 'admin.nav.verification_carte', keywords: 'carte card qr verification scan membre' },
    { route: '/admin/historique', labelKey: 'admin.nav.history', keywords: 'historique history logs audit' },
    { route: '/admin/utilisateurs', labelKey: 'admin.nav.users', keywords: 'utilisateurs users comptes roles accounts' }
  ];

  searchQuery = signal('');
  searchOpen = signal(false);

  searchResults = computed(() => {
    // Dépendance explicite sur la langue pour recalculer les libellés au switch FR/EN
    this.lang.currentLang();
    const q = this.searchQuery().trim().toLowerCase();
    if (!q) return [];
    return this.searchCatalog.filter(item => {
      const label = this.lang.t(item.labelKey).toLowerCase();
      return label.includes(q) || item.keywords.toLowerCase().includes(q) || item.route.toLowerCase().includes(q);
    });
  });

  ngOnInit(): void {
    this.messageService.refreshMessagesNonLus();
    this.loadNotifications();
    this.loadInscriptionsEnAttente();
    this.refreshInterval = setInterval(() => {
      this.messageService.refreshMessagesNonLus();
      this.loadNotifications();
      this.loadInscriptionsEnAttente();
    }, 30000);
    this.utilisateurService.heartbeat().subscribe();
    this.heartbeatInterval = setInterval(() => this.utilisateurService.heartbeat().subscribe(), 120_000);
  }

  ngOnDestroy(): void {
    if (this.heartbeatInterval) clearInterval(this.heartbeatInterval);
    if (this.refreshInterval) clearInterval(this.refreshInterval);
  }

  loadInscriptionsEnAttente(): void {
    this.inscriptionService.findAll().subscribe({
      next: data => this.inscriptionsEnAttente.set(data.filter(i => i.statut === 'EN_ATTENTE').length),
      error: () => {}
    });
  }

  loadNotifications(): void {
    this.notificationService.findAll().subscribe({
      next: data => {
        this.notifications.set(data);
        this.notifCount.set(data.filter(n => !n.lu).length);
      },
      error: () => {}
    });
  }

  ouvrirNotification(n: Notification): void {
    if (n.lu) return;
    this.notificationService.markAsLu(n.id).subscribe({
      next: () => {
        this.notifications.update(list => list.map(x => x.id === n.id ? { ...x, lu: true } : x));
        this.notifCount.update(c => Math.max(0, c - 1));
      },
      error: () => {}
    });
  }

  toutMarquerCommeLu(): void {
    this.notificationService.markAllAsLu().subscribe({
      next: () => {
        this.notifications.update(list => list.map(x => ({ ...x, lu: true })));
        this.notifCount.set(0);
      },
      error: () => {}
    });
  }

  toggleNotif(): void {
    this.notifOpen.update(v => !v);
  }

  closeNotif(): void {
    this.notifOpen.set(false);
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: Event): void {
    const target = event.target as HTMLElement;
    if (!target.closest('.notif-wrapper')) {
      this.notifOpen.set(false);
    }
    if (!target.closest('.topbar-search')) {
      this.searchOpen.set(false);
    }
  }

  onSearchInput(value: string): void {
    this.searchQuery.set(value);
    this.searchOpen.set(value.trim().length > 0);
  }

  onSearchKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      this.searchOpen.set(false);
      return;
    }
    if (event.key === 'Enter') {
      const first = this.searchResults()[0];
      if (first) {
        event.preventDefault();
        this.selectSearchItem(first);
      }
    }
  }

  selectSearchItem(item: AdminSearchItem): void {
    this.router.navigate([item.route]);
    this.searchQuery.set('');
    this.searchOpen.set(false);
  }

  getNotifIcon(type: string): string {
    switch (type) {
      case 'CONNEXION': return '🔑';
      case 'CREATION': return '➕';
      case 'MODIFICATION': return '✏️';
      case 'SUPPRESSION': return '🗑️';
      case 'MESSAGE': return '💬';
      default: return '🔔';
    }
  }

  toggleSidebar(): void {
    this.sidebarOpen.update(v => !v);
  }

  closeSidebar(): void {
    this.sidebarOpen.set(false);
  }


  reloadPage(): void {
    window.location.reload();
  }

  logout(): void {
    this.authService.logout();
    this.toastService.info(this.lang.t('admin.toast_logout'));
    this.router.navigate(['/home']);
  }

  getInitials(): string {
    const user = this.authService.currentUser();
    if (!user) return 'A';
    return `${user.prenom?.charAt(0) || ''}${user.nom?.charAt(0) || ''}`.toUpperCase();
  }

  getFullName(): string {
    const user = this.authService.currentUser();
    if (!user) return 'Administrateur';
    return `${user.prenom} ${user.nom}`;
  }
}
