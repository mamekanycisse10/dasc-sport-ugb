import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Etudiant } from '../models/models';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class EtudiantService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiBase}/api/etudiants`;

  findAll(): Observable<Etudiant[]> {
    return this.http.get<Etudiant[]>(this.apiUrl);
  }

  findById(id: number): Observable<Etudiant> {
    return this.http.get<Etudiant>(`${this.apiUrl}/${id}`);
  }

  findByEmail(email: string): Observable<Etudiant> {
    return this.http.get<Etudiant>(`${this.apiUrl}/email/${email}`);
  }

  create(etudiant: Etudiant): Observable<Etudiant> {
    return this.http.post<Etudiant>(this.apiUrl, etudiant);
  }

  update(id: number, etudiant: Etudiant): Observable<Etudiant> {
    return this.http.put<Etudiant>(`${this.apiUrl}/${id}`, etudiant);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  uploadPhoto(id: number, file: File): Observable<Etudiant> {
    const form = new FormData();
    form.append('file', file);
    return this.http.post<Etudiant>(`${this.apiUrl}/${id}/photo`, form);
  }

  deletePhoto(id: number): Observable<Etudiant> {
    return this.http.delete<Etudiant>(`${this.apiUrl}/${id}/photo`);
  }
}
