import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Annonce } from '../models/models';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class AnnonceService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiBase}/api/annonces`;

  findAll(): Observable<Annonce[]> {
    return this.http.get<Annonce[]>(this.apiUrl);
  }

  findActives(): Observable<Annonce[]> {
    return this.http.get<Annonce[]>(`${this.apiUrl}/actives`);
  }

  findById(id: number): Observable<Annonce> {
    return this.http.get<Annonce>(`${this.apiUrl}/${id}`);
  }

  create(annonce: Annonce): Observable<Annonce> {
    return this.http.post<Annonce>(this.apiUrl, annonce);
  }

  update(id: number, annonce: Annonce): Observable<Annonce> {
    return this.http.put<Annonce>(`${this.apiUrl}/${id}`, annonce);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  toggle(id: number): Observable<Annonce> {
    return this.http.patch<Annonce>(`${this.apiUrl}/${id}/toggle`, {});
  }
}
