import { Component, inject, signal, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { PaiementService } from '../../core/services/paiement.service';
import { MensualiteService } from '../../core/services/mensualite.service';
import { ToastService } from '../../core/services/toast.service';
import { QrCodeWave, WaveConfig, ConfirmerPaiementScan } from '../../core/models/models';
import { LanguageService } from '../../core/services/language.service';
import { IconComponent } from '../../shared/ui/icon/icon.component';

@Component({
  selector: 'app-payer-mensualite',
  standalone: true,
  imports: [DecimalPipe, FormsModule, IconComponent],
  templateUrl: './payer-mensualite.component.html',
  styleUrls: ['./payer-mensualite.component.css']
})
export class PayerMensualiteComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private paiementService = inject(PaiementService);
  private mensualiteService = inject(MensualiteService);
  private toast = inject(ToastService);
  lang = inject(LanguageService);

  qrCodes = signal<QrCodeWave[]>([]);
  waveConfig = signal<WaveConfig | null>(null);
  loading = signal(true);
  hasError = signal(false);

  moisConcerne = signal('');  // "2026-08" depuis le param ?mois

  // Référence Wave par id de QR code (l'étudiant choisit le QR qu'il a scanné)
  references: Record<number, string> = {};
  submitting = signal<number | null>(null);  // id du QR en cours de soumission

  ngOnInit(): void {
    const mois = this.route.snapshot.queryParamMap.get('mois') || '';
    this.moisConcerne.set(mois);
    this.charger();
  }

  charger(): void {
    this.loading.set(true);
    this.hasError.set(false);

    this.paiementService.getQrCodesWave().subscribe({
      next: data => {
        this.qrCodes.set([...data].sort((a, b) => (a.montant ?? 0) - (b.montant ?? 0)));
        this.loading.set(false);
      },
      error: () => {
        this.hasError.set(true);
        this.loading.set(false);
      }
    });

    this.paiementService.getWaveConfig().subscribe({
      next: cfg => this.waveConfig.set(cfg),
      error: () => {}
    });
  }

  confirmer(qr: QrCodeWave): void {
    const mois = this.moisConcerne();
    if (!mois) {
      this.toast.warning(this.lang.t('etu.payer.warn_no_mois'));
      return;
    }
    const ref = (this.references[qr.id!] ?? '').trim();
    if (!ref) {
      this.toast.warning(this.lang.t('etu.payer.warn_no_ref'));
      return;
    }
    this.submitting.set(qr.id!);
    const payload: ConfirmerPaiementScan = {
      moisConcerne: mois,
      montant:      qr.montant,
      reference:    ref,
      modePaiement: 'WAVE'
    };
    this.mensualiteService.payerParScan(payload).subscribe({
      next: () => {
        this.toast.success(this.lang.t('toast.pay_success'));
        this.submitting.set(null);
        this.router.navigate(['/espace-etudiant/paiements']);
      },
      error: err => {
        this.toast.error(err?.error?.message ?? this.lang.t('toast.pay_error'));
        this.submitting.set(null);
      }
    });
  }

  getMoisLabel(): string {
    const mois = this.moisConcerne();
    if (!mois) return '';
    const m = mois.trim();
    const ym = m.match(/^(\d{4})-(\d{2})$/);
    if (ym) {
      const d = new Date(Number(ym[1]), Number(ym[2]) - 1, 1);
      const locale = this.lang.currentLang() === 'en' ? 'en-US' : 'fr-FR';
      return d.toLocaleDateString(locale, { month: 'long', year: 'numeric' });
    }
    return m;
  }

  retour(): void {
    this.router.navigate(['/espace-etudiant/paiements']);
  }
}
