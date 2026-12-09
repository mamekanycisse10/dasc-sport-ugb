import { Component, inject, signal, HostListener, OnInit } from '@angular/core';
import { RouterLink, RouterLinkActive, Router } from '@angular/router';
import { NgIf, NgClass } from '@angular/common';
import { AuthService } from '../../core/services/auth.service';
import { EtudiantService } from '../../core/services/etudiant.service';
import { LanguageService } from '../../core/services/language.service';
import { CultureNotificationService } from '../../core/services/culture-notification.service';
import { environment } from '../../../environments/environment';
import { IconComponent } from '../../shared/ui/icon/icon.component';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, NgIf, NgClass, IconComponent],
  templateUrl: './navbar.component.html',
  styleUrls: ['./navbar.component.css']
})
export class NavbarComponent implements OnInit {
  authService = inject(AuthService);
  private etudiantService = inject(EtudiantService);
  router = inject(Router);
  lang = inject(LanguageService);
  private cultureNotif = inject(CultureNotificationService);

  mobileMenuOpen = signal(false);
  userDropdownOpen = signal(false);
  userPhoto = signal<string | null>(null);
  langMenuOpen = signal(false);
  guestLangOpen = signal(false);

  // Badge sur le lien Culture — signal dérivé du service singleton (auto-poll 30s)
  cultureCount = this.cultureNotif.nouveauCount;

  ngOnInit(): void {
    const user = this.authService.currentUser();
    if (user?.userId) {
      this.etudiantService.findById(user.userId).subscribe({
        next: e => { if (e.photo) this.userPhoto.set(`${environment.apiBase}${e.photo}`); },
        error: () => {}
      });
    }
  }

  toggleMobileMenu(): void {
    this.mobileMenuOpen.update(v => !v);
    this.userDropdownOpen.set(false);
  }

  reloadPage(): void { window.location.reload(); }

  toggleUserDropdown(): void {
    this.userDropdownOpen.update(v => !v);
    this.langMenuOpen.set(false);
  }

  openLangMenu(): void { this.langMenuOpen.set(true); }
  closeLangMenu(): void { this.langMenuOpen.set(false); }


  logout(): void {
    this.authService.logout();
    this.userDropdownOpen.set(false);
    this.mobileMenuOpen.set(false);
    this.router.navigate(['/home']);
  }

  goToEspace(): void {
    this.userDropdownOpen.set(false);
    if (this.authService.isAdmin()) {
      this.router.navigate(['/admin/dashboard']);
    } else {
      this.router.navigate(['/espace-etudiant/profil']);
    }
  }

  getUserInitials(): string {
    const user = this.authService.currentUser();
    if (!user) return '?';
    return `${user.prenom?.charAt(0) || ''}${user.nom?.charAt(0) || ''}`.toUpperCase();
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: Event): void {
    const target = event.target as HTMLElement;
    if (!target.closest('.user-dropdown')) {
      this.userDropdownOpen.set(false);
    }
    if (!target.closest('.guest-lang-dropdown')) {
      this.guestLangOpen.set(false);
    }
  }
}
