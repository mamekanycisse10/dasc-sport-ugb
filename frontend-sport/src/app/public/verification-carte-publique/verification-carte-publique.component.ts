import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { NgClass } from '@angular/common';
import { timeout } from 'rxjs/operators';
import { LanguageService } from '../../core/services/language.service';
import { IconComponent } from '../../shared/ui/icon/icon.component';

interface VerificationPubliqueResult {
  valide: boolean;
  motifInvalidite?: string;
  nom?: string;
  prenom?: string;
  numeroMembre?: string;
  typePratiquant?: string;
  type?: string;
  statut?: string;
  validiteCarte?: string;
  photo?: string;
  sexe?: string;
  faculte?: string;
  niveau?: string;
  dateVerification?: string;
}

type Etat = 'chargement' | 'valide' | 'invalide' | 'erreur_reseau' | 'token_manquant';

@Component({
  selector: 'app-verification-carte-publique',
  standalone: true,
  imports: [NgClass, IconComponent],
  templateUrl: './verification-carte-publique.component.html',
  styleUrls: ['./verification-carte-publique.component.css']
})
export class VerificationCartePubliqueComponent implements OnInit {
  lang = inject(LanguageService);

  etat = signal<Etat>('chargement');
  resultat = signal<VerificationPubliqueResult | null>(null);
  erreurMessage = signal('');
  token = '';

  // Les appels API passent par le proxy Angular Dev Server (/api → localhost:8080).
  // Le téléphone appelle 192.168.1.17:4200/api/... et c'est Angular qui relaie vers le backend.
  // Plus besoin d'ouvrir le port 8080 depuis l'extérieur.
  private readonly apiBase = '/api';

  constructor(
    private route: ActivatedRoute,
    private http: HttpClient
  ) {}

  ngOnInit(): void {
    this.token = this.route.snapshot.queryParamMap.get('token') ?? '';

    if (!this.token.trim()) {
      this.etat.set('token_manquant');
      return;
    }

    this.verifier(this.token.trim());
  }

  private verifier(token: string): void {
    const url = `${this.apiBase}/public/verification?token=${encodeURIComponent(token)}`;

    this.http.get<VerificationPubliqueResult>(url)
      .pipe(timeout(10000))
      .subscribe({
        next: (r) => {
          this.resultat.set(r);
          this.etat.set(r.valide ? 'valide' : 'invalide');
        },
        error: (err) => {
          const msg = err?.name === 'TimeoutError'
            ? 'Le serveur met trop de temps à répondre. Vérifiez que le PC et le téléphone sont sur le même réseau Wi-Fi.'
            : err?.status === 0
              ? 'Le serveur de vérification est inaccessible. Vérifiez votre connexion réseau.'
              : `Erreur serveur (${err?.status ?? '?'}). Contactez l\'administration.`;
          this.erreurMessage.set(msg);
          this.etat.set('erreur_reseau');
        }
      });
  }

  retenter(): void {
    this.etat.set('chargement');
    this.erreurMessage.set('');
    this.verifier(this.token);
  }

  get bannerClass(): string {
    if (this.etat() === 'valide') {
      return this.resultat()?.sexe === 'M' ? 'banner-valide-homme' : 'banner-valide-femme';
    }
    return 'banner-invalide';
  }

  get photoUrl(): string {
    const p = this.resultat()?.photo;
    if (!p) return '';
    // Les photos passent aussi par le proxy (/uploads/ → backend)
    return p.startsWith('http') || p.startsWith('data:') ? p : p;
  }

  get initiales(): string {
    const r = this.resultat();
    if (!r) return '?';
    return ((r.prenom?.[0] ?? '') + (r.nom?.[0] ?? '')).toUpperCase() || '?';
  }
}
