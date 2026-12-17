import { Component, inject, signal, computed, OnInit, OnDestroy } from '@angular/core';
import { NgClass, DecimalPipe } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { ActiviteService } from '../../core/services/activite.service';
import { Activite } from '../../core/models/models';
import { getDescriptionParDefaut } from '../../core/utils/activite-contenu';
import { LanguageService } from '../../core/services/language.service';
import { IconComponent } from '../../shared/ui/icon/icon.component';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-etudiant-activite-detail',
  standalone: true,
  imports: [NgClass, DecimalPipe, IconComponent],
  templateUrl: './activite-detail.component.html',
  styleUrls: ['./activite-detail.component.css']
})
export class EtudiantActiviteDetailComponent implements OnInit, OnDestroy {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private activiteService = inject(ActiviteService);
  lang = inject(LanguageService);

  activite = signal<Activite | null>(null);
  loading = signal(true);
  notFound = signal(false);

  private paramSub?: Subscription;

  photo = computed(() => {
    const a = this.activite();
    if (!a) return '';
    const p = a.photo;
    if (p) {
      if (p.startsWith('http://') || p.startsWith('https://')) return p;
      const base = environment.apiBase.replace(/\/$/, '');
      const path = p.startsWith('/') ? p : `/${p}`;
      return `${base}${path}`;
    }
    return '';
  });
  description = computed(() => {
    const a = this.activite();
    if (!a) return '';
    return a.description?.trim() || getDescriptionParDefaut(a.nom);
  });

  statutKey = computed(() => {
    const a = this.activite();
    if (!a) return '';
    if (a.statut === 'INACTIF') return 'act.unavailable';
    if (a.maxPersonnes && (a.placesDisponibles ?? a.maxPersonnes) <= 0) return 'act.full';
    return 'act.available';
  });

  statutLabel = computed(() => this.lang.t(this.statutKey()));

  displayHoraire = computed(() => this.lang.translateHoraire(this.activite()?.horaire));

  statutClass = computed(() => {
    switch (this.statutKey()) {
      case 'act.full': return 'badge-danger';
      case 'act.unavailable': return 'badge-gray';
      default: return 'badge-success';
    }
  });

  ngOnInit(): void {
    this.paramSub = this.route.paramMap.subscribe(params => {
      const id = Number(params.get('id'));
      if (id) this.load(id);
    });
  }

  ngOnDestroy(): void {
    this.paramSub?.unsubscribe();
  }

  load(id: number): void {
    this.loading.set(true);
    this.notFound.set(false);
    this.activite.set(null);
    this.activiteService.findById(id).subscribe({
      next: activite => { this.activite.set(activite); this.loading.set(false); },
      error: () => { this.loading.set(false); this.notFound.set(true); }
    });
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

  retour(): void {
    this.router.navigate(['/espace-etudiant/activites']);
  }
}
