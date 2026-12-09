import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { NgClass, DatePipe } from '@angular/common';
import { UtilisateurService, Utilisateur } from '../../core/services/utilisateur.service';
import { LanguageService } from '../../core/services/language.service';
import { IconComponent } from '../../shared/ui/icon/icon.component';

@Component({
  selector: 'app-admin-inscriptions',
  standalone: true,
  imports: [NgClass, DatePipe, IconComponent],
  templateUrl: './inscriptions.component.html',
  styleUrls: ['./inscriptions.component.css']
})
export class InscriptionsAdminComponent implements OnInit {
  private utilisateurService = inject(UtilisateurService);
  lang = inject(LanguageService);

  utilisateurs = signal<Utilisateur[]>([]);
  loading = signal(true);

  total = computed(() => this.utilisateurs().length);
  totalConnexions = computed(() => this.utilisateurs().reduce((s, u) => s + (u.loginCount || 0), 0));
  actifs = computed(() => this.utilisateurs().filter(u => (u.loginCount || 0) > 0).length);

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    this.utilisateurService.findAll().subscribe({
      next: (data: Utilisateur[]) => { this.utilisateurs.set(data); this.loading.set(false); },
      error: () => this.loading.set(false)
    });
  }

  getRoleLabel(role: string): string {
    return role === 'ROLE_ADMIN' ? this.lang.t('adm.insc.admin_label') : this.lang.t('adm.insc.member_label');
  }

  getRoleClass(role: string): string {
    return role === 'ROLE_ADMIN' ? 'badge-danger' : 'badge-success';
  }

  getRang(i: number): string {
    if (i === 0) return '🥇';
    if (i === 1) return '🥈';
    if (i === 2) return '🥉';
    return `${i + 1}`;
  }
}
