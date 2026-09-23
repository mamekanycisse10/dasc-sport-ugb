import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { CarteMembre } from '../models/models';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class CarteMembreService {
  private http = inject(HttpClient);
  private api = `${environment.apiBase}/api/carte-membre`;

  getMaCarte(): Observable<CarteMembre> {
    return this.http.get<CarteMembre>(`${this.api}/moi`);
  }

  getCarteEtudiant(id: number): Observable<CarteMembre> {
    return this.http.get<CarteMembre>(`${this.api}/etudiant/${id}`);
  }

  getCarteMembre(id: number): Observable<CarteMembre> {
    return this.http.get<CarteMembre>(`${this.api}/membre/${id}`);
  }

  scanCarte(code: string): Observable<CarteMembre> {
    return this.http.get<CarteMembre>(`${this.api}/scan/${encodeURIComponent(code)}`);
  }
}
