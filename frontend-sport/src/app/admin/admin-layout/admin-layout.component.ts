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
