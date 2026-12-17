import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { NgClass, DatePipe, DecimalPipe } from '@angular/common';
import { Router } from '@angular/router';
import { PaiementService } from '../../core/services/paiement.service';
import { EtudiantService } from '../../core/services/etudiant.service';
import { AuthService } from '../../core/services/auth.service';
import { LanguageService } from '../../core/services/language.service';
import { Paiement, Etudiant } from '../../core/models/models';
import { environment } from '../../../environments/environment';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { IconComponent } from '../../shared/ui/icon/icon.component';

const PRIMARY_RGB: [number, number, number]   = [27, 58, 107];
const SECONDARY_RGB: [number, number, number] = [16, 185, 129];

@Component({
  selector: 'app-etudiant-paiements',
  standalone: true,
  imports: [NgClass, DatePipe, DecimalPipe, IconComponent],
  templateUrl: './paiements.component.html',
  styleUrls: ['./paiements.component.css']
})
export class EtudiantPaiementsComponent implements OnInit {
  private paiementService = inject(PaiementService);
  private etudiantService = inject(EtudiantService);
  private authService     = inject(AuthService);
  private router          = inject(Router);
  lang = inject(LanguageService);

  readonly apiBase = environment.apiBase;

  paiements    = signal<Paiement[]>([]);
  loading      = signal(true);
  etudiant     = signal<Etudiant | null>(null);
  recuAffiche  = signal<Paiement | null>(null);

  totalPaye = computed(() =>
    this.paiements()
      .filter(p => p.statut === 'PAYE')
      .reduce((sum, p) => sum + (p.montant ?? 0), 0)
  );

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    this.paiementService.mesPaiements().subscribe({
      next: data => { this.paiements.set(data); this.loading.set(false); },
      error: ()   => this.loading.set(false)
    });
    const user = this.authService.currentUser();
    if (user?.userId) {
      this.etudiantService.findById(user.userId).subscribe({
        next: e => this.etudiant.set(e),
        error: () => this.etudiantService.findByEmail(user.email).subscribe({
          next: e => this.etudiant.set(e),
          error: () => {}
        })
      });
    }
  }

  payerViaQr(): void {
    // Trouve la mensualité en attente la plus urgente (dateLimite la plus proche)
    const enAttente = this.paiements()
      .filter(p => p.typePaiement === 'MENSUALITE' && p.statut !== 'PAYE' && p.moisConcerne)
      .sort((a, b) => (a.dateLimite ?? '').localeCompare(b.dateLimite ?? ''));

    if (enAttente.length > 0) {
      this.router.navigate(['/espace-etudiant/payer-mensualite'], {
        queryParams: { mois: enAttente[0].moisConcerne }
      });
    } else {
      this.router.navigate(['/espace-etudiant/payer-mensualite']);
    }
  }

  voirRecu(p: Paiement): void  { this.recuAffiche.set(p); }
  fermerRecu(): void            { this.recuAffiche.set(null); }

  getFileUrl(path: string | undefined): string { return this.paiementService.fileUrl(path); }

  getDisplayStatut(p: Paiement): string {
    if (
      p.statut === 'EN_ATTENTE' &&
      p.dateLimite &&
      !p.reference &&
      new Date(p.dateLimite).getTime() < Date.now()
    ) {
      return 'EXPIRE';
    }
    return p.statut ?? 'EN_ATTENTE';
  }

  getStatutClass(p: Paiement): string {
    const map: Record<string, string> = {
      EN_ATTENTE: 'badge-warning',
      PAYE:       'badge-success',
      REFUSE:     'badge-danger',
      EXPIRE:     'badge-gray'
    };
    return map[this.getDisplayStatut(p)] ?? 'badge-gray';
  }

  getStatutLabel(p: Paiement): string {
    return this.lang.t('paiement.statut.' + this.getDisplayStatut(p)) || this.getDisplayStatut(p);
  }

  getTypeLabel(t: string | undefined): string {
    if (!t) return '—';
    return this.lang.t('paiement.type.' + t) || t;
  }

  formatMois(mois?: string): string {
    if (!mois) return '-';
    const m = String(mois).trim();
    // Format YYYY-MM -> nom de mois localise selon la langue active
    const ym = m.match(/^(\d{4})-(\d{2})$/);
    if (ym) {
      const d = new Date(Number(ym[1]), Number(ym[2]) - 1, 1);
      const locale = this.lang.currentLang() === 'en' ? 'en-US' : 'fr-FR';
      return d.toLocaleDateString(locale, { month: 'long', year: 'numeric' });
    }
    return m;
  }

  telechargerRecu(p: Paiement): void {
    if (p.statut !== 'PAYE') return;
    const e   = this.etudiant();
    const doc = new jsPDF();
    const locale = this.lang.currentLang() === 'en' ? 'en-US' : 'fr-FR';

    doc.setFillColor(...PRIMARY_RGB);
    doc.rect(0, 0, 210, 28, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(16);
    doc.text(this.lang.t('paiement.pdf.title'), 14, 17);

    doc.setTextColor(30, 30, 30);
    doc.setFontSize(10);
    doc.text(`${this.lang.t('paiement.pdf.receipt_no')} REF-${p.id}`, 14, 36);
    doc.text(`${this.lang.t('paiement.pdf.issued_on')} ${new Date().toLocaleDateString(locale)}`, 14, 42);

    doc.setFontSize(11);
    doc.text(this.lang.t('paiement.pdf.student'), 14, 53);
    doc.setFontSize(9);
    doc.text(`${e?.prenom ?? ''} ${e?.nom ?? ''}`, 14, 59);
    doc.text(`${this.lang.t('paiement.pdf.matricule')} : ${e?.matricule ?? '—'}`, 14, 64);
    doc.text(`Email : ${e?.email ?? '—'}`, 14, 69);

    autoTable(doc, {
      startY: 78,
      head: [[this.lang.t('paiement.pdf.col_detail'), this.lang.t('paiement.pdf.col_value')]],
      body: [
        [this.lang.t('paiement.pdf.row_type'),     this.getTypeLabel(p.typePaiement)],
        [this.lang.t('paiement.pdf.row_activity'),  p.activiteNom ?? '—'],
        [this.lang.t('paiement.pdf.row_month'),     this.formatMois(p.moisConcerne)],
        [this.lang.t('paiement.pdf.row_amount'),    `${(p.montant ?? 0).toLocaleString(locale)} FCFA`],
        [this.lang.t('paiement.pdf.row_date'),      p.datePaiement ? new Date(p.datePaiement).toLocaleDateString(locale) : '—'],
        [this.lang.t('paiement.pdf.row_ref'),       p.reference ?? '—'],
        [this.lang.t('paiement.pdf.row_mode'),      p.modePaiement ?? 'WAVE'],
        [this.lang.t('paiement.pdf.row_status'),    this.lang.t('paiement.pdf.paid_stamp')],
      ],
      headStyles: { fillColor: PRIMARY_RGB },
      theme: 'grid',
    });

    const finalY = (doc as any).lastAutoTable?.finalY ?? 130;
    doc.setTextColor(...SECONDARY_RGB);
    doc.setFontSize(12);
    doc.text(this.lang.t('paiement.pdf.paid_stamp'), 14, finalY + 14);
    doc.setTextColor(140, 140, 140);
    doc.setFontSize(8);
    doc.text(this.lang.t('paiement.pdf.footer'), 14, finalY + 24);
    doc.text(`${this.lang.t('paiement.pdf.generated_on')} ${new Date().toLocaleString(locale)}`, 14, finalY + 29);

    doc.save(`recu-paiement-${p.id}.pdf`);
  }
}
