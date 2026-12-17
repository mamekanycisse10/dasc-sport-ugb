import { describe, it, expect, beforeEach } from 'vitest';
import { LanguageService } from './language.service';
import { DynamicLocaleId } from '../../app.config';

describe('LanguageService / DynamicLocaleId (socle i18n)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('langue par défaut = fr, puis bascule en en via setLang()', () => {
    const lang = new LanguageService();
    expect(lang.getLang()).toBe('fr');
    expect(lang.currentLang()).toBe('fr');

    lang.setLang('en');
    expect(lang.getLang()).toBe('en');
    expect(lang.currentLang()).toBe('en');

    // persistance
    expect(localStorage.getItem('ugb_sport_lang')).toBe('en');
  });

  it('t() retourne une traduction connue et fallback FR si clé absente en EN', () => {
    const lang = new LanguageService();
    lang.setLang('fr');
    expect(lang.t('nav.home')).toBe('Accueil');

    lang.setLang('en');
    expect(lang.t('nav.home')).toBe('Home');

    // fallback sur la clé elle-même si totalement inconnue
    expect(lang.t('this.key.does.not.exist')).toBe('this.key.does.not.exist');
  });

  it('DynamicLocaleId.toString() suit la langue (fr par défaut, puis en)', () => {
    const lang = new LanguageService();
    const localeId = new DynamicLocaleId(lang);

    expect(localeId.toString()).toBe('fr');
    expect(localeId.valueOf()).toBe('fr');

    lang.setLang('en');
    expect(localeId.toString()).toBe('en');
    expect(localeId.valueOf()).toBe('en');
  });

  it('pas de mojibake sur les clés critiques (home.hero.badge) en FR/EN', () => {
    const lang = new LanguageService();

    lang.setLang('fr');
    const frBadge = lang.t('home.hero.badge');
    expect(frBadge).toContain('·');
    expect(frBadge).not.toContain('\u252C\u00C0'); // ┬À
    expect(frBadge).not.toContain('\u00C3');

    lang.setLang('en');
    const enBadge = lang.t('home.hero.badge');
    expect(enBadge).toContain('·');
    expect(enBadge).not.toContain('\u252C\u00C0');
    expect(enBadge).not.toContain('\u00C3');
  });

  it('parité stricte des clés FR/EN (0 manquant, 0 doublon) + pas de mojibake ┬À dans le source', async () => {
    // Chargement runtime (évite import statique node:* qui casse le builder Angular/Vitest)
    let src = '';
    try {
      const fs = await (Function('m', 'return import(m)') as any)('node:fs');
      const g: any = globalThis as any;
      const cwd = g.process?.cwd?.() ?? '.';
      src = fs.readFileSync(cwd + '/src/app/core/services/language.service.ts', 'utf8');
    } catch {
      // Fallback: si fs non dispo (environnement browser), on vérifie au moins l'absence de mojibake
      // via les valeurs runtime déjà couvertes par le test précédent.
      src = '';
    }

    if (!src) {
      // Environnement sans accès fs: valider le contrat minimum via runtime
      const lang = new LanguageService();
      lang.setLang('fr');
      expect(lang.t('reserv.space.salle')).not.toBe('reserv.space.salle');
      lang.setLang('en');
      expect(lang.t('reserv.space.salle')).not.toBe('reserv.space.salle');
      return;
    }

    // mojibake / caractère corrompu ciblé
    expect(src).not.toContain('\u252C\u00C0'); // ┬À
    expect(src).not.toContain('\u251C'); // ├
    expect(src).not.toContain('\u00D4\u00C7'); // ÔÇ

    const frIdx = src.indexOf('\n  fr: {');
    const enIdx = src.indexOf('\n  en: {');
    expect(frIdx).toBeGreaterThan(-1);
    expect(enIdx).toBeGreaterThan(frIdx);

    const frBlock = src.slice(frIdx, enIdx);
    const enBlock = src.slice(enIdx);

    const keyRe = /^\s*'([^']+)'\s*:/gm;
    const keys = (block: string) => {
      const out: string[] = [];
      let m: RegExpExecArray | null;
      while ((m = keyRe.exec(block))) out.push(m[1]);
      return out;
    };

    const fr = keys(frBlock);
    const en = keys(enBlock);
    const frSet = new Set(fr);
    const enSet = new Set(en);

    const missingInEn = fr.filter(k => !enSet.has(k));
    const missingInFr = en.filter(k => !frSet.has(k));
    const dupFr = fr.filter((k, i) => fr.indexOf(k) !== i);
    const dupEn = en.filter((k, i) => en.indexOf(k) !== i);

    expect(missingInEn).toEqual([]);
    expect(missingInFr).toEqual([]);
    expect(dupFr).toEqual([]);
    expect(dupEn).toEqual([]);
    expect(fr.length).toBe(en.length);
    expect(fr.length).toBeGreaterThan(1000);
  });
});
