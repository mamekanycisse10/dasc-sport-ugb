import { Component, inject, OnInit } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { ToastComponent } from './shared/toast/toast.component';
import { LangBarComponent } from './shared/lang-bar/lang-bar.component';
import { AuthService } from './core/services/auth.service';
import { PushService } from './core/services/push.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, ToastComponent, LangBarComponent],
  template: `
    <router-outlet></router-outlet>
    <app-toast></app-toast>
    @if (showLangBar()) {
      <app-lang-bar></app-lang-bar>
    }
  `
})
export class AppComponent implements OnInit {
  title = 'Salle de Sport DASC';
  private authService = inject(AuthService);
  private router = inject(Router);
  private pushService = inject(PushService);

  showLangBar(): boolean {
    const url = this.router.url || '';
    return url.startsWith('/auth') || url === '/admin/login';
  }

  ngOnInit(): void {
    const token = this.authService.getToken();
    if (token && this.isTokenExpired(token)) {
      this.authService.logout();
      this.router.navigate(['/auth/login']);
    }
    this.pushService.init();
  }

  private isTokenExpired(token: string): boolean {
    try {
      const parts = token.split('.');
      if (parts.length !== 3) return true;
      const base64Url = parts[1];
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      const padded = base64 + '=='.slice(0, (4 - base64.length % 4) % 4);
      const payload = JSON.parse(atob(padded));
      if (typeof payload.exp !== 'number') return false;
      return payload.exp * 1000 < Date.now();
    } catch {
      return false;
    }
  }
}
