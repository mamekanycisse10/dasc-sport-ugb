import { Component, inject, signal, OnInit, computed } from '@angular/core';
import { NgFor, NgIf, NgClass } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { CoachService } from '../../core/services/coach.service';
import { ToastService } from '../../core/services/toast.service';
import { Coach } from '../../core/models/models';
import { LanguageService } from '../../core/services/language.service';
import { environment } from '../../../environments/environment';
import { IconComponent } from '../../shared/ui/icon/icon.component';

@Component({
  selector: 'app-coachs',
  standalone: true,
  imports: [NgFor, NgIf, NgClass, FormsModule, ReactiveFormsModule, IconComponent],
  templateUrl: './coachs.component.html',
  styleUrls: ['./coachs.component.css']
})
export class CoachsComponent implements OnInit {
  private service = inject(CoachService);
  lang = inject(LanguageService);
  private toastService = inject(ToastService);
  private fb = inject(FormBuilder);

  coachs = signal<Coach[]>([]);
  loading = signal(true);
  showModal = signal(false);
  isEditing = signal(false);
  editId = signal<number | null>(null);
  submitting = signal(false);
  searchTerm = signal('');
  uploadingPhotoId = signal<number | null>(null);
  deletingPhotoId = signal<number | null>(null);
  zoomedPhoto = signal<string | null>(null);

  /** ID du coach dont la publication est en cours de modification */
  publishingId = signal<number | null>(null);

  form = this.fb.group({
    nom: ['', Validators.required],
    prenom: ['', Validators.required],
    specialite: ['', Validators.required],
    experience: [''],
    email: ['', [Validators.required, Validators.email]],
    telephone: [''],
    statut: ['ACTIF']
  });

  filtered = computed(() => {
    const q = this.searchTerm().toLowerCase();
    return q
      ? this.coachs().filter(c =>
          (c.nom + ' ' + c.prenom + ' ' + c.specialite).toLowerCase().includes(q)
        )
      : this.coachs();
  });

  totalActifs = computed(() => this.coachs().filter(c => c.statut === 'ACTIF').length);
  totalPublies = computed(() => this.coachs().filter(c => c.publie !== false).length);

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    this.service.findAll().subscribe({
      next: data => { this.coachs.set(data); this.loading.set(false); },
      error: () => this.loading.set(false)
    });
  }

  openAdd(): void {
    this.isEditing.set(false);
    this.editId.set(null);
    this.form.reset({ statut: 'ACTIF' });
    this.showModal.set(true);
  }

  openEdit(c: Coach): void {
    this.isEditing.set(true);
    this.editId.set(c.id!);
    this.form.patchValue(c);
    this.showModal.set(true);
  }

  closeModal(): void { this.showModal.set(false); }

  submit(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.submitting.set(true);
    const data = this.form.value as Coach;
    const obs = this.isEditing()
      ? this.service.update(this.editId()!, data)
      : this.service.create(data);
    obs.subscribe({
      next: () => {
        this.toastService.success(this.isEditing() ? this.lang.t('adm.coach.toast_edited') : this.lang.t('adm.coach.toast_added'));
        this.closeModal();
        this.submitting.set(false);
        this.load();
      },
      error: () => { this.toastService.error(this.lang.t('adm.coach.toast_err')); this.submitting.set(false); }
    });
  }

  showDeleteConfirm = signal(false);
  deleteTarget = signal<Coach | null>(null);

  openDeleteConfirm(c: Coach): void {
    this.deleteTarget.set(c);
    this.showDeleteConfirm.set(true);
  }

  confirmDelete(): void {
    const c = this.deleteTarget();
    if (!c) return;
    this.showDeleteConfirm.set(false);
    this.service.delete(c.id!).subscribe({
      next: () => { this.toastService.success(this.lang.t('adm.coach.toast_deleted')); this.deleteTarget.set(null); this.load(); },
      error: () => { this.toastService.error(this.lang.t('adm.coach.toast_err')); this.deleteTarget.set(null); }
    });
  }

  cancelDelete(): void {
    this.showDeleteConfirm.set(false);
    this.deleteTarget.set(null);
  }

  /**
   * Toggle le statut de publication d'un coach.
   * - Met à jour la liste localement sans rechargement.
   * - Désactive le bouton pendant la requête.
   * - Affiche un toast succès/erreur.
   */
  togglePublication(c: Coach): void {
    if (this.publishingId() === c.id) return;   // requête déjà en cours

    this.publishingId.set(c.id!);

    this.service.togglePublication(c.id!).subscribe({
      next: updated => {
        this.coachs.update(list =>
          list.map(x => x.id === updated.id ? { ...x, publie: updated.publie } : x)
        );
        const msg = updated.publie
          ? `✅ ${updated.prenom} ${updated.nom} — ${this.lang.t('adm.coach.published')}.`
          : `🙈 ${updated.prenom} ${updated.nom} — ${this.lang.t('adm.coach.hidden')}.`;
        this.toastService.success(msg);
        this.publishingId.set(null);
      },
      error: err => {
        const detail = err?.error?.message || this.lang.t('adm.coach.toast_err');
        this.toastService.error(detail);
        this.publishingId.set(null);
      }
    });
  }

  isPublishing(id: number): boolean {
    return this.publishingId() === id;
  }

  isPublie(c: Coach): boolean {
    return c.publie !== false;
  }

  getInitials(c: Coach): string {
    return `${c.prenom?.charAt(0) || ''}${c.nom?.charAt(0) || ''}`.toUpperCase();
  }

  onPhotoSelected(coachId: number, event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files?.length) return;
    const file = input.files[0];
    this.uploadingPhotoId.set(coachId);
    this.service.uploadPhoto(coachId, file).subscribe({
      next: updated => {
        this.coachs.update(list =>
          list.map(c => c.id === coachId ? { ...c, photo: updated.photo } : c)
        );
        this.uploadingPhotoId.set(null);
        this.toastService.success(this.lang.t('adm.coach.toast_photo_ok'));
      },
      error: () => {
        this.toastService.error(this.lang.t('adm.coach.toast_err'));
        this.uploadingPhotoId.set(null);
      }
    });
    input.value = '';
  }

  getPhotoUrl(photo: string | undefined): string {
    if (!photo) return '';
    return photo.startsWith('http') ? photo : `${environment.apiBase}${photo}`;
  }

  openZoom(photo: string | undefined): void {
    if (photo) this.zoomedPhoto.set(this.getPhotoUrl(photo));
  }

  removePhoto(coachId: number): void {
    this.deletingPhotoId.set(coachId);
    this.service.deletePhoto(coachId).subscribe({
      next: updated => {
        this.coachs.update(list =>
          list.map(c => c.id === coachId ? { ...c, photo: updated.photo } : c)
        );
        this.deletingPhotoId.set(null);
        this.toastService.success(this.lang.t('adm.coach.toast_photo_del'));
      },
      error: () => {
        this.toastService.error(this.lang.t('adm.coach.toast_err'));
        this.deletingPhotoId.set(null);
      }
    });
  }

  f(n: string) { return this.form.get(n)!; }
}
