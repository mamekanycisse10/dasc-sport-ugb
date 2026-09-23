import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Paiement, QrCodeWave, WaveConfig } from '../models/models';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class PaiementService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiBase}/api/paiements`;

  findAll(): Observable<Paiement[]> {
    return this.http.get<Paiement[]>(this.apiUrl);
  }

  findById(id: number): Observable<Paiement> {
    return this.http.get<Paiement>(`${this.apiUrl}/${id}`);
  }

  create(paiement: Paiement): Observable<Paiement> {
    return this.http.post<Paiement>(this.apiUrl, paiement);
  }

  update(id: number, paiement: Paiement): Observable<Paiement> {
    return this.http.put<Paiement>(`${this.apiUrl}/${id}`, paiement);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  getTotalRevenues(): Observable<number> {
    return this.http.get<number>(`${this.apiUrl}/revenus/total`);
  }

  // ── Étudiant connecté ──

  mesPaiements(): Observable<Paiement[]> {
    const t = Date.now();
    return this.http.get<Paiement[]>(`${this.apiUrl}/mes-paiements`, { params: { _t: t.toString() } });
  }

  /** Confirme un paiement Wave (référence obligatoire) : passage immédiat au statut Payé. */
  soumettrePreuve(id: number, reference: string, commentaire: string, fichier: File | null): Observable<Paiement> {
    const formData = new FormData();
    if (reference) formData.append('reference', reference);
    if (commentaire) formData.append('commentaire', commentaire);
    if (fichier) formData.append('fichier', fichier);
    return this.http.post<Paiement>(`${this.apiUrl}/${id}/soumettre`, formData);
  }

  /** Préfixe un chemin de fichier renvoyé par le backend (ex: preuvePath) avec l'origine de l'API. */
  fileUrl(path: string | undefined): string {
    if (!path) return '';
    return path.startsWith('http') ? path : `${environment.apiBase}${path}`;
  }

  // ── QR Codes Wave du club (un par montant, même numéro Wave pour tous) ──

  private qrCodesUrl = `${environment.apiBase}/api/qr-codes-wave`;

  getQrCodesWave(): Observable<QrCodeWave[]> {
    return this.http.get<QrCodeWave[]>(this.qrCodesUrl);
  }

  ajouterQrCodeWave(montant: number, image: string): Observable<QrCodeWave> {
    return this.http.post<QrCodeWave>(this.qrCodesUrl, { montant, image });
  }

  updateQrCodeWave(id: number, montant: number, image: string): Observable<QrCodeWave> {
    return this.http.put<QrCodeWave>(`${this.qrCodesUrl}/${id}`, { montant, image });
  }

  supprimerQrCodeWave(id: number): Observable<void> {
    return this.http.delete<void>(`${this.qrCodesUrl}/${id}`);
  }

  // ── Configuration Wave officielle (numéro + bénéficiaire, une seule ligne) ──

  private waveConfigUrl = `${environment.apiBase}/api/wave-config`;

  getWaveConfig(): Observable<WaveConfig> {
    return this.http.get<WaveConfig>(this.waveConfigUrl);
  }

  updateWaveConfig(numeroWave: string, beneficiaire: string): Observable<WaveConfig> {
    return this.http.put<WaveConfig>(this.waveConfigUrl, { numeroWave, beneficiaire });
  }
}
