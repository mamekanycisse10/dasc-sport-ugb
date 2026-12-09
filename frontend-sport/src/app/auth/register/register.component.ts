import { Component, inject, signal, OnInit, DestroyRef } from '@angular/core';
import { RouterLink, Router } from '@angular/router';
import { NgIf } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators, AbstractControl, ValidationErrors } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { LanguageService } from '../../core/services/language.service';
import { IconComponent } from '../../shared/ui/icon/icon.component';

function passwordMatchValidator(control: AbstractControl): ValidationErrors | null {
  const password = control.get('password');
  const confirm = control.get('confirmPassword');
  if (password && confirm && password.value !== confirm.value) {
    confirm.setErrors({ passwordMismatch: true });
    return { passwordMismatch: true };
  }
  return null;
}

const TYPES = [
  { value: 'ETUDIANT',               icon: '🎓', labelKey: 'register.type.ETUDIANT',               descKey: 'register.type_desc.ETUDIANT' },
  { value: 'ENSEIGNANT',             icon: '📚', labelKey: 'register.type.ENSEIGNANT',             descKey: 'register.type_desc.ENSEIGNANT' },
  { value: 'PERSONNEL_ADMINISTRATIF', icon: '🏛️', labelKey: 'register.type.PERSONNEL_ADMINISTRATIF', descKey: 'register.type_desc.PERSONNEL_ADMINISTRATIF' },
  { value: 'EXTERNE',                icon: '🌍', labelKey: 'register.type.EXTERNE',                descKey: 'register.type_desc.EXTERNE' },
];

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [RouterLink, NgIf, ReactiveFormsModule, IconComponent],
  templateUrl: './register.component.html',
  styleUrls: ['./register.component.css']
})
export class RegisterComponent implements OnInit {
  lang        = inject(LanguageService);
  private authService  = inject(AuthService);
  private toastService = inject(ToastService);
  private router       = inject(Router);
  private fb           = inject(FormBuilder);
  private destroyRef   = inject(DestroyRef);

  loading      = signal(false);
  showPassword = signal(false);
  showConfirm  = signal(false);
  typeActuel   = signal<string>('ETUDIANT');

  readonly types = TYPES;
  niveaux = ['L1', 'L2', 'L3', 'M1', 'M2', 'Doctorat'];

  get sexes() {
    return [
      { value: 'M', label: this.lang.t('register.male') },
      { value: 'F', label: this.lang.t('register.female') }
    ];
  }

  form = this.fb.group({
    typePratiquant: ['ETUDIANT', Validators.required],
    nom:            ['', Validators.required],
    prenom:         ['', Validators.required],
    email:          ['', [Validators.required, Validators.email]],
    telephone:      ['', Validators.required],
    sexe:           ['', Validators.required],
    // Champs académiques — validators ajoutés dynamiquement
    matricule:      [''],
    faculte:        [''],
    departement:    [''],
    niveau:         [''],
    password:       ['', [Validators.required, Validators.minLength(6)]],
    confirmPassword: ['', Validators.required]
  }, { validators: passwordMatchValidator });

  ngOnInit(): void {
    this.updateStudentValidators('ETUDIANT');
    this.form.get('typePratiquant')!.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(type => {
        const t = type ?? 'ETUDIANT';
        this.typeActuel.set(t);
        this.updateStudentValidators(t);
      });
  }

  setType(type: string): void {
    this.form.get('typePratiquant')!.setValue(type);
  }

  private updateStudentValidators(type: string): void {
    const studentFields = ['matricule', 'faculte', 'departement', 'niveau'];
    studentFields.forEach(field => {
      const ctrl = this.form.get(field)!;
      if (type === 'ETUDIANT') {
        ctrl.setValidators(Validators.required);
      } else {
        ctrl.clearValidators();
        ctrl.setValue('');
        ctrl.markAsUntouched();
      }
      ctrl.updateValueAndValidity({ emitEvent: false });
    });
  }

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.loading.set(true);
    const { confirmPassword, ...data } = this.form.value;
    this.authService.register(data as any).subscribe({
      next: (response) => {
        this.loading.set(false);
        this.toastService.success(this.lang.t('register.toast_success') + ' ' + response.prenom + ' !');
        this.router.navigate(['/home']);
      },
      error: (err) => {
        this.loading.set(false);
        this.toastService.error(err.error?.message || this.lang.t('register.toast_err'));
      }
    });
  }

  f(name: string) { return this.form.get(name)!; }
}
