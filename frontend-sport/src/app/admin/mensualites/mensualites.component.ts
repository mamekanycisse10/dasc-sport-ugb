import { Component, inject, signal, OnInit } from '@angular/core';
import { NgIf, NgClass, DecimalPipe, DatePipe } from '@angular/common';
import { MensualiteService } from '../../core/services/mensualite.service';
import { PaiementService } from '../../core/services/paiement.service';
import { ToastService } from '../../core/services/toast.service';
import { LanguageService } from '../../core/services/language.service';
import { MensualiteStats, QrCodeWave, WaveConfig } from '../../core/models/models';
import { IconComponent } from '../../shared/ui/icon/icon.component';

@Component({
  selector: 'app-mensualites-admin',
  standalone: true,
  imports: [NgIf, NgClass, DecimalPipe, DatePipe, IconComponent],
  templateUrl: './mensualites.component.html',
  styleUrls: ['./mensualites.component.css']
})
export class MensualitesAdminComponent implements OnInit {
  private service        = inject(MensualiteService);
  private paiementService = inject(PaiementService);
  private toastService   = inject(ToastService);
  lang = inject(LanguageService);

  // ── Stats ───────────────────────────────────────────────────────────────────
  stats       = signal<MensualiteStats | null>(null);
  moisCourant = signal(this.formatMois(new Date().getFullYear(), new Date().getMonth() + 1));

  // ── QR Codes Wave ───────────────────────────────────────────────────────────
  qrCodesWave      = signal<QrCodeWave[]>([]);
  qrCodeUploading  = signal(false);
  qrReplacingId    = signal<number | null>(null);
  nouveauQrMontant = signal<number | null>(null);

  // ── Configuration Wave ──────────────────────────────────────────────────────
  waveConfig       = signal<WaveConfig | null>(null);
  numeroWaveEdit   = signal('');
  beneficiaireEdit = signal('');
  savingWaveConfig = signal(false);
  waveOpen         = signal(false);

  // ── QR Code du mois ─────────────────────────────────────────────────────────
  qrMoisImage   = signal('');
  qrMoisCible   = signal(this.formatMois(new Date().getFullYear(), new Date().getMonth() + 1));
  loadingQrMois = signal(false);

  ngOnInit(): void {
    this.loadStats();
    this.loadQrCode();
    this.loadWaveConfig();
  }

  // ── Stats ────────────────────────────────────────────────────────────────────
  loadStats(): void {
    this.service.getStats(this.moisCourant()).subscribe({
      next: stats => this.stats.set(stats),
      error: () => {}
    });
  }

  // ── QR Code du mois ─────────────────────────────────────────────────────────
  genererQrMois(): void {
    this.loadingQrMois.set(true);
    this.service.getQrMois(this.qrMoisCible()).subscribe({
      next: res => { this.qrMoisImage.set(res.image); this.loadingQrMois.set(false); },
      error: () => { this.toastService.error(this.lang.t('toast.qr_error')); this.loadingQrMois.set(false); }
    });
  }

  telechargerQrMois(): void {
    const img = this.qrMoisImage();
    if (!img) return;
    const a = document.createElement('a');
    a.href = img;
    a.download = `qr-mensualite-${this.qrMoisCible()}.png`;
    a.click();
  }

  // ── QR Codes Wave ───────────────────────────────────────────────────────────
  loadQrCode(): void {
    this.paiementService.getQrCodesWave().subscribe({
      next: data => this.qrCodesWave.set(data),
      error: () => this.qrCodesWave.set([])
    });
  }

  onQrCodeFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    if (!this.nouveauQrMontant() || this.nouveauQrMontant()! <= 0) {
      this.toastService.warning(this.lang.t('adm.pay.toast_qr_amount_req'));
      input.value = '';
      return;
    }
    if (!file.type.startsWith('image/')) {
      this.toastService.error(this.lang.t('adm.pay.toast_img_req'));
      input.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      this.qrCodeUploading.set(true);
      this.paiementService.ajouterQrCodeWave(this.nouveauQrMontant()!, reader.result as string).subscribe({
        next: data => {
          this.qrCodesWave.update(list => [...list, data].sort((a, b) => (a.montant || 0) - (b.montant || 0)));
          this.qrCodeUploading.set(false);
          this.nouveauQrMontant.set(null);
          this.toastService.success(this.lang.t('adm.pay.toast_qr_added'));
        },
        error: (err) => { this.qrCodeUploading.set(false); this.toastService.error(err?.error?.message || this.lang.t('adm.res.toast_err')); }
      });
    };
    reader.readAsDataURL(file);
    input.value = '';
  }

  remplacerQrFichier(qr: QrCodeWave, event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file || !qr.id) return;
    if (!file.type.startsWith('image/')) {
      this.toastService.error(this.lang.t('adm.pay.toast_img_req'));
      input.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      this.qrReplacingId.set(qr.id!);
      this.paiementService.updateQrCodeWave(qr.id!, qr.montant!, reader.result as string).subscribe({
        next: data => {
          this.qrCodesWave.update(list => list.map(q => q.id === data.id ? data : q));
          this.qrReplacingId.set(null);
          this.toastService.success(this.lang.t('adm.pay.toast_qr_replaced'));
        },
        error: (err) => { this.qrReplacingId.set(null); this.toastService.error(err?.error?.message || this.lang.t('adm.res.toast_err')); }
      });
    };
    reader.readAsDataURL(file);
    input.value = '';
  }

  supprimerQrCode(qr: QrCodeWave): void {
    if (!qr.id) return;
    const locale = this.lang.currentLang() === 'en' ? 'en-US' : 'fr-FR';
    const montantFmt = (qr.montant ?? 0).toLocaleString(locale);
    if (!confirm(this.lang.t('adm.pay.confirm_delete_qr').replace('{montant}', montantFmt))) return;
    this.paiementService.supprimerQrCodeWave(qr.id).subscribe({
      next: () => {
        this.qrCodesWave.update(list => list.filter(q => q.id !== qr.id));
        this.toastService.success(this.lang.t('adm.pay.toast_qr_deleted'));
      },
      error: () => this.toastService.error(this.lang.t('adm.res.toast_err'))
    });
  }

  // ── Configuration Wave ──────────────────────────────────────────────────────
  loadWaveConfig(): void {
    this.paiementService.getWaveConfig().subscribe({
      next: data => {
        this.waveConfig.set(data);
        this.numeroWaveEdit.set(data.numeroWave || '');
        this.beneficiaireEdit.set(data.beneficiaire || '');
      },
      error: () => {}
    });
  }

  enregistrerWaveConfig(): void {
    this.savingWaveConfig.set(true);
    this.paiementService.updateWaveConfig(this.numeroWaveEdit().trim(), this.beneficiaireEdit().trim()).subscribe({
      next: data => {
        this.waveConfig.set(data);
        this.savingWaveConfig.set(false);
        this.toastService.success(this.lang.t('adm.pay.toast_wave_saved'));
      },
      error: () => { this.savingWaveConfig.set(false); this.toastService.error(this.lang.t('adm.res.toast_err')); }
    });
  }

  // ── Helpers ─────────────────────────────────────────────────────────────────
  formatMois(annee: number, mois: number): string {
    return `${annee}-${String(mois).padStart(2, '0')}`;
  }
}
