import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Temoignage } from '../models/models';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class TemoignageService {
  private http = inject(HttpClient);
  private base = `${environment.apiBase}/api/temoignages`;

  findPublies(): Observable<Temoignage[]> {
    return this.http.get<Temoignage[]>(`${this.base}/publies`);
  }

  findAll(): Observable<Temoignage[]> {
    return this.http.get<Temoignage[]>(this.base);
  }

  create(dto: Partial<Temoignage>): Observable<Temoignage> {
    return this.http.post<Temoignage>(this.base, dto);
  }

  publier(id: number): Observable<Temoignage> {
    return this.http.patch<Temoignage>(`${this.base}/${id}/publier`, {});
  }

  refuser(id: number): Observable<Temoignage> {
    return this.http.patch<Temoignage>(`${this.base}/${id}/refuser`, {});
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }
}
