import { Component, inject, signal, OnInit, computed } from '@angular/core';
import { NgClass, DatePipe, DecimalPipe } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { PaiementService } from '../../core/services/paiement.service';
import { ReservationService } from '../../core/services/reservation.service';
import { EtudiantService } from '../../core/services/etudiant.service';
import { ActiviteService } from '../../core/services/activite.service';
import { ToastService } from '../../core/services/toast.service';
import { Paiement, Reservation, Etudiant, Activite, QrCodeWave, WaveConfig } from '../../core/models/models';
import { LanguageService } from '../../core/services/language.service';
import { IconComponent } from '../../shared/ui/icon/icon.component';

type Tri = 'date' | 'montant' | 'etudiant';
const PRIMARY_RGB: [number, number, number] = [27, 58, 107];

@Component({
  selector: 'app-paiements',
  standalone: true,
  imports: [NgClass, DatePipe, DecimalPipe, FormsModule, ReactiveFormsModule, IconComponent],
  templateUrl: './paiements.component.html',
  styleUrls: ['./paiements.component.css']
})
export class PaiementsComponent implements OnInit {
  private service = inject(PaiementService);
  lang = inject(LanguageService);
  private reservationService = inject(ReservationService);
  private etudiantService = inject(EtudiantService);
  private activiteService = inject(ActiviteService);
  private toastService = inject(ToastService);
  private fb = inject(FormBuilder);

  paiements = signal<Paiement[]>([]);
  reservations = signal<Reservation[]>([]);
  etudiants = signal<Etudiant[]>([]);
  activites = signal<Activite[]>([]);
  loading = signal(true);
  showModal = signal(false);
  submitting = signal(false);
  activeTab = signal<string>('TOUTES');
  searchTerm = signal('');
  filterEtudiantId = signal<number | null>(null);
  filterActiviteId = signal<number | null>(null);
  filterDateDebut = signal('');
  filterDateFin = signal('');

  detailPaiement = signal<Paiement | null>(null);
  deleteTarget = signal<Paiement | null>(null);
  deleting = signal(false);

  qrCodesWave = signal<QrCodeWave[]>([]);
  qrCodeUploading = signal(false);
  qrReplacingId = signal<number | null>(null);
  nouveauQrMontant = signal<number | null>(null);

  waveConfig = signal<WaveConfig | null>(null);
  numeroWaveEdit = signal('');
  beneficiaireEdit = signal('');
  savingWaveConfig = signal(false);
  waveOpen = signal(false);

  // Tri
  sortBy = signal<Tri>('date');
  sortDir = signal<'asc' | 'desc'>('desc');

  // Pagination
  page = signal(1);
  pageSize = 10;

  modesPaiement = ['WAVE', 'ESPECES', 'MOBILE_MONEY', 'VIREMENT', 'CARTE'];

  get typesPaiement() {
    return [
      { value: 'INSCRIPTION', label: this.lang.t('adm.pay.type_inscription') },
      { value: 'MENSUALITE',  label: this.lang.t('adm.pay.type_monthly') }
    ];
  }

  get tabs() {
    return [
      { key: 'EN_ATTENTE', label: this.lang.t('adm.pay.tab_pending') },
      { key: 'PAYE',       label: this.lang.t('adm.pay.tab_paid') },
      { key: 'TOUTES',     label: this.lang.t('adm.pay.tab_all') }
    ];
  }

  form = this.fb.group({
    typePaiement: ['MENSUALITE', Validators.required],
    etudiantId: [null as number | null, Validators.required],
    activiteId: [null as number | null],
    moisConcerne: [''],
    montant: [0, [Validators.required, Validators.min(1)]],
    dateLimiteDate: [''],
    reservationId: [null as number | null],
    modePaiement: [''],
    statut: ['EN_ATTENTE']
  });

  // ── Filtre statut + recherche + étudiant/activité/période ──
  filteredBase = computed(() => {
    const tab = this.activeTab();
    let list = tab === 'TOUTES' ? this.paiements() : this.paiements().filter(p => p.statut === tab);

    const q = this.searchTerm().trim().toLowerCase();
    if (q) {
      list = list.filter(p =>
        `${p.etudiantPrenom || ''} ${p.etudiantNom || ''}`.toLowerCase().includes(q) ||
        (p.activiteNom || '').toLowerCase().includes(q) ||
        (p.reference || '').toLowerCase().includes(q)
      );
    }

    const etudiantId = this.filterEtudiantId();
    if (etudiantId) list = list.filter(p => p.etudiantId === etudiantId);

    const activiteId = this.filterActiviteId();
    if (activiteId) list = list.filter(p => p.activiteId === activiteId);

    const debut = this.filterDateDebut();
    if (debut) list = list.filter(p => p.createdAt && p.createdAt >= debut);

    const fin = this.filterDateFin();
    if (fin) list = list.filter(p => p.createdAt && p.createdAt <= fin + 'T23:59:59');

    return list;
  });

  // ── Tri ──
  filtered = computed(() => {
    const list = [...this.filteredBase()];
    const by = this.sortBy();
    const dir = this.sortDir() === 'asc' ? 1 : -1;

    list.sort((a, b) => {
      if (by === 'montant') return ((a.montant || 0) - (b.montant || 0)) * dir;
      if (by === 'etudiant') return `${a.etudiantPrenom || ''} ${a.etudiantNom || ''}`.localeCompare(`${b.etudiantPrenom || ''} ${b.etudiantNom || ''}`) * dir;
      return (new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime()) * dir;
    });
    return list;
  });

  // ── Pagination ──
  paginated = computed(() => {
    const start = (this.page() - 1) * this.pageSize;
    return this.filtered().slice(start, start + this.pageSize);
  });

  totalPages = computed(() => Math.max(1, Math.ceil(this.filtered().length / this.pageSize)));

  countByStatut(statut: string): number {
    return this.paiements().filter(p => p.statut === statut).length;
  }

  totalRevenus = computed(() =>
    this.paiements().filter(p => p.statut === 'PAYE').reduce((sum, p) => sum + (p.montant || 0), 0)
  );

  ngOnInit(): void {
    this.load();
    this.reservationService.findAll().subscribe({ next: d => this.reservations.set(d), error: () => {} });
    this.etudiantService.findAll().subscribe({ next: d => this.etudiants.set(d), error: () => {} });
    this.activiteService.findAll().subscribe({ next: d => this.activites.set(d), error: () => {} });
    this.loadQrCode();
    this.loadWaveConfig();
  }

  load(): void {
    this.loading.set(true);
    this.service.findAll().subscribe({
      next: data => { this.paiements.set(data); this.loading.set(false); },
      error: () => this.loading.set(false)
    });
  }

  // ── Recherche / filtre / tri : réinitialiser la pagination ──

  setSearch(v: string): void { this.searchTerm.set(v); this.page.set(1); }
  setTab(key: string): void { this.activeTab.set(key); this.page.set(1); }
  setFilterEtudiant(v: string): void { this.filterEtudiantId.set(v ? +v : null); this.page.set(1); }
  setFilterActivite(v: string): void { this.filterActiviteId.set(v ? +v : null); this.page.set(1); }
  setFilterDateDebut(v: string): void { this.filterDateDebut.set(v); this.page.set(1); }
  setFilterDateFin(v: string): void { this.filterDateFin.set(v); this.page.set(1); }

  toggleTri(colonne: Tri): void {
    if (this.sortBy() === colonne) {
      this.sortDir.update(d => d === 'asc' ? 'desc' : 'asc');
    } else {
      this.sortBy.set(colonne);
      this.sortDir.set('asc');
    }
    this.page.set(1);
  }

  triIcone(colonne: Tri): string {
    if (this.sortBy() !== colonne) return '↕';
    return this.sortDir() === 'asc' ? '↑' : '↓';
  }

  goPage(p: number): void { if (p >= 1 && p <= this.totalPages()) this.page.set(p); }
  pages(): number[] { return Array.from({ length: this.totalPages() }, (_, i) => i + 1); }

  // ── QR Codes Wave du club (un par montant) ──

  loadQrCode(): void {
    this.service.getQrCodesWave().subscribe({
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
      this.service.ajouterQrCodeWave(this.nouveauQrMontant()!, reader.result as string).subscribe({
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
      this.service.updateQrCodeWave(qr.id!, qr.montant!, reader.result as string).subscribe({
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
    if (!confirm(this.lang.t('adm.pay.confirm_delete_qr').replace('{montant}', String(qr.montant)))) return;
    this.service.supprimerQrCodeWave(qr.id).subscribe({
      next: () => {
        this.qrCodesWave.update(list => list.filter(q => q.id !== qr.id));
        this.toastService.success(this.lang.t('adm.pay.toast_qr_deleted'));
      },
      error: () => this.toastService.error(this.lang.t('adm.res.toast_err'))
    });
  }

  // ── Numéro Wave officiel ──

  loadWaveConfig(): void {
    this.service.getWaveConfig().subscribe({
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
    this.service.updateWaveConfig(this.numeroWaveEdit().trim(), this.beneficiaireEdit().trim()).subscribe({
      next: data => {
        this.waveConfig.set(data);
        this.savingWaveConfig.set(false);
        this.toastService.success(this.lang.t('adm.pay.toast_wave_saved'));
      },
      error: () => { this.savingWaveConfig.set(false); this.toastService.error(this.lang.t('adm.res.toast_err')); }
    });
  }

  // ── Ajout d'une échéance ──

  openAdd(): void {
    this.form.reset({ typePaiement: 'MENSUALITE', statut: 'EN_ATTENTE', montant: 0 });
    this.showModal.set(true);
  }

  closeModal(): void { this.showModal.set(false); }

  onActiviteChange(): void {
    const activiteId = this.form.value.activiteId;
    const activite = this.activites().find(a => a.id === activiteId);
    if (activite?.prix && this.form.value.typePaiement === 'MENSUALITE') {
      this.form.patchValue({ montant: activite.prix });
    }
  }

  submit(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.submitting.set(true);
    const raw = this.form.value as any;
    const data: Paiement = {
      typePaiement: raw.typePaiement,
      etudiantId: raw.etudiantId,
      activiteId: raw.activiteId || undefined,
      moisConcerne: raw.moisConcerne || undefined,
      dateLimite: raw.dateLimiteDate ? `${raw.dateLimiteDate}T23:59:59` : undefined,
      montant: raw.montant,
      reservationId: raw.reservationId || undefined,
      modePaiement: raw.modePaiement || undefined,
      statut: raw.statut
    };
    this.service.create(data).subscribe({
      next: () => {
        this.toastService.success(this.lang.t('adm.pay.toast_saved'));
        this.closeModal(); this.submitting.set(false); this.load();
      },
      error: (err) => { this.toastService.error(err?.error?.message || this.lang.t('adm.res.toast_err')); this.submitting.set(false); }
    });
  }

  openDetail(p: Paiement): void { this.detailPaiement.set(p); }
  closeDetail(): void { this.detailPaiement.set(null); }

  // ── Suppression (housekeeping — retirer une échéance créée par erreur) ──

  requestDelete(p: Paiement): void { this.deleteTarget.set(p); }
  cancelDelete(): void { this.deleteTarget.set(null); }

  confirmDelete(): void {
    const target = this.deleteTarget();
    if (!target?.id) return;
    this.deleting.set(true);
    this.service.delete(target.id).subscribe({
      next: () => {
        this.toastService.success(this.lang.t('adm.pay.toast_deleted'));
        this.paiements.update(list => list.filter(p => p.id !== target.id));
        this.deleting.set(false);
        this.deleteTarget.set(null);
      },
      error: () => { this.toastService.error(this.lang.t('adm.pay.toast_err_del')); this.deleting.set(false); }
    });
  }

  // ── Export PDF / Excel (respecte les filtres/recherche/tri actifs) ──

  private lignesExport(): (string | number)[][] {
    return this.filtered().map(p => [
      p.id ?? '',
      p.etudiantNom ? `${p.etudiantPrenom} ${p.etudiantNom}` : '—',
      p.activiteNom || '—',
      this.getTypeLabel(p.typePaiement),
      p.moisConcerne || '—',
      p.montant ?? 0,
      p.createdAt ? new Date(p.createdAt).toLocaleDateString('fr-FR') : '—',
      p.reference || '—',
      this.getStatutLabel(p.statut).replace(/^[^\s]+\s/, ''),
      p.modePaiement || '—'
    ]);
  }

  exporterPdf(): void {
    const doc = new jsPDF({ orientation: 'landscape' });
    doc.setFillColor(...PRIMARY_RGB);
    doc.rect(0, 0, 297, 20, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(14);
    doc.text(this.lang.t('adm.pay.export.title'), 10, 13);

    autoTable(doc, {
      startY: 26,
      head: [[
        this.lang.t('adm.pay.export.col_id'),
        this.lang.t('adm.pay.export.col_member'),
        this.lang.t('adm.pay.export.col_activity'),
        this.lang.t('adm.pay.export.col_type'),
        this.lang.t('adm.pay.export.col_month'),
        this.lang.t('adm.pay.export.col_amount'),
        this.lang.t('adm.pay.export.col_date'),
        this.lang.t('adm.pay.export.col_ref'),
        this.lang.t('adm.pay.export.col_status'),
        this.lang.t('adm.pay.export.col_mode')
      ]],
      body: this.lignesExport(),
      headStyles: { fillColor: PRIMARY_RGB },
      styles: { fontSize: 8 },
      theme: 'grid',
    });

    doc.save(`paiements-${new Date().toISOString().slice(0, 10)}.pdf`);
  }

  exporterExcel(): void {
    const t = (k: string) => this.lang.t(k);
    const rows = this.filtered().map(p => ({
      [t('adm.pay.export.col_id')]: p.id,
      [t('adm.pay.export.col_member')]: p.etudiantNom ? `${p.etudiantPrenom} ${p.etudiantNom}` : '—',
      [t('adm.pay.export.col_activity')]: p.activiteNom || '—',
      [t('adm.pay.export.col_type')]: this.getTypeLabel(p.typePaiement),
      [t('adm.pay.export.col_month')]: p.moisConcerne || '—',
      [t('adm.pay.export.col_amount')]: p.montant ?? 0,
      [t('adm.pay.export.col_date')]: p.createdAt ? new Date(p.createdAt).toLocaleDateString('fr-FR') : '—',
      [t('adm.pay.export.col_ref')]: p.reference || '—',
      [t('adm.pay.export.col_status')]: this.getStatutLabel(p.statut).replace(/^[^\s]+\s/, ''),
      [t('adm.pay.export.col_mode')]: p.modePaiement || '—'
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, this.lang.t('adm.pay.export.sheet'));
    XLSX.writeFile(wb, `paiements-${new Date().toISOString().slice(0, 10)}.xlsx`);
  }

  getFileUrl(path: string | undefined): string { return this.service.fileUrl(path); }

  getStatutClass(s: string | undefined): string {
    const m: Record<string, string> = { EN_ATTENTE: 'badge-warning', PAYE: 'badge-success', REFUSE: 'badge-danger', ANNULE: 'badge-gray' };
    return m[s || ''] || 'badge-gray';
  }

  getStatutLabel(s: string | undefined): string {
    const m: Record<string, string> = {
      EN_ATTENTE: this.lang.t('adm.pay.stat_pending'),
      PAYE:       this.lang.t('adm.pay.stat_paid'),
      REFUSE:     this.lang.t('adm.pay.stat_refused'),
      ANNULE:     this.lang.t('adm.pay.stat_cancelled'),
    };
    return m[s || ''] || (s || '—');
  }

  getTypeLabel(t: string | undefined): string {
    return this.typesPaiement.find(tp => tp.value === t)?.label || t || '—';
  }

  initiales(prenom?: string, nom?: string): string {
    return `${prenom?.charAt(0) ?? ''}${nom?.charAt(0) ?? ''}`.toUpperCase() || '?';
  }

  f(n: string) { return this.form.get(n)!; }
}
