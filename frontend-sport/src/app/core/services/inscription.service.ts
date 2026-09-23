import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { InscriptionActivite } from '../models/models';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class InscriptionService {
  private url = `${environment.apiBase}/api/inscriptions`;
  constructor(private http: HttpClient) {}

  inscrire(etudiantId: number, activiteId: number): Observable<InscriptionActivite> {
    return this.http.post<InscriptionActivite>(this.url, { etudiantId, activiteId });
  }

  findByEtudiant(etudiantId: number): Observable<InscriptionActivite[]> {
    return this.http.get<InscriptionActivite[]>(`${this.url}/etudiant/${etudiantId}`);
  }

  annuler(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }

  findAll(): Observable<InscriptionActivite[]> {
    return this.http.get<InscriptionActivite[]>(this.url);
  }

  updateStatut(id: number, statut: string): Observable<InscriptionActivite> {
    return this.http.put<InscriptionActivite>(`${this.url}/${id}/statut`, { statut });
  }
}
