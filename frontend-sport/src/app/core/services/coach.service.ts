import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Coach } from '../models/models';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class CoachService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiBase}/api/coachs`;

  findAll(): Observable<Coach[]> {
    return this.http.get<Coach[]>(this.apiUrl);
  }

  findById(id: number): Observable<Coach> {
    return this.http.get<Coach>(`${this.apiUrl}/${id}`);
  }

  create(coach: Coach): Observable<Coach> {
    return this.http.post<Coach>(this.apiUrl, coach);
  }

  update(id: number, coach: Coach): Observable<Coach> {
    return this.http.put<Coach>(`${this.apiUrl}/${id}`, coach);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  uploadPhoto(id: number, file: File): Observable<Coach> {
    const fd = new FormData();
    fd.append('file', file);
    return this.http.post<Coach>(`${this.apiUrl}/${id}/photo`, fd);
  }

  deletePhoto(id: number): Observable<Coach> {
    return this.http.delete<Coach>(`${this.apiUrl}/${id}/photo`);
  }

  togglePublication(id: number): Observable<Coach> {
    return this.http.patch<Coach>(`${this.apiUrl}/${id}/publication`, {});
  }

  findPublies(): Observable<Coach[]> {
    return this.http.get<Coach[]>(`${this.apiUrl}/publies`);
  }
}
