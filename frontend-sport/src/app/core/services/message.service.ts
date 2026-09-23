import { Injectable, inject, signal } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Message } from '../models/models';
import { environment } from '../../../environments/environment';

const NO_CACHE_HEADERS = new HttpHeaders({
  'Cache-Control': 'no-cache, no-store, must-revalidate',
  'Pragma': 'no-cache',
  'Expires': '0'
});

@Injectable({ providedIn: 'root' })
export class MessageService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiBase}/api/messages`;

  /** Réponses de l'administration pas encore lues par l'étudiant connecté (source unique pour le badge/la cloche). */
  reponsesNonLues = signal<Message[]>([]);

  refreshReponsesNonLues(): void {
    this.mesMessages().subscribe({
      next: data => this.reponsesNonLues.set(data.filter(m => m.reponse && !m.luParEtudiant)),
      error: () => {}
    });
  }

  /** Marque comme lues (côté étudiant) les réponses non encore vues parmi les messages fournis. */
  marquerCommeLues(messages: Message[]): void {
    messages
      .filter(m => m.reponse && !m.luParEtudiant && m.id)
      .forEach(m => {
        this.markAsLuParEtudiant(m.id!).subscribe({
          next: () => this.reponsesNonLues.update(list => list.filter(x => x.id !== m.id)),
          error: () => {}
        });
      });
  }

  /** Messages étudiants pas encore lus par l'administration (source unique pour le badge/la cloche admin). */
  messagesNonLus = signal<Message[]>([]);

  refreshMessagesNonLus(): void {
    this.findAll().subscribe({
      next: data => this.messagesNonLus.set(data.filter(m => !m.lu)),
      error: () => {}
    });
  }

  /** Marque un message comme lu (côté admin) et met à jour le compteur partagé immédiatement. */
  marquerCommeLuAdmin(id: number): void {
    this.markAsLu(id).subscribe({
      next: () => this.messagesNonLus.update(list => list.filter(x => x.id !== id)),
      error: () => {}
    });
  }

  findAll(): Observable<Message[]> {
    return this.http.get<Message[]>(this.apiUrl, { headers: NO_CACHE_HEADERS });
  }

  countNonLus(): Observable<number> {
    return this.http.get<number>(`${this.apiUrl}/count/non-lus`, { headers: NO_CACHE_HEADERS });
  }

  sendPublic(message: { nomExpediteur: string; emailExpediteur: string; sujet: string; contenu: string }): Observable<Message> {
    return this.http.post<Message>(`${this.apiUrl}/public`, message);
  }

  send(message: { sujet: string; contenu: string }): Observable<Message> {
    return this.http.post<Message>(this.apiUrl, message);
  }

  repondre(id: number, reponse: string): Observable<Message> {
    return this.http.patch<Message>(`${this.apiUrl}/${id}/repondre`, { reponse });
  }

  markAsLu(id: number): Observable<Message> {
    return this.http.patch<Message>(`${this.apiUrl}/${id}/lu`, {});
  }

  markAsLuParEtudiant(id: number): Observable<Message> {
    return this.http.patch<Message>(`${this.apiUrl}/${id}/lu-etudiant`, {});
  }

  mesMessages(): Observable<Message[]> {
    // Timestamp en paramètre pour garantir une nouvelle requête HTTP à chaque appel
    const t = Date.now();
    return this.http.get<Message[]>(`${this.apiUrl}/mes-messages`, {
      headers: NO_CACHE_HEADERS,
      params: { _t: t.toString() }
    });
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
