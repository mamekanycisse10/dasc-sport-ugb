import { Component, inject, signal, computed, OnInit, OnDestroy, HostListener } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet, Router, NavigationError } from '@angular/router';
import { NgClass, DatePipe } from '@angular/common';
import { Subscription } from 'rxjs';
import { filter } from 'rxjs/operators';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { MessageService } from '../../core/services/message.service';
import { UtilisateurService } from '../../core/services/utilisateur.service';
import { LanguageService } from '../../core/services/language.service';
import { CultureNotificationService } from '../../core/services/culture-notification.service';
import { IconComponent } from '../../shared/ui/icon/icon.component';

@Component({
  selector: 'app-etudiant-layout',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, RouterOutlet, NgClass, DatePipe, IconComponent],
  templateUrl: './etudiant-layout.component.html',
  styleUrls: ['./etudiant-layout.component.css']
})
export class EtudiantLayoutComponent implements OnInit, OnDestroy {
  authService = inject(AuthService);
  private toastService = inject(ToastService);
  messageService = inject(MessageService);
  lang = inject(LanguageService);
  private utilisateurService = inject(UtilisateurService);
  private router = inject(Router);
  cultureNotif = inject(CultureNotificationService);

  private refreshInterval: any;
  private heartbeatInterval: any;
  private navErrorSub?: Subscription;

  sidebarOpen = signal(false);
  notifOpen = signal(false);

  // Réponses aux messages admin (canal existant)
  reponsesRecues = this.messageService.reponsesNonLues;

  // Compteur total : réponses messages + nouveaux événements culturels
  notifCount = computed(() =>
    this.reponsesRecues().length + this.cultureNotif.nouveauCount()
  );

  ngOnInit(): void {
    this.messageService.refreshReponsesNonLues();
    this.refreshInterval = setInterval(() => this.messageService.refreshReponsesNonLues(), 30000);
    this.utilisateurService.heartbeat().subscribe();
    this.heartbeatInterval = setInterval(() => this.utilisateurService.heartbeat().subscribe(), 120_000);
    // Le CultureNotificationService gère son propre polling (singleton auto-poll)

    // Capture les erreurs de navigation pour afficher un toast diagnostique
    this.navErrorSub = this.router.events
      .pipe(filter((e): e is NavigationError => e instanceof NavigationError))
      .subscribe(e => {
        console.error('[EtudiantLayout] Navigation error:', e.url, e.error);
        this.toastService.error(this.lang.t('nav.error'));
      });
  }

  ngOnDestroy(): void {
    clearInterval(this.refreshInterval);
    clearInterval(this.heartbeatInterval);
    this.navErrorSub?.unsubscribe();
  }

  toggleNotif(): void { this.notifOpen.update(v => !v); }

  // Appelé quand l'utilisateur clique sur une notification culturelle dans la cloche
  onCultureNotifClick(): void {
    this.notifOpen.set(false);
    this.cultureNotif.marquerVu();
    this.router.navigate(['/culture']);
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: Event): void {
    const target = event.target as HTMLElement;
    if (!target.closest('.notif-wrapper')) {
      this.notifOpen.set(false);
    }
  }

  toggleSidebar(): void { this.sidebarOpen.update(v => !v); }
  closeSidebar(): void { this.sidebarOpen.set(false); }


  logout(): void {
    this.authService.logout();
    this.toastService.info(this.lang.t('etudiant.toast_logout'));
    this.router.navigate(['/home']);
  }

  getInitials(): string {
    const u = this.authService.currentUser();
    if (!u) return '?';
    return `${u.prenom?.charAt(0) || ''}${u.nom?.charAt(0) || ''}`.toUpperCase();
  }

  getFullName(): string {
    const u = this.authService.currentUser();
    if (!u) return '';
    return `${u.prenom} ${u.nom}`;
  }
}
