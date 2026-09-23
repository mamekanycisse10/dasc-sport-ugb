import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';

export interface Membre {
  id?: number;
  nom: string;
  prenom: string;
  telephone: string;
  email: string;
  statut: string;
}

@Injectable({
  providedIn: 'root'
})
export class MembreService {
  private apiUrl = `${environment.apiBase}/api/membres`;

  constructor(private http: HttpClient) {}

  getAllMembres(): Observable<Membre[]> {
    return this.http.get<Membre[]>(this.apiUrl);
  }

  getMembreById(id: number): Observable<Membre> {
    return this.http.get<Membre>(`${this.apiUrl}/${id}`);
  }

  createMembre(membre: Membre): Observable<Membre> {
    return this.http.post<Membre>(this.apiUrl, membre);
  }

  updateMembre(id: number, membre: Membre): Observable<Membre> {
    return this.http.put<Membre>(`${this.apiUrl}/${id}`, membre);
  }

  deleteMembre(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  countMembresActifs(): Observable<number> {
    return this.http.get<number>(`${this.apiUrl}/stats/actifs`);
  }
}
