import { Component, inject, signal, OnInit, computed } from '@angular/core';
import { NgFor, NgIf, DecimalPipe } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { ActiviteService } from '../../core/services/activite.service';
import { CoachService } from '../../core/services/coach.service';
import { ToastService } from '../../core/services/toast.service';
import { Activite, Coach } from '../../core/models/models';
import { LanguageService } from '../../core/services/language.service';
import { IconComponent } from '../../shared/ui/icon/icon.component';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-activites-admin',
  standalone: true,
  imports: [NgFor, NgIf, DecimalPipe, FormsModule, ReactiveFormsModule, IconComponent],
  templateUrl: './activites.component.html',
  styleUrls: ['./activites.component.css']
})
export class ActivitesAdminComponent implements OnInit {
  private service = inject(ActiviteService);
  lang = inject(LanguageService);
  private coachService = inject(CoachService);
  private toastService = inject(ToastService);
  private fb = inject(FormBuilder);

  activites = signal<Activite[]>([]);
  coachs = signal<Coach[]>([]);
  loading = signal(true);
  showModal = signal(false);
  isEditing = signal(false);
  editId = signal<number | null>(null);
  submitting = signal(false);
  searchTerm = signal('');
  publishingId = signal<number | null>(null);
  showDeleteConfirm = signal(false);
  deleteTarget = signal<Activite | null>(null);

  selectedImageFile = signal<File | null>(null);
  imagePreviewUrl = signal<string | null>(null);
  uploadingImage = signal(false);
  imageError = signal('');
  imageSuccess = signal('');

  get jours() {
    return [
      { key: 'lundi',    label: this.lang.t('day.monday') },
      { key: 'mardi',    label: this.lang.t('day.tuesday') },
      { key: 'mercredi', label: this.lang.t('day.wednesday') },
      { key: 'jeudi',    label: this.lang.t('day.thursday') },
      { key: 'vendredi', label: this.lang.t('day.friday') },
      { key: 'samedi',   label: this.lang.t('day.saturday') }
    ];
  }

  get niveaux() {
    return [
      { value: 'DEBUTANT',      label: this.lang.t('niveau.DEBUTANT') },
      { value: 'INTERMEDIAIRE', label: this.lang.t('niveau.INTERMEDIAIRE') },
      { value: 'AVANCE',        label: this.lang.t('niveau.AVANCE') },
      { value: 'TOUS_NIVEAUX',  label: this.lang.t('niveau.TOUS_NIVEAUX') }
    ];
  }

  form = this.fb.group({
    nom: ['', Validators.required],
    niveau: ['TOUS_NIVEAUX'],
    description: [''],
    coachId: [null as number | null],
    salle: [''],
    duree: [null as number | null],
    prix: [null as number | null]
  });

  horaireForm = this.fb.group({
    lundi: [''], mardi: [''], mercredi: [''], jeudi: [''], vendredi: [''], samedi: ['']
  });

  filtered = computed(() => {
    const q = this.searchTerm().toLowerCase();
    return q ? this.activites().filter(a => a.nom.toLowerCase().includes(q)) : this.activites();
  });

  filteredForDisplay = computed(() =>
    this.filtered().map(a => ({ ...a, _horaire: this.lang.translateHoraire(a.horaire) }))
  );

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    this.service.findAll().subscribe({
      next: data => { this.activites.set(data); this.loading.set(false); },
      error: () => this.loading.set(false)
    });
    this.coachService.findAll().subscribe({ next: data => this.coachs.set(data), error: () => {} });
  }

  getImageUrl(photo: string | null | undefined): string | null {
    if (!photo) return null;
    if (photo.startsWith('http://') || photo.startsWith('https://')) return photo;
    const base = environment.apiBase.replace(/\/$/, '');
    const path = photo.startsWith('/') ? photo : `/${photo}`;
    return `${base}${path}`;
  }

  onImageFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    this.imageError.set('');
    this.imageSuccess.set('');
    if (!file) {
      this.selectedImageFile.set(null);
      this.imagePreviewUrl.set(null);
      return;
    }
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type)) {
      this.selectedImageFile.set(null);
      this.imagePreviewUrl.set(null);
      this.imageError.set(this.lang.t('adm.act.image_error_type'));
      input.value = '';
      return;
    }
    this.selectedImageFile.set(file);
    const reader = new FileReader();
    reader.onload = () => this.imagePreviewUrl.set(reader.result as string);
    reader.readAsDataURL(file);
  }

  clearSelectedImage(fileInput?: HTMLInputElement): void {
    this.selectedImageFile.set(null);
    this.imagePreviewUrl.set(null);
    this.imageError.set('');
    this.imageSuccess.set('');
    if (fileInput) fileInput.value = '';
  }

  uploadImageForActivite(fileInput?: HTMLInputElement): void {
    const id = this.editId();
    const file = this.selectedImageFile();
    if (!id || !file) return;
    this.uploadingImage.set(true);
    this.imageError.set('');
    this.imageSuccess.set('');
    this.service.uploadImage(id, file).subscribe({
      next: (updated) => {
        this.uploadingImage.set(false);
        this.imageSuccess.set(this.lang.t('adm.act.image_success'));
        this.selectedImageFile.set(null);
        this.imagePreviewUrl.set(null);
        if (fileInput) fileInput.value = '';
        this.activites.update(list => list.map(a => a.id === updated.id ? { ...a, photo: updated.photo } : a));
      },
      error: (err) => {
        this.uploadingImage.set(false);
        this.imageError.set(err?.error?.message || this.lang.t('adm.act.image_error'));
      }
    });
  }

  openAdd(): void {
    this.isEditing.set(false);
    this.editId.set(null);
    this.form.reset({ niveau: 'TOUS_NIVEAUX', coachId: null, duree: null, prix: null });
    this.horaireForm.reset({ lundi: '', mardi: '', mercredi: '', jeudi: '', vendredi: '', samedi: '' });
    this.selectedImageFile.set(null);
    this.imagePreviewUrl.set(null);
    this.imageError.set('');
    this.imageSuccess.set('');
    this.showModal.set(true);
  }

  openEdit(a: Activite): void {
    this.isEditing.set(true);
    this.editId.set(a.id!);
    this.selectedImageFile.set(null);
    this.imagePreviewUrl.set(this.getImageUrl(a.photo));
    this.imageError.set('');
    this.imageSuccess.set('');
    this.form.patchValue({
      nom: a.nom,
      niveau: a.niveau || 'TOUS_NIVEAUX',
      description: a.description || '',
      coachId: a.coach?.id || null,
      salle: a.salle || '',
      duree: a.duree ?? null,
      prix: a.prix ?? null
    });
    this.horaireForm.patchValue(this.parseHoraire(a.horaire));
    this.showModal.set(true);
  }

  closeModal(): void {
    this.showModal.set(false);
    this.selectedImageFile.set(null);
    this.imagePreviewUrl.set(null);
    this.imageError.set('');
    this.imageSuccess.set('');
    this.uploadingImage.set(false);
  }

  submit(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.submitting.set(true);
    const data = { ...this.form.value, horaire: this.buildHoraire() } as any;
    const obs = this.isEditing()
      ? this.service.update(this.editId()!, data)
      : this.service.create(data);
    obs.subscribe({
      next: (saved) => {
        const pendingFile = this.selectedImageFile();
        if (!this.isEditing() && pendingFile && saved?.id) {
          this.service.uploadImage(saved.id, pendingFile).subscribe({
            next: () => {
              this.toastService.success(this.lang.t('adm.act.toast_added'));
              this.closeModal(); this.submitting.set(false); this.load();
            },
            error: (err) => {
              this.toastService.success(this.lang.t('adm.act.toast_added'));
              this.toastService.error(err?.error?.message || this.lang.t('adm.act.image_error'));
              this.closeModal(); this.submitting.set(false); this.load();
            }
          });
          return;
        }
        this.toastService.success(this.isEditing() ? this.lang.t('adm.act.toast_edited') : this.lang.t('adm.act.toast_added'));
        this.closeModal(); this.submitting.set(false); this.load();
      },
      error: () => { this.toastService.error(this.lang.t('adm.act.toast_err')); this.submitting.set(false); }
    });
  }

  private readonly joursFR = [
    { key: 'lundi', fr: 'Lundi' }, { key: 'mardi', fr: 'Mardi' },
    { key: 'mercredi', fr: 'Mercredi' }, { key: 'jeudi', fr: 'Jeudi' },
    { key: 'vendredi', fr: 'Vendredi' }, { key: 'samedi', fr: 'Samedi' }
  ];

  private buildHoraire(): string {
    const v = this.horaireForm.value;
    return this.joursFR
      .map(j => ({ label: j.fr, valeur: (v as any)[j.key]?.trim() }))
      .filter(j => j.valeur)
      .map(j => `${j.label}: ${j.valeur}`)
      .join('\n');
  }

  private parseHoraire(horaire: string | undefined): Record<string, string> {
    const result: Record<string, string> = { lundi: '', mardi: '', mercredi: '', jeudi: '', vendredi: '', samedi: '' };
    if (!horaire) return result;

    for (const ligne of horaire.split('\n')) {
      const match = ligne.match(/^([A-Za-zÀ-ÿ]+)\s*:\s*(.+)$/);
      if (!match) continue;
      const jourFR = this.joursFR.find(j => j.fr.toLowerCase() === match[1].trim().toLowerCase());
      const jourLabel = this.jours.find(j => j.label.toLowerCase() === match[1].trim().toLowerCase());
      const key = jourFR?.key || jourLabel?.key;
      if (key) result[key] = match[2].trim();
    }
    return result;
  }

  openDeleteConfirm(a: Activite): void {
    this.deleteTarget.set(a);
    this.showDeleteConfirm.set(true);
  }

  confirmDelete(): void {
    const a = this.deleteTarget();
    if (!a) return;
    this.showDeleteConfirm.set(false);
    this.service.delete(a.id!).subscribe({
      next: () => { this.toastService.success(this.lang.t('adm.act.toast_deleted')); this.deleteTarget.set(null); this.load(); },
      error: () => { this.toastService.error(this.lang.t('adm.act.toast_err')); this.deleteTarget.set(null); }
    });
  }

  cancelDelete(): void {
    this.showDeleteConfirm.set(false);
    this.deleteTarget.set(null);
  }

  togglePublication(a: Activite): void {
    if (this.publishingId() === a.id) return;
    this.publishingId.set(a.id!);
    this.service.togglePublication(a.id!).subscribe({
      next: updated => {
        this.activites.update(list => list.map(x => x.id === updated.id ? { ...x, publie: updated.publie } : x));
        this.toastService.success(this.lang.t('adm.act.toast_pub'));
        this.publishingId.set(null);
      },
      error: () => {
        this.toastService.error(this.lang.t('adm.act.toast_err'));
        this.publishingId.set(null);
      }
    });
  }

  isPublishing(id: number): boolean { return this.publishingId() === id; }
  isPubliee(a: Activite): boolean { return a.publie !== false; }

  getNiveauLabel(niveau?: string): string {
    if (!niveau) return '—';
    const t = this.lang.t('niveau.' + niveau);
    return t !== 'niveau.' + niveau ? t : niveau;
  }

  truncate(text?: string, len = 100): string {
    if (!text) return '';
    return text.length > len ? text.slice(0, len) + '…' : text;
  }

  f(name: string) { return this.form.get(name)!; }
  hf(name: string) { return this.horaireForm.get(name)!; }
}
