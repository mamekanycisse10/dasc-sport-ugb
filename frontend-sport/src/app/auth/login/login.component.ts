import { Component, inject, signal, AfterViewInit } from '@angular/core';
import { RouterLink, Router, ActivatedRoute } from '@angular/router';
import { NgIf } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { LanguageService } from '../../core/services/language.service';
import { GoogleAuthAngularService } from '../../core/services/google-auth.service';
import { NativeAuthService } from '../../core/services/native-auth.service';
import { environment } from '../../../environments/environment';
import { IconComponent } from '../../shared/ui/icon/icon.component';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [RouterLink, NgIf, ReactiveFormsModule, IconComponent],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css']
})
export class LoginComponent implements AfterViewInit {
  lang = inject(LanguageService);
  private authService = inject(AuthService);
  private toastService = inject(ToastService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private fb = inject(FormBuilder);
  private googleAuthService = inject(GoogleAuthAngularService);
  private nativeAuthService = inject(NativeAuthService);

  loading = signal(false);
  showPassword = signal(false);
  googleLoading = signal(false);
  googleAvailable = signal(false);

  private readonly googleClientId = environment.googleClientId;

  form = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required]
  });

  async ngAfterViewInit(): Promise<void> {
    const isConfigured = this.googleClientId &&
      !this.googleClientId.startsWith('CONFIGURER') &&
      this.googleClientId.length > 20;
    // Afficher le bouton basé sur la config uniquement — le script GIS n'est
    // PAS chargé ici : son simple chargement déclenche une sonde FedCM automatique
    this.googleAvailable.set(!!isConfigured);
  }

  // Déclenché par le clic — Android : Firebase Auth natif / Web : GIS
  async onGoogleClick(): Promise<void> {
    if (this.googleLoading()) return;
    this.googleLoading.set(true);

    // --- Android / iOS : Firebase Auth natif ---
    if (this.nativeAuthService.isNative()) {
      try {
        const idToken = await this.nativeAuthService.signInWithGoogle();
        this.onGoogleCredential(idToken);
      } catch {
        this.googleLoading.set(false);
        this.toastService.error(this.lang.t('login.google_err'));
      }
      return;
    }

    // --- Web : Google Identity Services (GIS) ---
    try {
      await this.googleAuthService.loadScript();
      if (!window.google) { this.googleLoading.set(false); return; }
      this.googleAuthService.init(
        this.googleClientId,
        (idToken) => this.onGoogleCredential(idToken)
      );
      const displayed = this.googleAuthService.showPrompt(() => {
        this.googleLoading.set(false);
        this.toastService.error(this.lang.t('login.google_not_signed_in'));
      });
      if (!displayed) this.googleLoading.set(false);
    } catch {
      this.googleLoading.set(false);
    }
  }

  onGoogleCredential(idToken: string): void {
    this.googleLoading.set(true);
    this.authService.googleLogin(idToken).subscribe({
      next: (response) => {
        this.googleLoading.set(false);
        this.googleAuthService.releasePrompt();
        if (response.role === 'ROLE_ADMIN' || response.role === 'ADMIN') {
          this.authService.logout();
          this.toastService.error(this.lang.t('login.toast_admin_redirect'));
          this.router.navigate(['/admin/login']);
        } else {
          this.toastService.success(this.lang.t('login.toast_welcome') + response.prenom + ' !');
          const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
          this.router.navigateByUrl(returnUrl && returnUrl.startsWith('/') ? returnUrl : '/home');
        }
      },
      error: (err) => {
        this.googleLoading.set(false);
        this.googleAuthService.releasePrompt();
        if (err.status === 409) {
          this.toastService.error(this.lang.t('login.google_conflict'));
        } else {
          this.toastService.error(err.error?.error || this.lang.t('login.google_err'));
        }
      }
    });
  }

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
          this.authService.logout();
          this.toastService.error(this.lang.t('login.toast_admin_redirect'));
          this.router.navigate(['/admin/login']);
        } else {
          this.toastService.success(this.lang.t('login.toast_welcome') + response.prenom + ' !');
          const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
          this.router.navigateByUrl(returnUrl && returnUrl.startsWith('/') ? returnUrl : '/home');
        }
      },
      error: (err) => {
        this.loading.set(false);
        if (err?.status === 0) {
          this.toastService.error(this.lang.t('auth.error.network'));
          return;
        }
        this.toastService.error(this.lang.t('login.toast_err'));
      }
    });
  }

  get emailCtrl() { return this.form.get('email')!; }
  get passwordCtrl() { return this.form.get('password')!; }
}
