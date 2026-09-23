import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { EvenementCulturel } from '../models/models';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class EvenementCulturelService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiBase}/api/evenements-culturels`;

  findAll(): Observable<EvenementCulturel[]> {
    return this.http.get<EvenementCulturel[]>(this.apiUrl);
  }

  findPublies(): Observable<EvenementCulturel[]> {
    return this.http.get<EvenementCulturel[]>(`${this.apiUrl}/publies`);
  }

  findById(id: number): Observable<EvenementCulturel> {
    return this.http.get<EvenementCulturel>(`${this.apiUrl}/${id}`);
  }

  create(e: EvenementCulturel): Observable<EvenementCulturel> {
    return this.http.post<EvenementCulturel>(this.apiUrl, e);
  }

  update(id: number, e: EvenementCulturel): Observable<EvenementCulturel> {
    return this.http.put<EvenementCulturel>(`${this.apiUrl}/${id}`, e);
  }

  togglePublication(id: number): Observable<EvenementCulturel> {
    return this.http.patch<EvenementCulturel>(`${this.apiUrl}/${id}/publication`, {});
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
