import { Component, inject, signal, OnInit, computed } from '@angular/core';
import { NgFor, NgIf, NgClass, DatePipe } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { AnnonceService } from '../../core/services/annonce.service';
import { ToastService } from '../../core/services/toast.service';
import { Annonce } from '../../core/models/models';
import { LanguageService } from '../../core/services/language.service';
import { IconComponent } from '../../shared/ui/icon/icon.component';

@Component({
  selector: 'app-annonces-admin',
  standalone: true,
  imports: [NgFor, NgIf, NgClass, DatePipe, FormsModule, ReactiveFormsModule, IconComponent],
  templateUrl: './annonces.component.html',
  styleUrls: ['./annonces.component.css']
})
export class AnnoncesAdminComponent implements OnInit {
  private service = inject(AnnonceService);
  lang = inject(LanguageService);
  private toastService = inject(ToastService);
  private fb = inject(FormBuilder);

  annonces = signal<Annonce[]>([]);
  loading = signal(true);
  showModal = signal(false);
  isEditing = signal(false);
  editId = signal<number | null>(null);
  submitting = signal(false);

  types = ['INFO', 'URGENT', 'EVENEMENT', 'GENERAL'];

  totalActives = computed(() => this.annonces().filter(a => a.actif === true).length);
  totalUrgentes = computed(() => this.annonces().filter(a => a.type === 'URGENT').length);

  form = this.fb.group({
    titre: ['', Validators.required],
    contenu: ['', Validators.required],
    type: ['INFO'],
    actif: [true],
    dateExpiration: ['']
  });

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    this.service.findAll().subscribe({
      next: data => { this.annonces.set(data); this.loading.set(false); },
      error: () => this.loading.set(false)
    });
  }

  openAdd(): void {
    this.isEditing.set(false);
    this.editId.set(null);
    this.form.reset({ type: 'INFO', actif: true });
    this.showModal.set(true);
  }

  openEdit(a: Annonce): void {
    this.isEditing.set(true);
    this.editId.set(a.id!);
    this.form.patchValue({ ...a, dateExpiration: a.dateExpiration || '' });
    this.showModal.set(true);
  }

  closeModal(): void { this.showModal.set(false); }

  submit(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.submitting.set(true);
    const raw = this.form.value as any;
    const data = {
      ...raw,
      dateExpiration: raw.dateExpiration ? raw.dateExpiration + 'T00:00:00' : null,
      dateProgrammee: raw.dateProgrammee ? raw.dateProgrammee + 'T00:00:00' : null
    };
    const obs = this.isEditing() ? this.service.update(this.editId()!, data) : this.service.create(data);
    obs.subscribe({
      next: () => {
        this.toastService.success(this.isEditing() ? this.lang.t('adm.ann.toast_edited') : this.lang.t('adm.ann.toast_added'));
        this.closeModal(); this.submitting.set(false); this.load();
      },
      error: () => { this.toastService.error(this.lang.t('adm.ann.toast_err')); this.submitting.set(false); }
    });
  }

  toggle(id: number): void {
    this.service.toggle(id).subscribe({
      next: (updated) => {
        this.toastService.success(this.lang.t('adm.ann.toast_toggle'));
        this.annonces.update(list => list.map(a => a.id === id ? updated : a));
      },
      error: () => this.toastService.error(this.lang.t('adm.ann.toast_err'))
    });
  }

  delete(id: number): void {
    if (!confirm(this.lang.t('adm.ann.confirm_delete'))) return;
    this.service.delete(id).subscribe({
      next: () => { this.toastService.success(this.lang.t('adm.ann.toast_deleted')); this.load(); },
      error: () => this.toastService.error(this.lang.t('adm.ann.toast_err'))
    });
  }

  getTypeClass(t: string): string {
    const m: Record<string, string> = { INFO: 'badge-info', URGENT: 'badge-danger', EVENEMENT: 'badge-success', GENERAL: 'badge-gray' };
    return m[t] || 'badge-gray';
  }

  f(n: string) { return this.form.get(n)!; }
}
