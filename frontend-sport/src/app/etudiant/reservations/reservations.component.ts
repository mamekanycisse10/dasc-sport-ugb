import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { NgFor, NgIf, NgClass, DatePipe } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { ReservationService } from '../../core/services/reservation.service';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { Reservation } from '../../core/models/models';
import { parseReservationNotes, buildReservationNotes, splitDateHeure } from '../../core/utils/reservation-notes';
import { LanguageService } from '../../core/services/language.service';
import { IconComponent } from '../../shared/ui/icon/icon.component';

@Component({
  selector: 'app-etudiant-reservations',
  standalone: true,
  imports: [NgFor, NgIf, NgClass, DatePipe, FormsModule, ReactiveFormsModule, IconComponent],
  templateUrl: './reservations.component.html',
  styleUrls: ['./reservations.component.css']
})
export class EtudiantReservationsComponent implements OnInit {
  private reservationService = inject(ReservationService);
  lang = inject(LanguageService);
  private authService = inject(AuthService);
  private toastService = inject(ToastService);
  private fb = inject(FormBuilder);

  reservations = signal<Reservation[]>([]);
  loading = signal(true);
  showModal = signal(false);
  submitting = signal(false);
  activeTab = signal<string>('TOUTES');

  isEditing = signal(false);
  editId = signal<number | null>(null);

  detailReservation = signal<Reservation | null>(null);

  tabs = [
    { key: 'EN_ATTENTE' },
    { key: 'VALIDEE' },
    { key: 'REFUSEE' },
    { key: 'ANNULEE' },
    { key: 'TOUTES' }
  ];

  typesEspace = [
    { value: 'La Salle', labelKey: 'reserv.space.salle' },
    { value: 'Le Terrain Complexe', labelKey: 'reserv.space.terrain' }
  ];

  getSpaceLabel(typeEspace?: string): string {
    if (!typeEspace) return '—';
    const found = this.typesEspace.find(t => t.value === typeEspace);
    return found ? this.lang.t(found.labelKey) : typeEspace;
  }

  form = this.fb.group({
    organisation:       ['', Validators.required],
    responsable:        ['', Validators.required],
    contactResponsable: [''],
    typeEvenement:      ['', Validators.required],
    typeEspace:         ['', Validators.required],
    dateDebutDate:      ['', Validators.required],
    dateDebutHeure:     ['', Validators.required],
    dateFinDate:        ['', Validators.required],
    dateFinHeure:       ['', Validators.required],
    notes:              ['']
  });

  filtered = computed(() => {
    const tab = this.activeTab();
    return tab === 'TOUTES'
      ? this.reservations()
      : this.reservations().filter(r => r.statut === tab);
  });

  countByStatut(statut: string): number {
    return this.reservations().filter(r => r.statut === statut).length;
  }

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    const userId = this.authService.currentUser()?.userId;
    if (userId) {
      this.reservationService.findByEtudiant(userId).subscribe({
        next: data => { this.reservations.set(data); this.loading.set(false); },
        error: () => this.loading.set(false)
      });
    } else {
      this.loading.set(false);
    }
  }

  // ── Statut dérivé : une réservation validée dont la date de début est passée est "Terminée" ──

  estAVenir(r: Reservation): boolean {
    return !!r.dateDebut && new Date(r.dateDebut).getTime() > Date.now();
  }

  getDisplayStatut(r: Reservation): string {
    if (r.statut === 'VALIDEE' && !this.estAVenir(r)) return 'TERMINEE';
    return r.statut || 'EN_ATTENTE';
  }

  getStatutClass(s: string): string {
    const m: Record<string, string> = {
      EN_ATTENTE: 'badge-warning',
      VALIDEE:    'badge-success',
      REFUSEE:    'badge-danger',
      ANNULEE:    'badge-gray',
      TERMINEE:   'badge-gray'
    };
    return m[s] || 'badge-gray';
  }

  getStatutLabel(s: string): string {
    return this.lang.t('statut.' + s) || s;
  }

  // ── Ajout / Modification (formulaire) ──

  openAdd(): void {
    this.isEditing.set(false);
    this.editId.set(null);
    this.form.reset();
    this.showModal.set(true);
  }

  openEdit(r: Reservation): void {
    this.isEditing.set(true);
    this.editId.set(r.id!);
    const notes = parseReservationNotes(r.notes);
    const [dateDebutDate, dateDebutHeure] = splitDateHeure(r.dateDebut);
    const [dateFinDate, dateFinHeure] = splitDateHeure(r.dateFin);
    this.form.reset({
      organisation: r.organisation || '',
      typeEspace: r.typeEspace || '',
      dateDebutDate, dateDebutHeure,
      dateFinDate, dateFinHeure,
      responsable: notes.responsable,
      contactResponsable: notes.contact,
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
      organisation:       raw.organisation,
      notes:              buildReservationNotes({
        responsable: raw.responsable,
        contact: raw.contactResponsable,
        typeEvenement: raw.typeEvenement,
        description: raw.notes
      }),
      typeEspace:         raw.typeEspace,
      dateDebut:          `${raw.dateDebutDate}T${raw.dateDebutHeure}:00`,
      dateFin:            `${raw.dateFinDate}T${raw.dateFinHeure}:00`,
      etudiantId:         this.authService.currentUser()?.userId
    };

    const obs = this.isEditing()
      ? this.reservationService.update(this.editId()!, data)
      : this.reservationService.create(data);

    obs.subscribe({
      next: () => {
        this.toastService.success(this.isEditing() ? this.lang.t('reserv.toast_modified') : this.lang.t('reserv.toast_sent'));
        this.closeModal();
        this.submitting.set(false);
        this.load();
      },
      error: () => { this.toastService.error(this.lang.t('reserv.toast_err_submit')); this.submitting.set(false); }
    });
  }

  // ── Détail (lecture seule) ──

  openDetail(r: Reservation): void { this.detailReservation.set(r); }
  closeDetail(): void { this.detailReservation.set(null); }

  // ── Annulation (ne supprime jamais l'enregistrement) ──

  annuler(id: number): void {
    if (!confirm(this.lang.t('reserv.confirm_cancel'))) return;
    this.reservationService.annuler(id).subscribe({
      next: () => {
        this.toastService.success(this.lang.t('reserv.toast_cancelled'));
        this.reservations.update(l => l.map(r => r.id === id ? { ...r, statut: 'ANNULEE' } : r));
      },
      error: () => this.toastService.error(this.lang.t('reserv.toast_err_cancel'))
    });
  }

  f(n: string) { return this.form.get(n)!; }
}
