import { Component, inject, signal, OnInit, computed } from '@angular/core';
import { NgFor, NgIf, NgClass, DatePipe } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { ReservationService } from '../../core/services/reservation.service';
import { ToastService } from '../../core/services/toast.service';
import { Reservation } from '../../core/models/models';
import { parseReservationNotes, buildReservationNotes, splitDateHeure, NotesReservation } from '../../core/utils/reservation-notes';
import { LanguageService } from '../../core/services/language.service';
import { IconComponent } from '../../shared/ui/icon/icon.component';

type Tri = 'date' | 'statut' | 'organisation';

@Component({
  selector: 'app-reservations',
  standalone: true,
  imports: [NgFor, NgIf, NgClass, DatePipe, FormsModule, ReactiveFormsModule, IconComponent],
  templateUrl: './reservations.component.html',
  styleUrls: ['./reservations.component.css']
})
export class ReservationsComponent implements OnInit {
  private service = inject(ReservationService);
  lang = inject(LanguageService);
  private toastService = inject(ToastService);
  private fb = inject(FormBuilder);

  reservations = signal<Reservation[]>([]);
  loading = signal(true);
  submitting = signal(false);
  activeTab = signal<string>('TOUTES');
  searchTerm = signal('');

  // Formulaire ajout/modification
  showModal = signal(false);
  isEditing = signal(false);
  editId = signal<number | null>(null);

  // Détail (lecture seule)
  detailReservation = signal<Reservation | null>(null);

  // Suppression (confirmation stylée, pas de confirm() natif)
  deleteTarget = signal<Reservation | null>(null);
  deleting = signal(false);

  // Tri
  sortBy = signal<Tri>('date');
  sortDir = signal<'asc' | 'desc'>('desc');

  // Pagination
  page = signal(1);
  pageSize = 10;

  get tabs() {
    return [
      { key: 'EN_ATTENTE', label: this.lang.t('adm.res.tab_pending') },
      { key: 'VALIDEE',    label: this.lang.t('adm.res.tab_validated') },
      { key: 'REFUSEE',    label: this.lang.t('adm.res.tab_refused') },
      { key: 'ANNULEE',    label: this.lang.t('adm.res.tab_cancelled') },
      { key: 'TOUTES',     label: this.lang.t('adm.res.tab_all') }
    ];
  }

  typesEspace = [
    { value: 'La Salle', labelKey: 'reserv.space.salle' },
    { value: 'Le Terrain Complexe', labelKey: 'reserv.space.terrain' }
  ];

  getSpaceLabel(typeEspace?: string): string {
    if (!typeEspace) return '—';
    const found = this.typesEspace.find(t => t.value === typeEspace);
    return found ? this.lang.t(found.labelKey) : typeEspace;
  }

  typesEvenement = [
    'Tournoi sportif',
    'Compétition inter-clubs',
    'Entraînement collectif',
    'Événement associatif',
    'Journée sportive',
    'Cérémonie / Remise de prix',
    'Autre'
  ];

  form = this.fb.group({
    organisation: ['', Validators.required],
    responsable: ['', Validators.required],
    contactResponsable: [''],
    email: ['', Validators.email],
    typeEvenement: ['', Validators.required],
    typeEspace: ['', Validators.required],
    dateDebutDate: ['', Validators.required],
    dateDebutHeure: ['', Validators.required],
    dateFinDate: ['', Validators.required],
    dateFinHeure: ['', Validators.required],
    notes: ['']
  });

  // ── Filtre statut + recherche ──
  filteredBase = computed(() => {
    const tab = this.activeTab();
    let list = tab === 'TOUTES' ? this.reservations() : this.reservations().filter(r => r.statut === tab);

    const q = this.searchTerm().trim().toLowerCase();
    if (q) {
      list = list.filter(r => {
        const notes = this.notesDe(r);
        return (r.organisation || '').toLowerCase().includes(q) ||
          notes.responsable.toLowerCase().includes(q) ||
          notes.typeEvenement.toLowerCase().includes(q) ||
          notes.contact.toLowerCase().includes(q);
      });
    }
    return list;
  });

  // ── Tri ──
  filtered = computed(() => {
    const list = [...this.filteredBase()];
    const by = this.sortBy();
    const dir = this.sortDir() === 'asc' ? 1 : -1;

    list.sort((a, b) => {
      if (by === 'date') {
        return ((new Date(a.dateDebut || 0).getTime()) - (new Date(b.dateDebut || 0).getTime())) * dir;
      }
      if (by === 'statut') {
        return (a.statut || '').localeCompare(b.statut || '') * dir;
      }
      return (a.organisation || '').localeCompare(b.organisation || '') * dir;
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
    return this.reservations().filter(r => r.statut === statut).length;
  }

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    this.service.findAll().subscribe({
      next: data => { this.reservations.set(data); this.loading.set(false); },
      error: () => this.loading.set(false)
    });
  }

  // ── Recherche / filtre / tri : réinitialiser la pagination ──

  setSearch(v: string): void { this.searchTerm.set(v); this.page.set(1); }
  setTab(key: string): void { this.activeTab.set(key); this.page.set(1); }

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

  // ── Ajout / Modification ──

  openAdd(): void {
    this.isEditing.set(false);
    this.editId.set(null);
    this.form.reset();
    this.showModal.set(true);
  }

  openEdit(r: Reservation): void {
    this.isEditing.set(true);
    this.editId.set(r.id!);
    const notes = this.notesDe(r);
    const [dateDebutDate, dateDebutHeure] = splitDateHeure(r.dateDebut);
    const [dateFinDate, dateFinHeure] = splitDateHeure(r.dateFin);
    this.form.reset({
      organisation: r.organisation || '',
      typeEspace: r.typeEspace || '',
      dateDebutDate, dateDebutHeure,
      dateFinDate, dateFinHeure,
      responsable: notes.responsable,
      contactResponsable: notes.contact,
      email: notes.email,
      typeEvenement: notes.typeEvenement,
      notes: notes.description
    });
    this.showModal.set(true);
  }

  closeModal(): void { this.showModal.set(false); }

  submit(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.submitting.set(true);
    const raw = this.form.value as any;
    const data: Reservation = {
      organisation: raw.organisation,
      notes: buildReservationNotes({
        responsable: raw.responsable,
        contact: raw.contactResponsable,
        email: raw.email,
        typeEvenement: raw.typeEvenement,
        description: raw.notes
      }),
      typeEspace: raw.typeEspace,
      dateDebut: raw.dateDebutDate && raw.dateDebutHeure ? `${raw.dateDebutDate}T${raw.dateDebutHeure}:00` : undefined,
      dateFin: raw.dateFinDate && raw.dateFinHeure ? `${raw.dateFinDate}T${raw.dateFinHeure}:00` : undefined
    };

    const obs = this.isEditing()
      ? this.service.update(this.editId()!, data)
      : this.service.create(data);

    obs.subscribe({
      next: (saved) => {
        this.toastService.success(this.isEditing() ? this.lang.t('adm.res.toast_edited') : this.lang.t('adm.res.toast_added'));
        this.closeModal();
        this.submitting.set(false);
        if (this.isEditing()) {
          this.reservations.update(list => list.map(r => r.id === saved.id ? saved : r));
        } else {
          this.load();
        }
      },
      error: () => { this.toastService.error(this.lang.t('adm.res.toast_err')); this.submitting.set(false); }
    });
  }

  // ── Détail (lecture seule) ──

  openDetail(r: Reservation): void { this.detailReservation.set(r); }
  closeDetail(): void { this.detailReservation.set(null); }

  // ── Validation / refus (réservé à l'administration, notifie l'étudiant) ──

  valider(id: number): void {
    this.service.valider(id).subscribe({
      next: () => {
        this.toastService.success(this.lang.t('adm.res.toast_validated'));
        this.reservations.update(list => list.map(r => r.id === id ? { ...r, statut: 'VALIDEE' } : r));
      },
      error: () => this.toastService.error(this.lang.t('adm.res.toast_err'))
    });
  }

  refuser(id: number): void {
    this.service.refuser(id).subscribe({
      next: () => {
        this.toastService.success(this.lang.t('adm.res.toast_refused'));
        this.reservations.update(list => list.map(r => r.id === id ? { ...r, statut: 'REFUSEE' } : r));
      },
      error: () => this.toastService.error(this.lang.t('adm.res.toast_err'))
    });
  }

  // ── Suppression (avec boîte de confirmation dédiée) ──

  requestDelete(r: Reservation): void { this.deleteTarget.set(r); }
  cancelDelete(): void { this.deleteTarget.set(null); }

  confirmDelete(): void {
    const target = this.deleteTarget();
    if (!target?.id) return;
    this.deleting.set(true);
    this.service.delete(target.id).subscribe({
      next: () => {
        this.toastService.success(this.lang.t('adm.res.toast_deleted'));
        this.reservations.update(list => list.filter(r => r.id !== target.id));
        this.deleting.set(false);
        this.deleteTarget.set(null);
      },
      error: () => { this.toastService.error(this.lang.t('adm.res.toast_err_del')); this.deleting.set(false); }
    });
  }

  // ── Statut ──

  getStatutClass(s: string): string {
    const m: Record<string, string> = { EN_ATTENTE: 'badge-warning', VALIDEE: 'badge-success', REFUSEE: 'badge-danger', ANNULEE: 'badge-gray' };
    return m[s] || 'badge-gray';
  }

  getStatutLabel(s: string): string {
    const m: Record<string, string> = {
      EN_ATTENTE: '🟡 ' + this.lang.t('adm.stat.pending'),
      VALIDEE:    '🟢 ' + this.lang.t('adm.stat.validated'),
      REFUSEE:    '🔴 ' + this.lang.t('adm.stat.refused'),
      ANNULEE:    '⚪ ' + this.lang.t('adm.stat.cancelled'),
    };
    return m[s] || s;
  }

  // ── Notes structurées ──

  notesDe(r: Reservation): NotesReservation { return parseReservationNotes(r.notes); }

  f(n: string) { return this.form.get(n)!; }
}
