import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface Utilisateur {
  id?: number;
  email: string;
  role: string;
  actif: boolean;
  createdAt?: string;
  loginCount?: number;
  derniereConnexion?: string;
  derniereActivite?: string;
  enLigne?: boolean;
  // Données étudiant enrichies
  nom?: string;
  prenom?: string;
  matricule?: string;
  telephone?: string;
  photo?: string;
  etudiantId?: number;
  dateInscription?: string;
  statutCompte?: string;
  typePratiquant?: string; // ETUDIANT, ENSEIGNANT, PERSONNEL_ADMINISTRATIF, EXTERNE
  // Stats (profil détaillé)
  nbReservations?: number;
  nbPaiements?: number;
}

@Injectable({ providedIn: 'root' })
export class UtilisateurService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiBase}/api/utilisateurs`;

  findAll(): Observable<Utilisateur[]> {
    return this.http.get<Utilisateur[]>(this.apiUrl);
  }

  getProfil(id: number): Observable<Utilisateur> {
    return this.http.get<Utilisateur>(`${this.apiUrl}/${id}/profil`);
  }

  heartbeat(): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/heartbeat`, {});
  }

  toggleActif(id: number): Observable<Utilisateur> {
    return this.http.patch<Utilisateur>(`${this.apiUrl}/${id}/actif`, {});
  }

  changeRole(id: number, role: string): Observable<Utilisateur> {
    return this.http.patch<Utilisateur>(`${this.apiUrl}/${id}/role?role=${role}`, {});
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
