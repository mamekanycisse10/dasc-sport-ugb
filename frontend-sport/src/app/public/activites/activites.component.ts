import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { NgFor, NgIf, NgClass, DecimalPipe, SlicePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NavbarComponent } from '../navbar/navbar.component';
import { ActiviteService } from '../../core/services/activite.service';
import { AuthService } from '../../core/services/auth.service';
import { InscriptionService } from '../../core/services/inscription.service';
import { ToastService } from '../../core/services/toast.service';
import { Activite } from '../../core/models/models';
import { LanguageService } from '../../core/services/language.service';
import { IconComponent } from '../../shared/ui/icon/icon.component';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-activites-public',
  standalone: true,
  imports: [RouterLink, NgFor, NgIf, NgClass, DecimalPipe, SlicePipe, FormsModule, NavbarComponent, IconComponent],
  templateUrl: './activites.component.html',
  styleUrls: ['./activites.component.css']
})
export class ActivitesPublicComponent implements OnInit {
  private activiteService = inject(ActiviteService);
  lang = inject(LanguageService);
  private inscriptionService = inject(InscriptionService);
  private toastService = inject(ToastService);
  private router = inject(Router);
  authService = inject(AuthService);

  activites = signal<Activite[]>([]);
  loading = signal(true);
  searchTerm = signal('');
  filterNiveau = signal('');
  selectedActivite = signal<Activite | null>(null);
  inscriptionEnCours = signal<number | null>(null);
  inscritActiviteIds = signal<Set<number>>(new Set());

  niveaux = ['DEBUTANT', 'INTERMEDIAIRE', 'AVANCE', 'TOUS_NIVEAUX'];

  filtered = computed(() => {
    let list = this.activites();
    const q = this.searchTerm().toLowerCase();
    if (q) list = list.filter(a => a.nom.toLowerCase().includes(q) || (a.coach?.nom || '').toLowerCase().includes(q));
    if (this.filterNiveau()) list = list.filter(a => a.niveau === this.filterNiveau());
    return list;
  });

  displayHoraire = computed(() => this.lang.translateHoraire(this.selectedActivite()?.horaire));

  ngOnInit(): void {
    this.activiteService.findActives().subscribe({
      next: data => { this.activites.set(data); this.loading.set(false); },
      error: () => this.loading.set(false)
    });
    this.loadInscriptionsExistantes();
  }

  private loadInscriptionsExistantes(): void {
    const userId = this.authService.currentUser()?.userId;
    if (!userId) return;
    this.inscriptionService.findByEtudiant(userId).subscribe({
      next: inscriptions => {
        const ids = new Set(
          inscriptions.map(i => i.activiteId).filter((id): id is number => id != null)
        );
        this.inscritActiviteIds.set(ids);
      },
      error: () => {}
    });
  }

  getActivityIcon(nom: string): string {
    const n = nom.toLowerCase();
    if (n.includes('yoga') || n.includes('pilates')) return '🧘';
    if (n.includes('musculation') || n.includes('fitness') || n.includes('gym')) return '🏋';
    if (n.includes('football') || n.includes('foot')) return '⚽';
    if (n.includes('basket')) return '🏀';
    if (n.includes('tennis')) return '🎾';
    if (n.includes('natation')) return '🏊';
    if (n.includes('boxe') || n.includes('karate') || n.includes('judo')) return '🥊';
    if (n.includes('course') || n.includes('running') || n.includes('athl')) return '🏃';
    if (n.includes('volley')) return '🏐';
    if (n.includes('danse') || n.includes('zumba')) return '💃';
    return '🏅';
  }

  activityImgFailed = signal<Set<number>>(new Set());

  onImgError(id: number | undefined): void {
    if (id == null) return;
    this.activityImgFailed.update(s => new Set(s).add(id));
  }

  getImageUrl(photo: string | null | undefined): string | null {
    if (!photo) return null;
    if (photo.startsWith('http://') || photo.startsWith('https://')) return photo;
    const base = environment.apiBase.replace(/\/$/, '');
    const path = photo.startsWith('/') ? photo : `/${photo}`;
    return `${base}${path}`;
  }

  hasPhoto(activite: Activite): boolean {
    return !!this.getImageUrl(activite.photo) && !this.activityImgFailed().has(activite.id!);
  }

  getActivityData(nom: string): { imgUrl: string; gradient: string; emoji: string } {
    const n = (nom || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    if (n.includes('musculation'))
      return { imgUrl: 'assets/sports/musculation.jpg', gradient: 'linear-gradient(135deg,#1a1a2e,#374151)', emoji: '🏋️' };
    if (n.includes('fitness'))
      return { imgUrl: 'assets/sports/fitness.jpg', gradient: 'linear-gradient(135deg,#0f172a,var(--ugb-navy-900))', emoji: '💪' };
    if (n.includes('futsal') || n.includes('foot'))
      return { imgUrl: 'assets/sports/futsal.jpg', gradient: 'linear-gradient(135deg,#14532d,#16a34a)', emoji: '⚽' };
    if (n.includes('basket'))
      return { imgUrl: 'assets/sports/basketball.jpg', gradient: 'linear-gradient(135deg,#7c2d12,#ea580c)', emoji: '🏀' };
    if (n.includes('hand'))
      return { imgUrl: 'assets/sports/handball.jpg', gradient: 'linear-gradient(135deg,#0c4a6e,#0284c7)', emoji: '🤾' };
    if (n.includes('aikido'))
      return { imgUrl: 'assets/sports/martial.jpg', gradient: 'linear-gradient(135deg,#451a03,#b45309)', emoji: '🥋' };
    if (n.includes('viet') || n.includes('nanbudo') || n.includes('kung'))
      return { imgUrl: 'assets/sports/martial.jpg', gradient: 'linear-gradient(135deg,#2e1065,#7c3aed)', emoji: '🥋' };
    if (n.includes('karate') || n.includes('taekwondo'))
      return { imgUrl: 'assets/sports/karate.jpg', gradient: 'linear-gradient(135deg,#450a0a,#dc2626)', emoji: '🥋' };
    if (n.includes('judo'))
      return { imgUrl: 'assets/sports/judo.jpg', gradient: 'linear-gradient(135deg,#0f172a,#334155)', emoji: '🤼' };
    if (n.includes('savate') || n.includes('boxe'))
      return { imgUrl: 'assets/sports/boxe.jpg', gradient: 'linear-gradient(135deg,#7f1d1d,#ef4444)', emoji: '🥊' };
    if (n.includes('gymnas'))
      return { imgUrl: 'assets/sports/gymnastique.jpg', gradient: 'linear-gradient(135deg,#1e1b4b,#4f46e5)', emoji: '🤸' };
    if (n.includes('badminton'))
      return { imgUrl: 'assets/sports/badminton.jpg', gradient: 'linear-gradient(135deg,#14532d,#65a30d)', emoji: '🏸' };
    if (n.includes('cours'))
      return { imgUrl: 'assets/sports/cours.jpg', gradient: 'linear-gradient(135deg,var(--ugb-navy-900),var(--ugb-navy-700))', emoji: '📋' };
    if (n.includes('location'))
      return { imgUrl: 'assets/sports/location.jpg', gradient: 'linear-gradient(135deg,#1e293b,#475569)', emoji: '🏟️' };
    return { imgUrl: 'assets/sports/sport.jpg', gradient: 'linear-gradient(135deg,var(--ugb-navy-900),var(--ugb-navy-700))', emoji: '🏅' };
  }

  getActivityGradient(nom: string): string {
    const n = nom?.toLowerCase() || '';
    if (n.includes('yoga')) return 'linear-gradient(135deg, #7C3AED, #A855F7)';
    if (n.includes('musculation') || n.includes('fitness')) return 'linear-gradient(135deg, var(--ugb-navy-900), var(--ugb-navy-700))';
    if (n.includes('football')) return 'linear-gradient(135deg, #059669, #10B981)';
    if (n.includes('basket')) return 'linear-gradient(135deg, #D97706, #F59E0B)';
    if (n.includes('tennis')) return 'linear-gradient(135deg, #DC2626, #EF4444)';
    if (n.includes('natation')) return 'linear-gradient(135deg, #0284C7, #38BDF8)';
    if (n.includes('boxe') || n.includes('karate')) return 'linear-gradient(135deg, #9D174D, #EC4899)';
    if (n.includes('danse')) return 'linear-gradient(135deg, #B45309, #F59E0B)';
    const colors = [
      'linear-gradient(135deg, var(--ugb-navy-900), var(--ugb-navy-700))',
      'linear-gradient(135deg, #059669, #34D399)',
      'linear-gradient(135deg, #7C3AED, #A78BFA)',
      'linear-gradient(135deg, #D97706, #FCD34D)',
      'linear-gradient(135deg, #DC2626, #FCA5A5)',
    ];
    return colors[Math.abs(nom?.charCodeAt(0) || 0) % colors.length];
  }

  getNiveauClass(niveau: string | undefined): string {
    switch (niveau) {
      case 'DEBUTANT': return 'badge-success';
      case 'INTERMEDIAIRE': return 'badge-warning';
      case 'AVANCE': return 'badge-danger';
      default: return 'badge-info';
    }
  }

  getNiveauLabel(niveau: string | undefined): string {
    if (!niveau) return '';
    const t = this.lang.t('niveau.' + niveau);
    return t !== 'niveau.' + niveau ? t : niveau;
  }

  openDetail(a: Activite): void { this.selectedActivite.set(a); }
  closeDetail(): void { this.selectedActivite.set(null); }

  openInNewTab(a: Activite): void {
    window.open(`/activites#${a.id}`, '_blank');
  }

  inscrire(activite: Activite): void {
    if (!this.authService.isLoggedIn()) {
      this.router.navigate(['/auth/login']);
      return;
    }
    const userId = this.authService.currentUser()?.userId;
    if (!userId || !activite.id) return;
    this.inscriptionEnCours.set(activite.id);
    this.inscriptionService.inscrire(userId, activite.id).subscribe({
      next: () => {
        this.toastService.success(this.lang.t('pub.activites.toast_success'));
        this.inscriptionEnCours.set(null);
        this.inscritActiviteIds.update(s => new Set(s).add(activite.id!));
      },
      error: (err) => {
        const msg = err?.error?.message || this.lang.t('pub.activites.toast_err');
        this.toastService.error(msg);
        this.inscriptionEnCours.set(null);
      }
    });
  }

  formatDuree(heures: number | undefined): string {
    if (!heures) return '—';
    const h = Math.floor(heures);
    const m = Math.round((heures - h) * 60);
    if (h === 0) return `${m} min`;
    return m > 0 ? `${h}h${m.toString().padStart(2, '0')}` : `${h}h`;
  }
}
