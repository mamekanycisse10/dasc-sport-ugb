import { Component, Input, signal, inject } from '@angular/core';
import { NgIf, DatePipe } from '@angular/common';
import { CarteMembre } from '../../core/models/models';
import { LanguageService } from '../../core/services/language.service';
import { environment } from '../../../environments/environment';
import { IconComponent } from '../ui/icon/icon.component';

@Component({
  selector: 'app-membre-card',
  standalone: true,
  imports: [NgIf, DatePipe, IconComponent],
  templateUrl: './membre-card.component.html',
  styleUrls: ['./membre-card.component.css']
})
export class MembreCardComponent {
  readonly apiBase = environment.apiBase;
  readonly lang = inject(LanguageService);

  @Input({ required: true }) carte!: CarteMembre;

  flipped = signal(false);
  flip(): void { this.flipped.update(v => !v); }

  /** Thème couleur : bleu (M), vert (F), neutre (inconnu) */
  get theme(): 'blue' | 'green' | 'neutral' {
    if (this.carte.sexe === 'F') return 'green';
    if (this.carte.sexe === 'M') return 'blue';
    return 'neutral';
  }

  get initials(): string {
    return ((this.carte.prenom?.[0] ?? '') + (this.carte.nom?.[0] ?? '')).toUpperCase();
  }

  get photoSrc(): string {
    if (!this.carte.photo) return '';
    if (this.carte.photo.startsWith('data:') || this.carte.photo.startsWith('http')) {
      return this.carte.photo;
    }
    return this.apiBase + this.carte.photo;
  }

  get validiteIcon(): string {
    switch (this.carte.validite) {
      case 'ACTIVE':  return '🟢';
      case 'EXPIREE': return '🔴';
      default:        return '⚪';
    }
  }

  get validiteLabel(): string {
    switch (this.carte.validite) {
      case 'ACTIVE':  return this.lang.t('card.validite.actif');
      case 'EXPIREE': return this.lang.t('card.validite.expire');
      default:        return this.lang.t('card.validite.inactif');
    }
  }

  get mensuLabel(): string {
    if (!this.carte.derniereMensualite) return '';
    const statut = this.carte.derniereMensualiteStatut;
    const label = statut === 'PAYE' ? this.lang.t('card.mensu.paye') : this.lang.t('card.mensu.attente');
    return `${this.carte.derniereMensualite} · ${label}`;
  }

  print(): void { window.print(); }
}
