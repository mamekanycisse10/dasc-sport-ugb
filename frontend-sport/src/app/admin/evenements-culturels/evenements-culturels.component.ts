import { Component, inject, signal, OnInit, computed } from '@angular/core';
import { NgIf, NgClass, DatePipe, DecimalPipe } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { EvenementCulturelService } from '../../core/services/evenement-culturel.service';
import { InscriptionCulturelleService } from '../../core/services/inscription-culturelle.service';
import { ToastService } from '../../core/services/toast.service';
import { EvenementCulturel, InscriptionCulturelle } from '../../core/models/models';
import { LanguageService } from '../../core/services/language.service';
import { IconComponent } from '../../shared/ui/icon/icon.component';

@Component({
  selector: 'app-evenements-culturels-admin',
  standalone: true,
  imports: [NgIf, NgClass, DatePipe, DecimalPipe, FormsModule, ReactiveFormsModule, IconComponent],
  templateUrl: './evenements-culturels.component.html',
  styleUrls: ['./evenements-culturels.component.css']
})
export class EvenementsCulturelsAdminComponent implements OnInit {
  private service = inject(EvenementCulturelService);
  private inscriptionService = inject(InscriptionCulturelleService);
  private toastService = inject(ToastService);
  lang = inject(LanguageService);
  private fb = inject(FormBuilder);

  evenements = signal<EvenementCulturel[]>([]);
  loading = signal(true);
  searchTerm = signal('');
  filterCategorie = signal('');
  showModal = signal(false);
  isEditing = signal(false);
  editId = signal<number | null>(null);
  submitting = signal(false);
  publishingId = signal<number | null>(null);
  showDeleteConfirm = signal(false);
  deleteTarget = signal<EvenementCulturel | null>(null);
  deleting = signal(false);

  showInscriptions = signal(false);
  inscriptions = signal<InscriptionCulturelle[]>([]);
  loadingInscriptions = signal(false);
  inscriptionEvenement = signal<EvenementCulturel | null>(null);

  form = this.fb.group({
    titre: ['', Validators.required],
    description: [''],
    categorie: [''],
    imageUrl: [''],
    date: [''],
    heureDebut: [''],
    heureFin: [''],
    lieu: [''],
    organisateur: [''],
    prix: [null as number | null],
    maxPlaces: [null as number | null],
    inscriptionRequise: [false],
    publie: [true]
  });

  categories = computed(() => {
    const cats = new Set(this.evenements().map(e => e.categorie).filter(Boolean));
    return Array.from(cats) as string[];
  });

  filtered = computed(() => {
    const q = this.searchTerm().toLowerCase();
    const cat = this.filterCategorie();
    return this.evenements().filter(e => {
      const matchQ = !q || e.titre.toLowerCase().includes(q) || (e.lieu || '').toLowerCase().includes(q);
      const matchCat = !cat || e.categorie === cat;
      return matchQ && matchCat;
    });
  });

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    this.service.findAll().subscribe({
      next: data => { this.evenements.set(data); this.loading.set(false); },
      error: () => this.loading.set(false)
    });
  }

  openAdd(): void {
    this.isEditing.set(false);
    this.editId.set(null);
    this.form.reset({ inscriptionRequise: false, publie: true, prix: null, maxPlaces: null });
    this.showModal.set(true);
  }

  openEdit(e: EvenementCulturel): void {
    this.isEditing.set(true);
    this.editId.set(e.id!);
    this.form.patchValue({
      titre: e.titre,
      description: e.description || '',
      categorie: e.categorie || '',
      imageUrl: e.imageUrl || '',
      date: e.date || '',
      heureDebut: e.heureDebut || '',
      heureFin: e.heureFin || '',
      lieu: e.lieu || '',
      organisateur: e.organisateur || '',
      prix: e.prix ?? null,
      maxPlaces: e.maxPlaces ?? null,
      inscriptionRequise: e.inscriptionRequise ?? false,
      publie: e.publie ?? true
    });
    this.showModal.set(true);
  }

  closeModal(): void { this.showModal.set(false); }

  submit(): void {
    if (this.form.invalid) return;
    this.submitting.set(true);
    const raw = this.form.value;
    const payload: EvenementCulturel = {
      titre:           raw.titre!,
      description:     raw.description     || undefined,
      categorie:       raw.categorie       || undefined,
      imageUrl:        raw.imageUrl        || undefined,
      date:            raw.date            || undefined,
      heureDebut:      raw.heureDebut      || undefined,
      heureFin:        raw.heureFin        || undefined,
      lieu:            raw.lieu            || undefined,
      organisateur:    raw.organisateur    || undefined,
      prix:            raw.prix   != null  ? raw.prix      : undefined,
      maxPlaces:       raw.maxPlaces != null ? raw.maxPlaces : undefined,
      inscriptionRequise: raw.inscriptionRequise ?? false,
      publie:          raw.publie          ?? true,
    };
    const obs = this.isEditing()
      ? this.service.update(this.editId()!, payload)
      : this.service.create(payload);
    obs.subscribe({
      next: () => {
        this.toastService.success(this.isEditing() ? this.lang.t('culture.adm.toast_updated') : this.lang.t('culture.adm.toast_created'));
        this.submitting.set(false);
        this.showModal.set(false);
        this.load();
      },
      error: () => {
        this.toastService.error(this.lang.t('culture.adm.toast_err_save'));
        this.submitting.set(false);
      }
    });
  }

  togglePublication(e: EvenementCulturel): void {
    this.publishingId.set(e.id!);
    this.service.togglePublication(e.id!).subscribe({
      next: updated => {
        this.evenements.update(list => list.map(ev => ev.id === updated.id ? updated : ev));
        this.publishingId.set(null);
      },
      error: () => {
        this.toastService.error(this.lang.t('culture.adm.toast_err_pub'));
        this.publishingId.set(null);
      }
    });
  }

  askDelete(e: EvenementCulturel): void {
    this.deleteTarget.set(e);
    this.showDeleteConfirm.set(true);
  }

  cancelDelete(): void {
    this.deleteTarget.set(null);
    this.showDeleteConfirm.set(false);
  }

  confirmDelete(): void {
    const target = this.deleteTarget();
    if (!target) return;
    this.deleting.set(true);
    this.service.delete(target.id!).subscribe({
      next: () => {
        this.toastService.success(this.lang.t('culture.adm.toast_deleted'));
        this.deleting.set(false);
        this.showDeleteConfirm.set(false);
        this.deleteTarget.set(null);
        this.evenements.update(list => list.filter(e => e.id !== target.id));
      },
      error: () => {
        this.toastService.error(this.lang.t('culture.adm.toast_err_delete'));
        this.deleting.set(false);
      }
    });
  }

  openInscriptions(e: EvenementCulturel): void {
    this.inscriptionEvenement.set(e);
    this.showInscriptions.set(true);
    this.loadingInscriptions.set(true);
    this.inscriptionService.findByEvenement(e.id!).subscribe({
      next: data => { this.inscriptions.set(data); this.loadingInscriptions.set(false); },
      error: () => this.loadingInscriptions.set(false)
    });
  }

  closeInscriptions(): void {
    this.showInscriptions.set(false);
    this.inscriptions.set([]);
    this.inscriptionEvenement.set(null);
  }

  updateStatut(insc: InscriptionCulturelle, statut: string): void {
    this.inscriptionService.updateStatut(insc.id!, statut).subscribe({
      next: updated => {
        this.inscriptions.update(list => list.map(i => i.id === updated.id ? updated : i));
        this.toastService.success(this.lang.t('culture.adm.toast_statut_updated'));
      },
      error: () => this.toastService.error(this.lang.t('culture.adm.toast_err_statut'))
    });
  }

  getStatutClass(statut: string | undefined): string {
    switch (statut) {
      case 'VALIDEE': return 'badge-success';
      case 'REFUSEE': return 'badge-danger';
      case 'ANNULEE': return 'badge-secondary';
      default: return 'badge-warning';
    }
  }
}
