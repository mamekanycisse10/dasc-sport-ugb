import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { InscriptionCulturelle } from '../models/models';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class InscriptionCulturelleService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiBase}/api/inscriptions-culturelles`;

  findAll(): Observable<InscriptionCulturelle[]> {
    return this.http.get<InscriptionCulturelle[]>(this.apiUrl);
  }

  findByEtudiant(etudiantId: number): Observable<InscriptionCulturelle[]> {
    return this.http.get<InscriptionCulturelle[]>(`${this.apiUrl}/etudiant/${etudiantId}`);
  }

  findByEvenement(evenementId: number): Observable<InscriptionCulturelle[]> {
    return this.http.get<InscriptionCulturelle[]>(`${this.apiUrl}/evenement/${evenementId}`);
  }

  inscrire(etudiantId: number, evenementId: number, nbPlaces = 1): Observable<InscriptionCulturelle> {
    return this.http.post<InscriptionCulturelle>(this.apiUrl, { etudiantId, evenementId, nbPlaces });
  }

  updateStatut(id: number, statut: string): Observable<InscriptionCulturelle> {
    return this.http.put<InscriptionCulturelle>(`${this.apiUrl}/${id}/statut`, { statut });
  }

  annuler(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
