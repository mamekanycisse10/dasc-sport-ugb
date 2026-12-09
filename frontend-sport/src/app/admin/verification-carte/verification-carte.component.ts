import {
  Component,
  inject,
  signal,
  ViewChild,
  ElementRef,
  OnDestroy,
  NgZone
} from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { DatePipe, NgClass } from '@angular/common';
import { CarteMembre } from '../../core/models/models';
import { LanguageService } from '../../core/services/language.service';
import { environment } from '../../../environments/environment';
import { IconComponent } from '../../shared/ui/icon/icon.component';

interface VerificationResultat {
  accesAutorise: boolean;
  motifRefus?: string;
  carte?: CarteMembre;
  verificationId?: number;
}

interface VerifHistorique {
  id: number;
  membreId?: number;
  membreType?: string;
  membreNom: string;
  membrePrenom: string;
  accesAutorise: boolean;
  motifRefus?: string;
  agentEmail?: string;
  dateControle: string;
}

type Etat = 'idle' | 'scanning' | 'loading' | 'result';

@Component({
  selector: 'app-verification-carte',
  standalone: true,
  imports: [FormsModule, NgClass, DatePipe, IconComponent],
  templateUrl: './verification-carte.component.html',
  styleUrls: ['./verification-carte.component.css']
})
export class VerificationCarteComponent implements OnDestroy {

  private readonly http = inject(HttpClient);
  private readonly zone = inject(NgZone);
  readonly lang = inject(LanguageService);
  private readonly api = `${environment.apiBase}/api/verification`;
  readonly apiBase = environment.apiBase;

  // ── État de l'interface ───────────────────────────────────────────────────

  state = signal<Etat>('idle');
  resultat = signal<VerificationResultat | null>(null);
  networkError = signal(false);
  historique = signal<VerifHistorique[]>([]);
  showHistorique = signal(false);
  loadingHistorique = signal(false);

  manualInputVal = '';
  erreurMsg = '';

  // getUserMedia disponible sur Chrome, Firefox, Safari 11+, Android, iOS
  readonly scannerSupporte =
    typeof navigator !== 'undefined' &&
    !!navigator.mediaDevices?.getUserMedia;

  // ── Scanner interne ───────────────────────────────────────────────────────

  private stream: MediaStream | null = null;
  private animationId: number | null = null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private jsQRFn: ((d: Uint8ClampedArray, w: number, h: number, opts?: any) => { data: string } | null) | null = null;

  @ViewChild('videoEl', { static: true })
  videoEl!: ElementRef<HTMLVideoElement>;

  @ViewChild('canvasEl', { static: true })
  canvasEl!: ElementRef<HTMLCanvasElement>;

  // ── Type et libellé du résultat ───────────────────────────────────────────

  get resultatType(): 'valid' | 'invalid' | 'inactive' | 'network' {
    if (this.networkError()) return 'network';
    const r = this.resultat();
    if (!r) return 'invalid';
    if (r.accesAutorise) return 'valid';
    if (r.carte?.statut === 'INACTIF') return 'inactive';
    return 'invalid';
  }

  get resultatIcone(): string {
    return { valid: '🟢', inactive: '🟠', network: '⚠️', invalid: '🔴' }[this.resultatType];
  }

  get resultatTitre(): string {
    return {
      valid:    this.lang.t('verif.titre_valid'),
      inactive: this.lang.t('verif.titre_inactive'),
      network:  this.lang.t('verif.titre_network'),
      invalid:  this.lang.t('verif.titre_invalid')
    }[this.resultatType];
  }

  get bannerClass(): string {
    return 'banner-' + this.resultatType;
  }

  // ── Photo / Initiales ─────────────────────────────────────────────────────

  get photoSrc(): string {
    const p = this.resultat()?.carte?.photo;
    if (!p) return '';
    return p.startsWith('http') || p.startsWith('data:') ? p : this.apiBase + p;
  }

  get initiales(): string {
    const c = this.resultat()?.carte;
    if (!c) return '?';
    return ((c.prenom?.[0] ?? '') + (c.nom?.[0] ?? '')).toUpperCase() || '?';
  }

  getStatutClass(s?: string): string {
    if (s === 'ACTIF')    return 'badge-success';
    if (s === 'SUSPENDU') return 'badge-warning';
    return 'badge-secondary';
  }

  getValiditeClass(v?: string): string {
    if (v === 'ACTIVE')  return 'badge-success';
    if (v === 'EXPIREE') return 'badge-danger';
    return 'badge-secondary';
  }

  getMensualiteClass(s?: string): string {
    if (s === 'PAYE')       return 'badge-success';
    if (s === 'EN_ATTENTE') return 'badge-warning';
    return 'badge-danger';
  }

  // ── Chargement lazy de jsQR ───────────────────────────────────────────────

  private async ensureJsQR(): Promise<boolean> {
    if (this.jsQRFn) return true;
    try {
      const mod = await import('jsqr');
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      this.jsQRFn = mod.default as any;
      return true;
    } catch {
      this.erreurMsg = 'Impossible de charger le module de scan QR. Vérifiez votre connexion.';
      return false;
    }
  }

  // ── Caméra ────────────────────────────────────────────────────────────────

  async demarrerScan(): Promise<void> {
    this.erreurMsg = '';
    this.resultat.set(null);
    this.networkError.set(false);

    const ok = await this.ensureJsQR();
    if (!ok) return;

    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1280 },
          height: { ideal: 720 }
        }
      });

      const video = this.videoEl.nativeElement;
      video.srcObject = this.stream;
      await video.play();
      this.state.set('scanning');

      // Boucle hors zone Angular pour éviter change detection à chaque frame
      this.zone.runOutsideAngular(() => this.scannerLoop());

    } catch (err: unknown) {
      this.arreterCamera();
      const e = err as { name?: string };
      if (e?.name === 'NotAllowedError') {
        this.erreurMsg = "Accès à la caméra refusé. Autorisez la caméra dans les paramètres de l'application ou du navigateur.";
      } else if (e?.name === 'NotFoundError') {
        this.erreurMsg = 'Aucune caméra détectée sur cet appareil.';
      } else {
        this.erreurMsg = "Impossible d'accéder à la caméra. Vérifiez que l'application dispose des droits caméra.";
      }
    }
  }

  private scannerLoop(): void {
    if (!this.stream || this.state() !== 'scanning') return;

    const video = this.videoEl.nativeElement;
    const canvas = this.canvasEl.nativeElement;

    if (video.readyState >= 2 && video.videoWidth > 0) {
      if (canvas.width !== video.videoWidth) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
      }

      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = this.jsQRFn?.(img.data, img.width, img.height, {
          inversionAttempts: 'dontInvert'
        });

        if (code?.data) {
          this.zone.run(() => {
            this.arreterCamera();
            this.verifier(code.data);
          });
          return;
        }
      }
    }

    this.animationId = requestAnimationFrame(() => this.scannerLoop());
  }

  arreterCamera(): void {
    if (this.animationId !== null) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }
    this.stream?.getTracks().forEach(t => t.stop());
    this.stream = null;
    const v = this.videoEl?.nativeElement;
    if (v) v.srcObject = null;
  }

  annulerScan(): void {
    this.arreterCamera();
    this.state.set('idle');
  }

  // ── Vérification ──────────────────────────────────────────────────────────

  verifierManuellement(): void {
    const q = this.manualInputVal.trim();
    if (!q) return;
    this.verifier(q);
  }

  verifier(rawInput: string): void {
    // Si le QR contient une URL complète (nouveau format), on extrait uniquement le token UUID
    const token = this.extraireToken(rawInput);

    this.state.set('loading');
    this.erreurMsg = '';
    this.networkError.set(false);

    this.http.post<VerificationResultat>(`${this.api}/scan`, { token }).subscribe({
      next: r => {
        this.resultat.set(r);
        this.state.set('result');
      },
      error: () => {
        this.resultat.set(null);
        this.networkError.set(true);
        this.state.set('result');
      }
    });
  }

  /** Extrait le token UUID depuis une URL de vérification ou retourne l'entrée telle quelle. */
  private extraireToken(input: string): string {
    try {
      const url = new URL(input);
      const t = url.searchParams.get('token');
      if (t) return t;
    } catch {
      // pas une URL valide — c'est un UUID ou numéro de membre direct
    }
    return input;
  }

  // Revient immédiatement au scanner après un résultat
  scannerAutreCarte(): void {
    this.arreterCamera();
    this.resultat.set(null);
    this.networkError.set(false);
    this.erreurMsg = '';
    this.manualInputVal = '';
    this.state.set('idle');
    this.demarrerScan();
  }

  recommencer(): void {
    this.arreterCamera();
    this.state.set('idle');
    this.resultat.set(null);
    this.networkError.set(false);
    this.erreurMsg = '';
    this.manualInputVal = '';
  }

  // ── Historique ────────────────────────────────────────────────────────────

  toggleHistorique(): void {
    const ouvert = !this.showHistorique();
    this.showHistorique.set(ouvert);
    if (ouvert && this.historique().length === 0) {
      this.chargerHistorique();
    }
  }

  rafraichirHistorique(): void {
    this.chargerHistorique();
  }

  private chargerHistorique(): void {
    this.loadingHistorique.set(true);
    this.http.get<VerifHistorique[]>(`${this.api}/historique`).subscribe({
      next: h => { this.historique.set(h); this.loadingHistorique.set(false); },
      error: () => this.loadingHistorique.set(false)
    });
  }

  ngOnDestroy(): void {
    this.arreterCamera();
  }
}
