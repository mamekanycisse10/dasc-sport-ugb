import { Component, inject, signal, OnInit } from '@angular/core';
import { NgIf, NgClass } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { AuthService } from '../../core/services/auth.service';
import { EtudiantService } from '../../core/services/etudiant.service';
import { ToastService } from '../../core/services/toast.service';
import { Etudiant } from '../../core/models/models';
import { LanguageService } from '../../core/services/language.service';
import { environment } from '../../../environments/environment';
import { IconComponent } from '../../shared/ui/icon/icon.component';

@Component({
  selector: 'app-profil',
  standalone: true,
  imports: [NgIf, NgClass, FormsModule, ReactiveFormsModule, IconComponent],
  templateUrl: './profil.component.html',
  styleUrls: ['./profil.component.css']
})
export class ProfilComponent implements OnInit {
  authService = inject(AuthService);
  lang = inject(LanguageService);
  private etudiantService = inject(EtudiantService);
  private toastService = inject(ToastService);
  private fb = inject(FormBuilder);

  readonly apiBase = environment.apiBase;

  etudiant = signal<Etudiant | null>(null);
  loading = signal(true);
  editMode = signal(false);
  saving = signal(false);
  uploading = signal(false);
  deleting = signal(false);
  photoError = signal(false);

  form = this.fb.group({
    nom: ['', Validators.required],
    prenom: ['', Validators.required],
    matricule: [''],
    email: ['', [Validators.required, Validators.email]],
    telephone: [''],
    faculte: [''],
    departement: [''],
    niveau: [''],
    sexe: ['']
  });

  ngOnInit(): void {
    const user = this.authService.currentUser();
    if (!user) { this.loading.set(false); return; }

    if (user.userId) {
      this.etudiantService.findById(user.userId).subscribe({
        next: data => {
          this.etudiant.set(data);
          this.form.patchValue(data);
          this.loading.set(false);
        },
        error: () => {
          // fallback: try by email
          this.loadByEmail(user.email);
        }
      });
    } else {
      this.loadByEmail(user.email);
    }
  }

  private loadByEmail(email: string): void {
    this.etudiantService.findByEmail(email).subscribe({
      next: data => {
        this.etudiant.set(data);
        this.form.patchValue(data);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  saveProfile(): void {
    if (this.form.invalid) return;
    this.saving.set(true);
    const user = this.authService.currentUser();
    this.etudiantService.update(user!.userId, this.form.value as Etudiant).subscribe({
      next: (updated) => {
        this.etudiant.set(updated);
        this.editMode.set(false);
        this.saving.set(false);
        this.toastService.success(this.lang.t('profil.toast_updated'));
      },
      error: () => { this.toastService.error(this.lang.t('profil.toast_err')); this.saving.set(false); }
    });
  }

  getInitials(): string {
    const u = this.authService.currentUser();
    if (!u) return '?';
    return `${u.prenom?.charAt(0) || ''}${u.nom?.charAt(0) || ''}`.toUpperCase();
  }

  photoUrl(): string | null {
    const p = this.etudiant()?.photo;
    if (!p || this.photoError()) return null;
    return this.apiBase + p;
  }

  onPhotoError(): void {
    this.photoError.set(true);
  }

  onPhotoSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    const id = this.etudiant()?.id;
    if (!id) return;
    this.uploading.set(true);
    this.photoError.set(false);
    this.etudiantService.uploadPhoto(id, file).subscribe({
      next: (updated) => {
        this.etudiant.set(updated);
        this.uploading.set(false);
        this.toastService.success(this.lang.t('profil.toast_photo_updated'));
        input.value = '';
      },
      error: () => {
        this.toastService.error(this.lang.t('profil.toast_photo_err'));
        this.uploading.set(false);
        input.value = '';
      }
    });
  }

  removePhoto(): void {
    const id = this.etudiant()?.id;
    if (!id) return;
    this.deleting.set(true);
    this.etudiantService.deletePhoto(id).subscribe({
      next: (updated) => {
        this.etudiant.set(updated);
        this.deleting.set(false);
        this.toastService.success(this.lang.t('profil.toast_photo_deleted'));
      },
      error: () => {
        this.toastService.error(this.lang.t('profil.toast_photo_del_err'));
        this.deleting.set(false);
      }
    });
  }

  f(n: string) { return this.form.get(n)!; }
}
