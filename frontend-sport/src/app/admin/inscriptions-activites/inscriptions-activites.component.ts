import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { NgClass, DatePipe, DecimalPipe } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { InscriptionService } from '../../core/services/inscription.service';
import { MensualiteService } from '../../core/services/mensualite.service';
import { ToastService } from '../../core/services/toast.service';
import { LanguageService } from '../../core/services/language.service';
import { environment } from '../../../environments/environment';
import { IconComponent } from '../../shared/ui/icon/icon.component';
import {
  InscriptionActivite,
  MensualiteSuivi,
  MoisStatut,
  EnregistrerPaiement,
  Paiement
} from '../../core/models/models';

/** Ligne fusionnée : 1 inscription + les 12 mois du membre correspondant */
interface MergedRow {
  inscription: InscriptionActivite;
  moisStatuts: MoisStatut[];
  suiviRef: MensualiteSuivi | null;
}

@Component({
  selector: 'app-inscriptions-activites-admin',
  standalone: true,
  imports: [NgClass, DatePipe, DecimalPipe, FormsModule, ReactiveFormsModule, IconComponent],
  templateUrl: './inscriptions-activites.component.html',
  styleUrls: ['./inscriptions-activites.component.css']
})
export class InscriptionsActivitesAdminComponent implements OnInit {

  readonly apiBase = environment.apiBase;

  // ── Services ────────────────────────────────────────────────────────────────
  private inscriptionService = inject(InscriptionService);
  private mensualiteService  = inject(MensualiteService);
  private toastService       = inject(ToastService);
  private fb                 = inject(FormBuilder);
  lang = inject(LanguageService);

  // ── Données brutes ──────────────────────────────────────────────────────────
  inscriptions = signal<InscriptionActivite[]>([]);
  suivi        = signal<MensualiteSuivi[]>([]);

  // ── UI état ─────────────────────────────────────────────────────────────────
  loading        = signal(true);
  loadingSuivi   = signal(true);
  searchTerm     = signal('');
  activeTab      = signal('');
  memberTypeTab  = signal<'ETUDIANT' | 'AUTRE'>('ETUDIANT');

  // Mois sélectionné au format YYYY-MM (même logique que /admin/mensualites → qrMoisCible)
  selectedMoisAnnee = signal<string>(
    `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`
  );
  // Année extraite du mois sélectionné (réactive automatiquement)
  suiviAnnee = computed(() => parseInt(this.selectedMoisAnnee().split('-')[0]));

  updatingId     = signal<number | null>(null);
  deleteTarget   = signal<InscriptionActivite | null>(null);
  deleting       = signal(false);
  page           = signal(1);
  readonly pageSize = 10;

  // ── Modal paiement ──────────────────────────────────────────────────────────
  showPayerModal   = signal(false);
  selectedMois     = signal<MoisStatut | null>(null);
  selectedEtudiant = signal<MensualiteSuivi | null>(null);
  paying           = signal(false);

  formPaiement = this.fb.group({
    montant:      [5000, [Validators.required, Validators.min(0)]],
    modePaiement: ['ESPECES', Validators.required],
    reference:    [''],
    commentaire:  ['']
  });

  // ── Modal historique ────────────────────────────────────────────────────────
  showHistorique     = signal(false);
  historique         = signal<Paiement[]>([]);
  loadingHistorique  = signal(false);
  historiqueEtudiant = signal<MensualiteSuivi | null>(null);

  // ── Constantes ──────────────────────────────────────────────────────────────
  readonly MOIS_ABREV = ['Jan','Fév','Mar','Avr','Mai','Juin','Juil','Août','Sep','Oct','Nov','Déc'];
  readonly today      = new Date();


  // ── KPI inscriptions (globaux) ───────────────────────────────────────────────
  totalInscriptions = computed(() => this.inscriptions().length);
  enAttente         = computed(() => this.inscriptions().filter(i => i.statut === 'EN_ATTENTE').length);
  validees          = computed(() => this.inscriptions().filter(i => i.statut === 'VALIDEE').length);
  refusees          = computed(() => this.inscriptions().filter(i => i.statut === 'REFUSEE').length);

  // ── Compteurs type membre (null = ETUDIANT par défaut) ───────────────────────
  etudiantCount     = computed(() =>
    this.inscriptions().filter(i => !i.etudiantTypePratiquant || i.etudiantTypePratiquant === 'ETUDIANT').length
  );
  autreMeembreCount = computed(() =>
    this.inscriptions().filter(i => i.etudiantTypePratiquant && i.etudiantTypePratiquant !== 'ETUDIANT').length
  );

  // ── Inscriptions filtrées par type ET par année (pour compteurs de statut) ──
  private inscriptionsParType = computed(() => {
    const annee = this.suiviAnnee();
    const byType = this.memberTypeTab() === 'ETUDIANT'
      ? this.inscriptions().filter(i => !i.etudiantTypePratiquant || i.etudiantTypePratiquant === 'ETUDIANT')
      : this.inscriptions().filter(i => i.etudiantTypePratiquant && i.etudiantTypePratiquant !== 'ETUDIANT');
    return byType.filter(i => !i.createdAt || new Date(i.createdAt).getFullYear() === annee);
  });

  // ── Index suivi par etudiantId ───────────────────────────────────────────────
  private suiviByEtudiantId = computed(() => {
    const map = new Map<number, MensualiteSuivi>();
    for (const s of this.suivi()) map.set(s.etudiantId, s);
    return map;
  });

  // ── TABLEAU FUSIONNÉ : inscriptions + mois du membre ────────────────────────
  mergedFiltered = computed<MergedRow[]>(() => {
    const annee = this.suiviAnnee();

    // 1. Filtre par type de membre (null = ETUDIANT par défaut)
    let list = this.memberTypeTab() === 'ETUDIANT'
      ? this.inscriptions().filter(i => !i.etudiantTypePratiquant || i.etudiantTypePratiquant === 'ETUDIANT')
      : this.inscriptions().filter(i => i.etudiantTypePratiquant && i.etudiantTypePratiquant !== 'ETUDIANT');

    // 2. Filtre par année (year de createdAt)
    list = list.filter(i => !i.createdAt || new Date(i.createdAt).getFullYear() === annee);

    const tab = this.activeTab();
    const q   = this.searchTerm().toLowerCase().trim();

    if (tab) list = list.filter(i => i.statut === tab);
    if (q)   list = list.filter(i =>
      `${i.etudiantPrenom ?? ''} ${i.etudiantNom ?? ''}`.toLowerCase().includes(q) ||
      (i.activiteNom      || '').toLowerCase().includes(q) ||
      (i.etudiantEmail    || '').toLowerCase().includes(q) ||
      (i.etudiantFaculte  || '').toLowerCase().includes(q) ||
      (i.etudiantMatricule|| '').toLowerCase().includes(q)
    );

    const suiviMap = this.suiviByEtudiantId();
    return list.map(inscription => {
      const suiviRef = inscription.etudiantId ? (suiviMap.get(inscription.etudiantId) ?? null) : null;
      return { inscription, moisStatuts: suiviRef?.moisStatuts ?? [], suiviRef };
    });
  });

  mergedPaginated = computed(() => {
    const start = (this.page() - 1) * this.pageSize;
    return this.mergedFiltered().slice(start, start + this.pageSize);
  });

  mergedTotalPages = computed(() => Math.max(1, Math.ceil(this.mergedFiltered().length / this.pageSize)));

  // ── Lifecycle ───────────────────────────────────────────────────────────────
  ngOnInit(): void {
    this.loadInscriptions();
    this.loadSuivi();
  }

  // ── Chargement ──────────────────────────────────────────────────────────────
  loadInscriptions(): void {
    this.loading.set(true);
    this.inscriptionService.findAll().subscribe({
      next: data => {
        this.inscriptions.set(
          [...data]
            .filter(i => i.statut !== 'ANNULEE')
            .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime())
        );
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  loadSuivi(): void {
    this.loadingSuivi.set(true);
    this.mensualiteService.getSuivi(this.suiviAnnee()).subscribe({
      next: data => { this.suivi.set(data); this.loadingSuivi.set(false); },
      error: ()   => { this.loadingSuivi.set(false); }
    });
  }

  // ── Filtres / tabs ──────────────────────────────────────────────────────────
  setTab(key: string): void   { this.activeTab.set(key);  this.page.set(1); }
  setSearch(v: string): void  { this.searchTerm.set(v);   this.page.set(1); }
  setMemberTypeTab(type: 'ETUDIANT' | 'AUTRE'): void {
    this.memberTypeTab.set(type);
    this.activeTab.set('');
    this.page.set(1);
  }
  countByStatut(s: string) {
    return this.inscriptionsParType().filter(i => i.statut === s).length;
  }

  get tabs() {
    return [
      { key: '',           label: this.lang.t('adm.insc.act.tab_all') },
      { key: 'EN_ATTENTE', label: this.lang.t('adm.insc.act.tab_pending') },
      { key: 'VALIDEE',    label: this.lang.t('adm.insc.act.tab_validated') },
      { key: 'REFUSEE',    label: this.lang.t('adm.insc.act.tab_refused') },
    ];
  }

  // ── Pagination ──────────────────────────────────────────────────────────────
  goPage(p: number): void { if (p >= 1 && p <= this.mergedTotalPages()) this.page.set(p); }
  pages(): number[]       { return Array.from({ length: this.mergedTotalPages() }, (_, i) => i + 1); }

  // ── Changement de mois/année : filtre inscriptions + recharge mensualités ────
  onMoisAnneeChange(moisAnnee: string): void {
    if (!moisAnnee) return;
    this.selectedMoisAnnee.set(moisAnnee);
    this.page.set(1);
    this.loadSuivi(); // utilisera this.suiviAnnee() mis à jour par le computed
  }

  // ── Actions inscriptions ────────────────────────────────────────────────────
  valider(i: InscriptionActivite): void {
    if (!i.id) return;
    this.updatingId.set(i.id);
    this.inscriptionService.updateStatut(i.id, 'VALIDEE').subscribe({
      next: updated => {
        this.inscriptions.update(list => list.map(x => x.id === updated.id ? updated : x));
        this.toastService.success(`${i.etudiantPrenom} ${i.etudiantNom} — ${this.lang.t('adm.stat.validated')}`);
        this.updatingId.set(null);
      },
      error: () => { this.toastService.error(this.lang.t('adm.insc.act.toast_err_val')); this.updatingId.set(null); }
    });
  }

  refuser(i: InscriptionActivite): void {
    if (!i.id) return;
    this.updatingId.set(i.id);
    this.inscriptionService.updateStatut(i.id, 'REFUSEE').subscribe({
      next: updated => {
        this.inscriptions.update(list => list.map(x => x.id === updated.id ? updated : x));
        this.toastService.success(`${i.etudiantPrenom} ${i.etudiantNom} — ${this.lang.t('adm.stat.refused')}`);
        this.updatingId.set(null);
      },
      error: () => { this.toastService.error(this.lang.t('adm.insc.act.toast_err_ref')); this.updatingId.set(null); }
    });
  }

  requestDelete(i: InscriptionActivite): void { this.deleteTarget.set(i); }
  cancelDelete(): void                         { this.deleteTarget.set(null); }

  confirmDelete(): void {
    const target = this.deleteTarget();
    if (!target?.id) return;
    this.deleting.set(true);
    this.inscriptionService.annuler(target.id).subscribe({
      next: () => {
        this.inscriptions.update(list => list.filter(x => x.id !== target.id));
        this.toastService.success(this.lang.t('adm.insc.act.toast_deleted'));
        this.deleting.set(false);
        this.deleteTarget.set(null);
      },
      error: () => { this.toastService.error(this.lang.t('adm.insc.act.toast_err_del')); this.deleting.set(false); }
    });
  }

  // ── Payer un mois depuis la ligne fusionnée ──────────────────────────────────
  openPayerFromRow(row: MergedRow, mois: MoisStatut): void {
    if (mois.statut === 'PAYE' || !row.inscription.etudiantId) return;
    const etudiant: MensualiteSuivi = row.suiviRef ?? {
      etudiantId:    row.inscription.etudiantId,
      etudiantNom:   row.inscription.etudiantNom   ?? '',
      etudiantPrenom:row.inscription.etudiantPrenom ?? '',
      etudiantEmail: row.inscription.etudiantEmail  ?? '',
      moisStatuts:   row.moisStatuts
    };
    this.selectedEtudiant.set(etudiant);
    this.selectedMois.set(mois);
    this.formPaiement.reset({
      montant:      mois.montant ?? 5000,
      modePaiement: 'ESPECES',
      reference:    '',
      commentaire:  ''
    });
    this.showPayerModal.set(true);
  }

  closePayer(): void { this.showPayerModal.set(false); }

  submitPaiement(): void {
    if (this.formPaiement.invalid) return;
    this.paying.set(true);
    const mois     = this.selectedMois()!;
    const etudiant = this.selectedEtudiant()!;
    const raw      = this.formPaiement.value;

    const payload: EnregistrerPaiement = {
      etudiantId:   etudiant.etudiantId,
      moisConcerne: mois.moisConcerne,
      montant:      raw.montant!,
      modePaiement: raw.modePaiement!,
      reference:    raw.reference   || undefined,
      commentaire:  raw.commentaire || undefined
    };

    const obs$ = mois.paiementId
      ? this.mensualiteService.payer(mois.paiementId, payload)
      : this.mensualiteService.payerNouvel(payload);

    obs$.subscribe({
      next: () => {
        this.toastService.success(this.lang.t('toast.pay_success'));
        this.paying.set(false);
        this.showPayerModal.set(false);
        this.loadSuivi();
      },
      error: () => { this.toastService.error(this.lang.t('toast.pay_error')); this.paying.set(false); }
    });
  }

  // ── Historique depuis la ligne fusionnée ─────────────────────────────────────
  openHistoriqueFromRow(row: MergedRow): void {
    if (!row.inscription.etudiantId) return;
    const etudiant: MensualiteSuivi = row.suiviRef ?? {
      etudiantId:    row.inscription.etudiantId,
      etudiantNom:   row.inscription.etudiantNom   ?? '',
      etudiantPrenom:row.inscription.etudiantPrenom ?? '',
      etudiantEmail: row.inscription.etudiantEmail  ?? '',
      moisStatuts:   row.moisStatuts
    };
    this.historiqueEtudiant.set(etudiant);
    this.showHistorique.set(true);
    this.loadingHistorique.set(true);
    this.mensualiteService.getHistorique(etudiant.etudiantId).subscribe({
      next: data => { this.historique.set(data); this.loadingHistorique.set(false); },
      error: ()   => this.loadingHistorique.set(false)
    });
  }

  closeHistorique(): void { this.showHistorique.set(false); this.historique.set([]); }

  // ── Helpers affichage ────────────────────────────────────────────────────────
  getMoisStatut(row: MergedRow, moisN: number): MoisStatut | null {
    return row.moisStatuts.find(m => m.mois === moisN) ?? null;
  }

  getDotClass(statut: string): string {
    switch (statut) {
      case 'PAYE':       return 'dot-green';
      case 'EN_ATTENTE': return 'dot-red';
      default:           return 'dot-gray';
    }
  }

  getDotTitle(mois: MoisStatut): string {
    switch (mois.statut) {
      case 'PAYE':       return `Payé — ${mois.datePaiement ? new Date(mois.datePaiement).toLocaleDateString('fr-FR') : ''}`;
      case 'EN_ATTENTE': return 'Non payé — cliquer pour enregistrer';
      default:           return 'Mois à venir';
    }
  }

  getMoisLabel(n: number): string { return this.MOIS_ABREV[n - 1] ?? ''; }

  getStatutClass(s: string | undefined): string {
    const m: Record<string, string> = {
      EN_ATTENTE: 'badge-warning', VALIDEE: 'badge-success',
      REFUSEE: 'badge-danger',     ANNULEE: 'badge-gray'
    };
    return m[s || ''] || 'badge-gray';
  }

  getStatutLabel(s: string | undefined): string {
    const m: Record<string, string> = {
      EN_ATTENTE: this.lang.t('adm.stat.pending'),
      VALIDEE:    this.lang.t('adm.stat.validated'),
      REFUSEE:    this.lang.t('adm.stat.refused'),
      ANNULEE:    this.lang.t('adm.stat.cancelled'),
    };
    return m[s || ''] || (s || '—');
  }

  getInitiales(i: InscriptionActivite): string {
    return ((i.etudiantPrenom?.charAt(0) || '') + (i.etudiantNom?.charAt(0) || '')).toUpperCase();
  }
}
