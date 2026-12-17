import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Activite } from '../models/models';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class ActiviteService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiBase}/api/activites`;

  findAll(): Observable<Activite[]> {
    return this.http.get<Activite[]>(this.apiUrl);
  }

  findActives(): Observable<Activite[]> {
    return this.http.get<Activite[]>(`${this.apiUrl}/actives`);
  }

  findById(id: number): Observable<Activite> {
    return this.http.get<Activite>(`${this.apiUrl}/${id}`);
  }

  create(activite: Activite): Observable<Activite> {
    return this.http.post<Activite>(this.apiUrl, activite);
  }

  update(id: number, activite: Activite): Observable<Activite> {
    return this.http.put<Activite>(`${this.apiUrl}/${id}`, activite);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  togglePublication(id: number): Observable<Activite> {
    return this.http.patch<Activite>(`${this.apiUrl}/${id}/publication`, {});
  }

  findPubliees(): Observable<Activite[]> {
    return this.http.get<Activite[]>(`${this.apiUrl}/publiees`);
  }

  uploadImage(id: number, file: File): Observable<Activite> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<Activite>(`${this.apiUrl}/${id}/image`, formData);
  }
}
