import { Component, inject, signal, OnInit } from '@angular/core';
import { NgFor, NgIf, NgClass, DatePipe, SlicePipe } from '@angular/common';
import { AnnonceService } from '../../core/services/annonce.service';
import { Annonce } from '../../core/models/models';
import { LanguageService } from '../../core/services/language.service';
import { IconComponent } from '../../shared/ui/icon/icon.component';

@Component({
  selector: 'app-etudiant-annonces',
  standalone: true,
  imports: [NgFor, NgIf, NgClass, DatePipe, SlicePipe, IconComponent],
  templateUrl: './annonces.component.html',
  styleUrls: ['./annonces.component.css']
})
export class EtudiantAnnoncesComponent implements OnInit {
  private annonceService = inject(AnnonceService);
  lang = inject(LanguageService);

  annonces = signal<Annonce[]>([]);
  loading = signal(true);
  expandedIds = signal<Set<number>>(new Set());

  ngOnInit(): void {
    this.annonceService.findActives().subscribe({
      next: data => { this.annonces.set(data); this.loading.set(false); },
      error: () => this.loading.set(false)
    });
  }

  toggleExpand(id: number): void {
    this.expandedIds.update(set => {
      const newSet = new Set(set);
      if (newSet.has(id)) {
        newSet.delete(id);
      } else {
        newSet.add(id);
      }
      return newSet;
    });
  }

  isExpanded(id: number): boolean {
    return this.expandedIds().has(id);
  }

  getTypeClass(type: string): string {
    switch (type) {
      case 'INFO': return 'badge-info';
      case 'URGENT': return 'badge-danger';
      case 'EVENEMENT': return 'badge-success';
      default: return 'badge-gray';
    }
  }

  getTypeLabel(type: string): string {
    return this.lang.t('annonce.type.' + type) || type;
  }
}
