import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { NgIf, NgClass, DatePipe, DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { NavbarComponent } from '../navbar/navbar.component';
import { EvenementCulturelService } from '../../core/services/evenement-culturel.service';
import { InscriptionCulturelleService } from '../../core/services/inscription-culturelle.service';
import { CultureNotificationService } from '../../core/services/culture-notification.service';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { LanguageService } from '../../core/services/language.service';
import { EvenementCulturel } from '../../core/models/models';
import { IconComponent } from '../../shared/ui/icon/icon.component';

@Component({
  selector: 'app-culture',
  standalone: true,
  imports: [NgIf, NgClass, DatePipe, DecimalPipe, RouterLink, FormsModule, NavbarComponent, IconComponent],
  templateUrl: './culture.component.html',
  styleUrls: ['./culture.component.css']
})
export class CultureComponent implements OnInit {
  private service = inject(EvenementCulturelService);
  private inscriptionService = inject(InscriptionCulturelleService);
  private cultureNotif = inject(CultureNotificationService);
  private authService = inject(AuthService);
  private toastService = inject(ToastService);
  lang = inject(LanguageService);

  evenements = signal<EvenementCulturel[]>([]);
  loading = signal(true);
  searchTerm = signal('');
  filterCategorie = signal('');
  selected = signal<EvenementCulturel | null>(null);
  inscribing = signal<number | null>(null);
  mesInscriptions = signal<Set<number>>(new Set());

  // Date de la dernière visite AVANT cette consultation — sert à afficher le badge "Nouveau"
  private lastSeenBeforeVisit: Date | null = null;

  categories = computed(() => {
    const cats = new Set(this.evenements().map(e => e.categorie).filter(Boolean));
    return Array.from(cats) as string[];
  });

  filtered = computed(() => {
    const term = this.searchTerm().toLowerCase();
    const cat = this.filterCategorie();
    return this.evenements().filter(e => {
      const matchTerm = !term || e.titre.toLowerCase().includes(term) || (e.description || '').toLowerCase().includes(term) || (e.lieu || '').toLowerCase().includes(term);
      const matchCat = !cat || e.categorie === cat;
      return matchTerm && matchCat;
    });
  });

  get userId(): number | null {
    const u = this.authService.currentUser();
    return u?.userId ?? null;
  }

  ngOnInit(): void {
    // Capture la date de dernière visite AVANT de l'écraser, pour afficher les badges "Nouveau"
    this.lastSeenBeforeVisit = this.cultureNotif.getLastSeenDate();
    // Marque la visite → le badge de la navbar disparaît immédiatement
    this.cultureNotif.marquerVu();

    this.service.findPublies().subscribe({
      next: data => {
        this.evenements.set(data);
        this.loading.set(false);
        if (this.userId) this.loadMesInscriptions();
      },
      error: () => this.loading.set(false)
    });
  }

  // Vrai si l'événement a été publié après la dernière visite de l'utilisateur
  isNouvel(e: EvenementCulturel): boolean {
    if (!this.lastSeenBeforeVisit || !e.createdAt) return false;
    return new Date(e.createdAt) > this.lastSeenBeforeVisit;
  }

  private loadMesInscriptions(): void {
    if (!this.userId) return;
    this.inscriptionService.findByEtudiant(this.userId).subscribe({
      next: list => {
        const ids = new Set(list.map(i => i.evenementId!).filter(Boolean));
        this.mesInscriptions.set(ids);
      }
    });
  }

  openDetail(e: EvenementCulturel): void { this.selected.set(e); }
  closeDetail(): void { this.selected.set(null); }
  isInscrit(e: EvenementCulturel): boolean { return this.mesInscriptions().has(e.id!); }

  inscrire(e: EvenementCulturel): void {
    if (!this.userId) {
      this.toastService.error(this.lang.t('culture.toast_login_required'));
      return;
    }
    if (!e.id) return;
    this.inscribing.set(e.id);
    this.inscriptionService.inscrire(this.userId, e.id).subscribe({
      next: () => {
        this.toastService.success(this.lang.t('culture.toast_inscrit'));
        this.mesInscriptions.update(s => new Set([...s, e.id!]));
        this.inscribing.set(null);
      },
      error: (err) => {
        const msg = err?.error?.message || this.lang.t('culture.toast_err_inscription');
        this.toastService.error(msg);
        this.inscribing.set(null);
      }
    });
  }

  resetFilters(): void {
    this.searchTerm.set('');
    this.filterCategorie.set('');
  }

  formatHoraire(e: EvenementCulturel): string {
    if (e.heureDebut && e.heureFin) return `${e.heureDebut} – ${e.heureFin}`;
    if (e.heureDebut) return e.heureDebut;
    return '';
  }
}
