import { Injectable, inject, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { EvenementCulturel } from '../models/models';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class CultureNotificationService {
  private http = inject(HttpClient);
  private readonly API = `${environment.apiBase}/api/evenements-culturels/nouveaux-depuis`;
  private readonly STORAGE_KEY = 'culture_last_seen';

  // Liste des événements publiés depuis la dernière visite de l'utilisateur
  nouveauxEvenements = signal<EvenementCulturel[]>([]);
  // Compteur dérivé — utilisé par la cloche et le badge navbar
  nouveauCount = computed(() => this.nouveauxEvenements().length);

  constructor() {
    // Le service est singleton (providedIn: 'root') — il gère son propre polling
    this.refresh();
    setInterval(() => this.refresh(), 30_000);
  }

  private getLastSeenIso(): string | null {
    try { return localStorage.getItem(this.STORAGE_KEY); } catch { return null; }
  }

  // Retourne la date de la dernière visite (avant marquerVu) — pour les badges "Nouveau" sur les cartes
  getLastSeenDate(): Date | null {
    const s = this.getLastSeenIso();
    return s ? new Date(s) : null;
  }

  refresh(): void {
    const raw = this.getLastSeenIso();
    if (!raw) {
      // Première visite : pas de baseline, pas de notification
      this.nouveauxEvenements.set([]);
      return;
    }
    // Formate en "2026-08-14T12:00:00" (LocalDateTime compatible côté Spring)
    const depuis = new Date(raw).toISOString().slice(0, 19);
    this.http.get<EvenementCulturel[]>(`${this.API}?depuis=${depuis}`).subscribe({
      next: list => this.nouveauxEvenements.set(list ?? []),
      error: () => this.nouveauxEvenements.set([])
    });
  }

  marquerVu(): void {
    try { localStorage.setItem(this.STORAGE_KEY, new Date().toISOString()); } catch {}
    this.nouveauxEvenements.set([]);
  }
}
