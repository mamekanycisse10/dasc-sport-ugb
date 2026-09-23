import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, map, catchError, tap } from 'rxjs';

const LS_KEY = 'tr_cache_fr_en_v2';

@Injectable({ providedIn: 'root' })
export class TranslationService {
  private http = inject(HttpClient);

  // Cache en mémoire, pré-chargé depuis localStorage au démarrage
  private cache = new Map<string, string>(
    Object.entries(this.loadCache())
  );

  private loadCache(): Record<string, string> {
    try { return JSON.parse(localStorage.getItem(LS_KEY) || '{}'); }
    catch { return {}; }
  }

  private persist(key: string, value: string): void {
    try {
      const stored = this.loadCache();
      stored[key] = value;
      localStorage.setItem(LS_KEY, JSON.stringify(stored));
    } catch { /* localStorage plein : ignoré */ }
  }

  translate(text: string): Observable<string> {
    const trimmed = text?.trim();
    // Trop court ou vide → retour immédiat sans appel réseau
    if (!trimmed || trimmed.length < 4) return of(text || '');
    // Cache hit → retour immédiat sans appel réseau
    if (this.cache.has(trimmed)) return of(this.cache.get(trimmed)!);

    const safe = trimmed.replace(/"/g, "'").slice(0, 490);
    const url = `/mymemory/get?q=${encodeURIComponent(safe)}&langpair=fr|en`;

    return this.http.get<{ responseData: { translatedText: string } }>(url).pipe(
      map(res => res?.responseData?.translatedText || text),
      tap(t => { this.cache.set(trimmed, t); this.persist(trimmed, t); }),
      catchError(() => of(''))  // '' = falsy → le fallback pattern prend le relai, rien mis en cache
    );
  }

  /**
   * Traduit une liste de textes en étalant les requêtes réseau (250ms entre chaque)
   * pour éviter le 429. Les textes déjà en cache sont renvoyés immédiatement.
   */
  translateBatch(
    items: { key: string; text: string }[],
    onResult: (key: string, translated: string) => void
  ): void {
    let apiCallIndex = 0;
    for (const item of items) {
      const trimmed = item.text?.trim();
      if (!trimmed || trimmed.length < 4) continue;
      if (apiCallIndex >= 10) break; // max 10 appels API par batch

      if (this.cache.has(trimmed)) {
        onResult(item.key, this.cache.get(trimmed)!);
      } else {
        const delayMs = apiCallIndex * 1500; // 1500ms entre chaque appel pour éviter 429
        apiCallIndex++;
        setTimeout(() => {
          this.translate(item.text).subscribe(t => {
            if (t) onResult(item.key, t); // ignorer les echecs ('' = pas de stockage en signal)
          });
        }, delayMs);
      }
    }
  }
}
