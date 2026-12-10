import { Component, inject, signal } from '@angular/core';
import { RouterLink, Router } from '@angular/router';
import { NgIf } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { LanguageService } from '../../core/services/language.service';
import { IconComponent } from '../../shared/ui/icon/icon.component';

@Component({
  selector: 'app-admin-login',
  standalone: true,
  imports: [RouterLink, NgIf, ReactiveFormsModule, IconComponent],
  templateUrl: './admin-login.component.html',
  styleUrls: ['./admin-login.component.css']
})
export class AdminLoginComponent {
  private authService = inject(AuthService);
  private toastService = inject(ToastService);
  private router = inject(Router);
  private fb = inject(FormBuilder);
  lang = inject(LanguageService);

  loading = signal(false);
  showPassword = signal(false);

  form = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required]
  });

  onSubmit(): void {
    if (this.loading()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.loading.set(true);
    const { email, password } = this.form.value;
    this.authService.login(email!, password!).subscribe({
      next: (response) => {
        this.loading.set(false);
        if (response.role === 'ADMIN' || response.role === 'ROLE_ADMIN') {
          this.toastService.success(this.lang.t('adm.login.toast_welcome') + response.prenom + ' !');
          this.router.navigate(['/admin/dashboard']);
        } else {
          this.authService.logout();
          this.toastService.error(this.lang.t('adm.login.toast_admin_only'));
        }
      },
      error: (err) => {
        this.loading.set(false);
        if (err?.status === 0) {
          this.toastService.error(this.lang.t('auth.error.network'));
          return;
        }
        this.toastService.error(this.lang.t('adm.login.toast_err'));
      }
    });
  }

  get emailCtrl() { return this.form.get('email')!; }
  get passwordCtrl() { return this.form.get('password')!; }
}
