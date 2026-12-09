import { Component, inject, signal, OnInit } from '@angular/core';
import { RouterLink, Router, ActivatedRoute } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../core/services/auth.service';
import { LanguageService } from '../../core/services/language.service';
import { IconComponent } from '../../shared/ui/icon/icon.component';

@Component({
  selector: 'app-reset-password',
  standalone: true,
  imports: [RouterLink, ReactiveFormsModule, IconComponent],
  templateUrl: './reset-password.component.html',
  styleUrls: ['./reset-password.component.css']
})
export class ResetPasswordComponent implements OnInit {
  lang = inject(LanguageService);
  private authService = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private fb = inject(FormBuilder);

  loading = signal(false);
  done = signal(false);
  errorMsg = signal('');
  token = signal('');
  showPassword = signal(false);
  showConfirm = signal(false);

  form = this.fb.group({
    newPassword: ['', [Validators.required, Validators.minLength(6)]],
    confirmPassword: ['', Validators.required]
  });

  ngOnInit(): void {
    const t = this.route.snapshot.queryParamMap.get('token');
    if (!t) {
      this.errorMsg.set(this.lang.t('auth.reset.no_token'));
    } else {
      this.token.set(t);
    }
  }

  onSubmit(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    const { newPassword, confirmPassword } = this.form.value;
    if (newPassword !== confirmPassword) {
      this.errorMsg.set(this.lang.t('auth.reset.err_match'));
      return;
    }
    this.errorMsg.set('');
    this.loading.set(true);
    this.authService.resetPassword(this.token(), newPassword!, confirmPassword!).subscribe({
      next: () => { this.loading.set(false); this.done.set(true); },
      error: (err) => {
        this.loading.set(false);
        const msg = err.error?.error ?? '';
        if (msg.includes('correspond')) {
          this.errorMsg.set(this.lang.t('auth.reset.err_match'));
        } else if (msg.includes('expiré') || msg.includes('invalide') || msg.includes('utilisé')) {
          this.errorMsg.set(this.lang.t('auth.reset.err_invalid'));
        } else {
          this.errorMsg.set(this.lang.t('auth.reset.err_general'));
        }
      }
    });
  }

  get pwdCtrl() { return this.form.get('newPassword')!; }
  get confirmCtrl() { return this.form.get('confirmPassword')!; }
}
