import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { NgFor, NgIf, NgClass, DatePipe } from '@angular/common';
import { ReservationService } from '../../core/services/reservation.service';
import { AuthService } from '../../core/services/auth.service';
import { Reservation } from '../../core/models/models';
import { LanguageService } from '../../core/services/language.service';
import { IconComponent } from '../../shared/ui/icon/icon.component';

@Component({
  selector: 'app-etudiant-historique',
  standalone: true,
  imports: [NgFor, NgIf, NgClass, DatePipe, IconComponent],
  templateUrl: './historique.component.html',
  styleUrls: ['./historique.component.css']
})
export class EtudiantHistoriqueComponent implements OnInit {
  private reservationService = inject(ReservationService);
  lang = inject(LanguageService);
  private authService = inject(AuthService);

  reservations = signal<Reservation[]>([]);
  loading = signal(true);

  sorted = computed(() =>
    [...this.reservations()].sort((a, b) => {
      const da = a.dateReservation ? new Date(a.dateReservation).getTime() : 0;
      const db = b.dateReservation ? new Date(b.dateReservation).getTime() : 0;
      return db - da;
    })
  );

  sortedForDisplay = computed(() => {
    return this.sorted().map(res => ({
      ...res,
      activite: res.activite ? {
        ...res.activite,
        _horaire: this.lang.translateHoraire(res.activite.horaire)
      } : res.activite
    }));
  });

  ngOnInit(): void {
    const userId = this.authService.currentUser()?.userId;
    if (userId) {
      this.reservationService.findByEtudiant(userId).subscribe({
        next: data => { this.reservations.set(data); this.loading.set(false); },
        error: () => this.loading.set(false)
      });
    } else {
      this.loading.set(false);
    }
  }

  getTimelineIcon(statut: string): string {
    switch (statut) {
      case 'VALIDEE': return '✅';
      case 'REFUSEE': return '❌';
      case 'ANNULEE': return '🚫';
      default: return '📅';
    }
  }

  getTimelineColor(statut: string): string {
    switch (statut) {
      case 'VALIDEE': return 'timeline-success';
      case 'REFUSEE': return 'timeline-danger';
      case 'ANNULEE': return 'timeline-gray';
      default: return 'timeline-warning';
    }
  }

  getStatutClass(statut: string): string {
    switch (statut) {
      case 'EN_ATTENTE': return 'badge-warning';
      case 'VALIDEE': return 'badge-success';
      case 'REFUSEE': return 'badge-danger';
      case 'ANNULEE': return 'badge-gray';
      default: return 'badge-gray';
    }
  }

  getDescription(res: Reservation): string {
    const activite = res.activite?.nom || 'Activité';
    switch (res.statut) {
      case 'VALIDEE': return `${this.lang.t('historique.validated')} — ${activite}`;
      case 'REFUSEE': return `${this.lang.t('historique.refused')} — ${activite}`;
      case 'ANNULEE': return `${this.lang.t('historique.cancelled')} — ${activite}`;
      default: return `${this.lang.t('historique.pending')} — ${activite}`;
    }
  }

  getStatutLabel(statut: string): string {
    return this.lang.t('statut.' + statut) || statut;
  }
}
