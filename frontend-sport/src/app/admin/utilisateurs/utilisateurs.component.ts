import { Component, inject, signal, computed, OnInit, OnDestroy } from '@angular/core';
import { NgClass, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { UtilisateurService, Utilisateur } from '../../core/services/utilisateur.service';
import { AuthService } from '../../core/services/auth.service';
import { LanguageService } from '../../core/services/language.service';
import { environment } from '../../../environments/environment';
import { IconComponent } from '../../shared/ui/icon/icon.component';

type Filtre = 'tous' | 'en-ligne' | 'hors-ligne' | 'admin' | 'etudiants';

@Component({
  selector: 'app-utilisateurs',
  standalone: true,
  imports: [NgClass, DatePipe, FormsModule, IconComponent],
  templateUrl: './utilisateurs.component.html',
  styleUrls: ['./utilisateurs.component.css']
})
export class UtilisateursComponent implements OnInit, OnDestroy {
  readonly apiBase = environment.apiBase;
  private service = inject(UtilisateurService);
  private authService = inject(AuthService);
  lang = inject(LanguageService);

  utilisateurs  = signal<Utilisateur[]>([]);
  loading       = signal(true);
  search        = signal('');
  filtre        = signal<Filtre>('tous');
  profilUser    = signal<Utilisateur | null>(null);
  profilLoading = signal(false);

  private refreshInterval: ReturnType<typeof setInterval> | null = null;

  // ── KPIs ─────────────────────────────────────────────────────────────────
  total     = computed(() => this.utilisateurs().length);
  enLigne   = computed(() => this.utilisateurs().filter(u => u.enLigne).length);
  admins    = computed(() => this.utilisateurs().filter(u => u.role === 'ROLE_ADMIN').length);
  etudiants = computed(() => this.utilisateurs().filter(u => u.role === 'ROLE_ETUDIANT').length);

  // Compteurs pour les onglets
  countTous      = computed(() => this.utilisateurs().length);
  countEnLigne   = computed(() => this.utilisateurs().filter(u => u.enLigne).length);
  countHorsLigne = computed(() => this.utilisateurs().filter(u => !u.enLigne).length);
  countAdmin     = computed(() => this.utilisateurs().filter(u => u.role === 'ROLE_ADMIN').length);
  countEtudiants = computed(() => this.utilisateurs().filter(u => u.role === 'ROLE_ETUDIANT').length);

  // Utilisateurs connectés maintenant (pour le panel latéral)
  connectes = computed(() =>
    this.utilisateurs()
      .filter(u => u.enLigne)
      .sort((a, b) => (b.loginCount ?? 0) - (a.loginCount ?? 0))
  );

  // ── Filtre + recherche combinés ───────────────────────────────────────────
  filtered = computed(() => {
    const q  = this.search().toLowerCase().trim();
    const f  = this.filtre();
    return this.utilisateurs().filter(u => {
      const matchFiltre =
        f === 'tous'        ? true :
        f === 'en-ligne'    ? !!u.enLigne :
        f === 'hors-ligne'  ? !u.enLigne :
        f === 'admin'       ? u.role === 'ROLE_ADMIN' :
        f === 'etudiants'   ? u.role === 'ROLE_ETUDIANT' : true;

      if (!matchFiltre) return false;
      if (!q) return true;

      return [u.nom, u.prenom, u.matricule, u.email, u.telephone]
        .some(v => v?.toLowerCase().includes(q));
    });
  });

  // ── Lifecycle ─────────────────────────────────────────────────────────────
  ngOnInit(): void {
    this.load();
    this.refreshInterval = setInterval(() => this.load(), 30_000);
  }

  ngOnDestroy(): void {
    if (this.refreshInterval) clearInterval(this.refreshInterval);
  }

  // ── Chargement ────────────────────────────────────────────────────────────
  load(): void {
    this.service.findAll().subscribe({
      next: data => { this.utilisateurs.set(data); this.loading.set(false); },
      error: ()   => { this.loading.set(false); }
    });
  }

  // ── Actions ───────────────────────────────────────────────────────────────
  toggleActif(u: Utilisateur): void {
    if (!u.id) return;
    this.service.toggleActif(u.id).subscribe({
      next: updated => this.updateLocal(updated),
      error: () => {}
    });
  }

  toggleRole(u: Utilisateur): void {
    if (!u.id) return;
    const currentUser = this.authService.currentUser();
    if (currentUser && u.email === currentUser.email) return;
    const newRole = u.role === 'ROLE_ADMIN' ? 'ROLE_ETUDIANT' : 'ROLE_ADMIN';
    this.service.changeRole(u.id, newRole).subscribe({
      next: updated => this.updateLocal(updated),
      error: () => {}
    });
  }

  supprimerUser(u: Utilisateur): void {
    if (!u.id) return;
    if (!confirm(this.lang.t('adm.users.confirm_delete'))) return;
    this.service.delete(u.id).subscribe({
      next: () => this.utilisateurs.update(list => list.filter(x => x.id !== u.id)),
      error: () => {}
    });
  }

  private updateLocal(updated: Utilisateur): void {
    this.utilisateurs.update(list =>
      list.map(x => x.id === updated.id ? { ...x, ...updated } : x)
    );
  }

  // ── Profil modal ─────────────────────────────────────────────────────────
  ouvrirProfil(u: Utilisateur): void {
    if (!u.id) return;
    this.profilUser.set(u);
    this.profilLoading.set(true);
    this.service.getProfil(u.id).subscribe({
      next: data => { this.profilUser.set(data); this.profilLoading.set(false); },
      error: ()   => { this.profilLoading.set(false); }
    });
  }

  fermerProfil(): void {
    this.profilUser.set(null);
  }

  // ── Helpers UI ───────────────────────────────────────────────────────────
  setFiltre(f: Filtre): void { this.filtre.set(f); }

  onSearchInput(event: Event): void {
    this.search.set((event.target as HTMLInputElement).value);
  }

  getInitiales(u: Utilisateur): string {
    const p = u.prenom?.charAt(0) ?? '';
    const n = u.nom?.charAt(0) ?? u.email?.charAt(0) ?? '?';
    return (p + n).toUpperCase();
  }

  getDisplayName(u: Utilisateur): string {
    if (u.prenom || u.nom) return `${u.prenom ?? ''} ${u.nom ?? ''}`.trim();
    return u.email;
  }

  getRoleLabel(role: string): string {
    return role === 'ROLE_ADMIN' ? this.lang.t('adm.users.role_admin') : this.lang.t('adm.users.role_member');
  }

  getTypeLabel(u: Utilisateur): string {
    if (u.role === 'ROLE_ADMIN') return this.lang.t('admin.role');
    const key = 'adm.type.' + (u.typePratiquant ?? 'unknown');
    return this.lang.t(key);
  }

  trackById(_: number, u: Utilisateur): number { return u.id ?? 0; }
}
