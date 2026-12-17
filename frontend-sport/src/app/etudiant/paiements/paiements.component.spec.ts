import { TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach } from 'vitest';
import { Router } from '@angular/router';
import { signal } from '@angular/core';
import { EtudiantPaiementsComponent } from './paiements.component';
import { PaiementService } from '../../core/services/paiement.service';
import { EtudiantService } from '../../core/services/etudiant.service';
import { AuthService } from '../../core/services/auth.service';
import { LanguageService } from '../../core/services/language.service';
import { Paiement } from '../../core/models/models';

class MockLanguageService {
  private readonly _lang = signal<'fr' | 'en'>('fr');
  readonly currentLang = this._lang.asReadonly();
  getLang() { return this._lang(); }
  setLang(lang: 'fr' | 'en') { this._lang.set(lang); localStorage.setItem('ugb_sport_lang', lang); }
  t(key: string) {
    const dict: Record<string, string> = {
      'paiement.statut.PAYE': 'Payé',
      'paiement.statut.EN_ATTENTE': 'En attente',
      'paiement.statut.EXPIRE': 'Expiré',
      'paiement.statut.REFUSE': 'Refusé',
    };
    return dict[key] ?? key;
  }
}

describe('EtudiantPaiementsComponent (règles financières & formatage)', () => {
  let component: EtudiantPaiementsComponent;
  let lang: MockLanguageService;

  beforeEach(async () => {
    localStorage.clear();
    lang = new MockLanguageService();

    await TestBed.configureTestingModule({
      imports: [EtudiantPaiementsComponent],
      providers: [
        { provide: PaiementService, useValue: { mesPaiements: () => ({ subscribe: () => ({ unsubscribe() {} }) }), fileUrl: () => '' } },
        { provide: EtudiantService, useValue: { findById: () => ({ subscribe: () => {} }), findByEmail: () => ({ subscribe: () => {} }) } },
        { provide: AuthService, useValue: { currentUser: () => null } },
        { provide: Router, useValue: { navigate: () => Promise.resolve(true) } },
        { provide: LanguageService, useValue: lang },
      ],
    }).compileComponents();

    component = TestBed.createComponent(EtudiantPaiementsComponent).componentInstance;
  });

  it("getDisplayStatut() => EXPIRE seulement si EN_ATTENTE + dateLimite passée + pas de reference", () => {
    const past = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
    const future = new Date(Date.now() + 24 * 3600 * 1000).toISOString();

    const expired: Paiement = { statut: 'EN_ATTENTE', dateLimite: past, reference: undefined } as Paiement;
    expect(component.getDisplayStatut(expired)).toBe('EXPIRE');

    // reference renseignée => reste EN_ATTENTE (preuve en cours)
    const withRef: Paiement = { statut: 'EN_ATTENTE', dateLimite: past, reference: 'TX123' } as Paiement;
    expect(component.getDisplayStatut(withRef)).toBe('EN_ATTENTE');

    // date limite future => EN_ATTENTE
    const notDue: Paiement = { statut: 'EN_ATTENTE', dateLimite: future, reference: undefined } as Paiement;
    expect(component.getDisplayStatut(notDue)).toBe('EN_ATTENTE');

    // déjà payé => PAYE
    const paid: Paiement = { statut: 'PAYE', dateLimite: past, reference: undefined } as Paiement;
    expect(component.getDisplayStatut(paid)).toBe('PAYE');
  });

  it("formatMois('2026-12') localisé FR/EN + fallback chaîne libre", () => {
    lang.setLang('fr');
    expect(component.formatMois('2026-12').toLowerCase()).toContain('décembre');
    expect(component.formatMois('2026-12')).toContain('2026');

    lang.setLang('en');
    const en = component.formatMois('2026-12');
    expect(en.toLowerCase()).toContain('december');
    expect(en).toContain('2026');

    // fallback: chaîne libre conservée
    expect(component.formatMois('Saison 2026')).toBe('Saison 2026');

    // vide
    expect(component.formatMois(undefined)).toBe('-');
  });
});
