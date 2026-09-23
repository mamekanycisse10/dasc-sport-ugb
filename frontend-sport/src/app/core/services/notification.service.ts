import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface Notification {
  id: string | number;
  type: string;
  message: string;
  date: string;
  lu: boolean;
}

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiBase}/api/notifications`;

  findAll(): Observable<Notification[]> {
    return this.http.get<Notification[]>(this.apiUrl);
  }

  count(): Observable<{ total: number }> {
    return this.http.get<{ total: number }>(`${this.apiUrl}/count`);
  }

  markAsLu(id: string | number): Observable<void> {
    return this.http.patch<void>(`${this.apiUrl}/${id}/lu`, {});
  }

  markAllAsLu(): Observable<void> {
    return this.http.patch<void>(`${this.apiUrl}/lu-all`, {});
  }
}
