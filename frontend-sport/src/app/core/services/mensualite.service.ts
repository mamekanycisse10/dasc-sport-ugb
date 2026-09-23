import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ConfirmerPaiementScan, EnregistrerPaiement, MensualiteStats, MensualiteSuivi, MesMensualites, Paiement, PaiementScanInfo } from '../models/models';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class MensualiteService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiBase}/api/mensualites`;

  getSuivi(annee: number): Observable<MensualiteSuivi[]> {
    return this.http.get<MensualiteSuivi[]>(`${this.apiUrl}/suivi?annee=${annee}`);
  }

  generer(mois: string, montant: number): Observable<{ message: string; created: number }> {
    return this.http.post<{ message: string; created: number }>(
      `${this.apiUrl}/generer?mois=${mois}&montant=${montant}`, {}
    );
  }

  /** Enregistre le paiement d'une mensualité existante */
  payer(paiementId: number, data: EnregistrerPaiement): Observable<Paiement> {
    return this.http.patch<Paiement>(`${this.apiUrl}/${paiementId}/payer`, data);
  }

  /** Crée + marque payé en une opération (aucune ligne préexistante requise) */
  payerNouvel(data: EnregistrerPaiement): Observable<Paiement> {
    return this.http.post<Paiement>(`${this.apiUrl}/payer`, data);
  }

  getStats(mois: string): Observable<MensualiteStats> {
    return this.http.get<MensualiteStats>(`${this.apiUrl}/stats?mois=${mois}`);
  }

  getHistorique(etudiantId: number): Observable<Paiement[]> {
    return this.http.get<Paiement[]>(`${this.apiUrl}/historique/${etudiantId}`);
  }

  /** (ADMIN) Génère l'image QR code encodant l'URL de paiement du mois */
  getQrMois(mois: string): Observable<{ mois: string; image: string }> {
    return this.http.get<{ mois: string; image: string }>(`${this.apiUrl}/qr-mois?mois=${mois}`);
  }

  /** (ETUDIANT) Info mensualité du mois après scan du QR */
  getPaiementScanInfo(mois: string): Observable<PaiementScanInfo> {
    return this.http.get<PaiementScanInfo>(`${this.apiUrl}/paiement-scan?mois=${mois}`);
  }

  /** (ETUDIANT) Toutes les mensualités de l'étudiant pour l'année donnée */
  getMesMensualites(annee: number): Observable<MesMensualites> {
    return this.http.get<MesMensualites>(`${this.apiUrl}/mes-mensualites?annee=${annee}`);
  }

  /** (ETUDIANT) Confirme le paiement après avoir saisi la référence Wave */
  payerParScan(data: ConfirmerPaiementScan): Observable<Paiement> {
    return this.http.post<Paiement>(`${this.apiUrl}/payer-par-scan`, data);
  }
}
