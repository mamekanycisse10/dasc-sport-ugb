import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgFor, NgIf, NgClass, DatePipe, SlicePipe, DecimalPipe } from '@angular/common';
import { NavbarComponent } from '../navbar/navbar.component';
import { AnnonceService } from '../../core/services/annonce.service';
import { EvenementCulturelService } from '../../core/services/evenement-culturel.service';
import { Annonce, EvenementCulturel } from '../../core/models/models';
import { LanguageService } from '../../core/services/language.service';
import { forkJoin } from 'rxjs';
import { IconComponent } from '../../shared/ui/icon/icon.component';

type UnifiedItem =
  | { kind: 'annonce';    data: Annonce;           sortDate: number }
  | { kind: 'evenement';  data: EvenementCulturel; sortDate: number };

@Component({
  selector: 'app-annonces-public',
  standalone: true,
  imports: [RouterLink, NgFor, NgIf, NgClass, DatePipe, SlicePipe, DecimalPipe, NavbarComponent, IconComponent],
  templateUrl: './annonces.component.html',
  styleUrls: ['./annonces.component.css']
})
export class AnnoncesPublicComponent implements OnInit {
  private annonceService   = inject(AnnonceService);
  private evenementService = inject(EvenementCulturelService);
  lang = inject(LanguageService);

  annonces   = signal<Annonce[]>([]);
  evenements = signal<EvenementCulturel[]>([]);
  loading    = signal(true);
  expandedIds = signal<Set<number>>(new Set());

  // Fusion triée par date décroissante (annonces + événements culturels)
  items = computed<UnifiedItem[]>(() => {
    const annonceItems: UnifiedItem[] = this.annonces().map(a => ({
      kind: 'annonce',
      data: a,
      sortDate: new Date(a.datePublication || a.dateCreation || 0).getTime()
    }));
    const evenementItems: UnifiedItem[] = this.evenements().map(e => ({
      kind: 'evenement',
      data: e,
      sortDate: new Date(e.date || e.createdAt || 0).getTime()
    }));
    return [...annonceItems, ...evenementItems]
      .sort((a, b) => b.sortDate - a.sortDate);
  });

  ngOnInit(): void {
    forkJoin({
      annonces:   this.annonceService.findActives(),
      evenements: this.evenementService.findPublies()
    }).subscribe({
      next: ({ annonces, evenements }) => {
        this.annonces.set(annonces);
        this.evenements.set(evenements);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  toggleExpand(id: number): void {
    this.expandedIds.update(set => {
      const next = new Set(set);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  isExpanded(id: number): boolean {
    return this.expandedIds().has(id);
  }

  getTypeClass(type: string): string {
    switch (type) {
      case 'INFO':    return 'badge-info';
      case 'URGENT':  return 'badge-danger';
      case 'EVENEMENT': return 'badge-success';
      default:        return 'badge-gray';
    }
  }

  getTypeLabel(type: string): string {
    return this.lang.t('annonce.type.' + type) || type;
  }

  formatHoraire(e: EvenementCulturel): string {
    if (e.heureDebut && e.heureFin) return `${e.heureDebut} – ${e.heureFin}`;
    if (e.heureDebut) return e.heureDebut;
    return '';
  }
}
