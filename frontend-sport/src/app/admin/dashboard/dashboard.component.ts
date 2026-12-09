import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { DashboardService }   from '../../core/services/dashboard.service';
import { ReservationService }  from '../../core/services/reservation.service';
import { EtudiantService }    from '../../core/services/etudiant.service';
import { ToastService }       from '../../core/services/toast.service';
import { DashboardStats, Reservation, Etudiant } from '../../core/models/models';
import { LanguageService } from '../../core/services/language.service';
import { IconComponent } from '../../shared/ui/icon/icon.component';

interface ActivityItem {
  icon:  string;
  text:  string;
  date:  string | Date | null | undefined;
  color: 'blue' | 'green' | 'orange' | 'purple';
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [DatePipe, RouterLink, IconComponent],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css']
})
export class DashboardComponent implements OnInit {
  private dashboardService  = inject(DashboardService);
  lang = inject(LanguageService);
  private reservationService = inject(ReservationService);
  private etudiantService   = inject(EtudiantService);
  private toastService      = inject(ToastService);

  stats                 = signal<DashboardStats | null>(null);
  reservationsEnAttente = signal<Reservation[]>([]);
  recentMembres         = signal<Etudiant[]>([]);
  loading               = signal(true);
  today                 = new Date();

  activiteRecente = computed<ActivityItem[]>(() => {
    const items: ActivityItem[] = [];
    const s = this.stats();

    this.recentMembres().slice(0, 3).forEach(m => {
      items.push({
        icon: 'user',
        text:  `Nouveau membre inscrit : ${m.prenom} ${m.nom}`,
        date:  m.dateInscription,
        color: 'blue'
      });
    });

    this.reservationsEnAttente().slice(0, 2).forEach(r => {
      items.push({
        icon:  'calendar',
        text:  `Réservation en attente — ${r.activite?.nom ?? 'activité'}`,
        date:  r.dateReservation,
        color: 'orange'
      });
    });

    if (s && s.messagesNonLus > 0) {
      items.push({ icon: 'message-square', text: `${s.messagesNonLus} message(s) en attente de réponse`, date: null, color: 'green' });
    }
    if (s && s.totalAnnonces > 0) {
      items.push({ icon: 'megaphone', text: `${s.totalAnnonces} annonce(s) active(s) publiée(s)`, date: null, color: 'purple' });
    }

    return items.slice(0, 6);
  });

  ngOnInit(): void { this.loadAll(); }

  loadAll(): void {
    this.loading.set(true);

    this.dashboardService.getStats().subscribe({
      next: data => { this.stats.set(data); this.loading.set(false); },
      error: ()   => this.loading.set(false)
    });

    this.reservationService.findAll().subscribe({
      next: data => this.reservationsEnAttente.set(
        data.filter(r => r.statut === 'EN_ATTENTE').slice(0, 5)
      ),
      error: () => {}
    });

    this.etudiantService.findAll().subscribe({
      next: data => this.recentMembres.set(data.slice(0, 3)),
      error: () => {}
    });
  }

  validerReservation(id: number): void {
    this.reservationService.valider(id).subscribe({
      next: () => {
        this.toastService.success(this.lang.t('adm.res.toast_validated'));
        this.reservationsEnAttente.update(list => list.filter(r => r.id !== id));
      },
      error: () => this.toastService.error(this.lang.t('adm.res.toast_err'))
    });
  }

  refuserReservation(id: number): void {
    this.reservationService.refuser(id).subscribe({
      next: () => {
        this.toastService.success(this.lang.t('adm.res.toast_refused'));
        this.reservationsEnAttente.update(list => list.filter(r => r.id !== id));
      },
      error: () => this.toastService.error(this.lang.t('adm.res.toast_err'))
    });
  }

  getInitiales(prenom?: string, nom?: string): string {
    return `${prenom?.charAt(0) ?? ''}${nom?.charAt(0) ?? ''}`.toUpperCase() || '?';
  }
}
