import { TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach } from 'vitest';
import { signal } from '@angular/core';
import { of } from 'rxjs';
import { EtudiantReservationsComponent } from './reservations.component';
import { ReservationService } from '../../core/services/reservation.service';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { LanguageService } from '../../core/services/language.service';
import { Reservation } from '../../core/models/models';

class MockLanguageService {
  private readonly _lang = signal<'fr' | 'en'>('fr');
  readonly currentLang = this._lang.asReadonly();
  getLang() { return this._lang(); }
  setLang(lang: 'fr' | 'en') { this._lang.set(lang); }
  t(key: string) {
    const dict: Record<'fr' | 'en', Record<string, string>> = {
      fr: {
        'reserv.space.salle': 'La Salle',
        'reserv.space.terrain': 'Le Terrain Complexe',
        'statut.VALIDEE': 'Validée',
        'statut.TERMINEE': 'Terminée',
        'statut.EN_ATTENTE': 'En attente',
      },
      en: {
        'reserv.space.salle': 'The Gym',
        'reserv.space.terrain': 'The Sports Field',
        'statut.VALIDEE': 'Approved',
        'statut.TERMINEE': 'Completed',
        'statut.EN_ATTENTE': 'Pending',
      },
    };
    return dict[this._lang()][key] ?? key;
  }
}

describe('EtudiantReservationsComponent (statut dérivé & libellés espace)', () => {
  let component: EtudiantReservationsComponent;
  let lang: MockLanguageService;

  beforeEach(async () => {
    localStorage.clear();
    lang = new MockLanguageService();

    await TestBed.configureTestingModule({
      imports: [EtudiantReservationsComponent],
      providers: [
        { provide: ReservationService, useValue: { findByEtudiant: () => of([]) } },
        { provide: AuthService, useValue: { currentUser: () => null } },
        { provide: ToastService, useValue: { success: () => {}, error: () => {} } },
        { provide: LanguageService, useValue: lang },
      ],
    }).compileComponents();

    component = TestBed.createComponent(EtudiantReservationsComponent).componentInstance;
  });

  it("getDisplayStatut() => TERMINEE quand une réservation VALIDEE a sa date de début/fin passée", () => {
    const pastStart = new Date(Date.now() - 3 * 3600 * 1000).toISOString();
    const pastEnd = new Date(Date.now() - 2 * 3600 * 1000).toISOString();
    const pastReservation: Reservation = {
      statut: 'VALIDEE',
      dateDebut: pastStart,
      dateFin: pastEnd,
    } as Reservation;

    expect(component.getDisplayStatut(pastReservation)).toBe('TERMINEE');

    // VALIDEE mais encore à venir => reste VALIDEE
    const futureStart = new Date(Date.now() + 2 * 3600 * 1000).toISOString();
    const futureEnd = new Date(Date.now() + 3 * 3600 * 1000).toISOString();
    const futureReservation: Reservation = {
      statut: 'VALIDEE',
      dateDebut: futureStart,
      dateFin: futureEnd,
    } as Reservation;
    expect(component.getDisplayStatut(futureReservation)).toBe('VALIDEE');

    // EN_ATTENTE passée ne devient pas TERMINEE (règle réservée à VALIDEE)
    const pendingPast: Reservation = {
      statut: 'EN_ATTENTE',
      dateDebut: pastStart,
      dateFin: pastEnd,
    } as Reservation;
    expect(component.getDisplayStatut(pendingPast)).toBe('EN_ATTENTE');
  });

  it("getSpaceLabel() traduit les espaces canoniques en FR/EN sans changer la valeur API", () => {
    lang.setLang('fr');
    expect(component.getSpaceLabel('La Salle')).toBe('La Salle');
    expect(component.getSpaceLabel('Le Terrain Complexe')).toBe('Le Terrain Complexe');

    lang.setLang('en');
    expect(component.getSpaceLabel('La Salle')).toBe('The Gym');
    expect(component.getSpaceLabel('Le Terrain Complexe')).toBe('The Sports Field');

    // valeur inconnue: renvoyée telle quelle (fallback sûr)
    expect(component.getSpaceLabel('Autre espace')).toBe('Autre espace');
  });
});
