import { Injectable, signal, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { AuthResponse, RegisterRequest } from '../models/models';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiBase}/api/auth`;
  private tokenKey = 'ugb_sport_token';
  private userKey  = 'ugb_sport_user';

  currentUser = signal<AuthResponse | null>(this.loadUser());

  login(email: string, password: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/login`, { email, password }).pipe(
      tap(response => this.saveUser(response))
    );
  }

  register(data: RegisterRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/register`, data).pipe(
      tap(response => this.saveUser(response))
    );
  }

  logout(): void {
    // Nettoyer localStorage ET sessionStorage (rétrocompatibilité ancien format)
    localStorage.removeItem(this.tokenKey);
    localStorage.removeItem(this.userKey);
    sessionStorage.removeItem(this.tokenKey);
    sessionStorage.removeItem(this.userKey);
    this.currentUser.set(null);
  }

  getToken(): string | null {
    return localStorage.getItem(this.tokenKey);
  }

  isLoggedIn(): boolean {
    return !!this.getToken();
  }

  isAdmin(): boolean {
    const user = this.currentUser();
    return !!user && (user.role === 'ROLE_ADMIN' || user.role === 'ADMIN');
  }

  isEtudiant(): boolean {
    const user = this.currentUser();
    return !!user && (user.role === 'ROLE_ETUDIANT' || user.role === 'ETUDIANT');
  }

  googleLogin(idToken: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/google`, { idToken }).pipe(
      tap(response => this.saveUser(response))
    );
  }

  forgotPassword(email: string): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.apiUrl}/forgot-password`, { email });
  }

  resetPassword(token: string, newPassword: string, confirmPassword: string): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.apiUrl}/reset-password`, { token, newPassword, confirmPassword });
  }

  getMe(): Observable<AuthResponse> {
    return this.http.get<AuthResponse>(`${this.apiUrl}/me`);
  }

  private saveUser(response: AuthResponse): void {
    localStorage.setItem(this.tokenKey, response.token);
    localStorage.setItem(this.userKey, JSON.stringify(response));
    // Nettoyer l'ancien format sessionStorage
    sessionStorage.removeItem(this.tokenKey);
    sessionStorage.removeItem(this.userKey);
    this.currentUser.set(response);
  }

  private loadUser(): AuthResponse | null {
    try {
      let token = localStorage.getItem(this.tokenKey);

      if (!token) {
        // Migration depuis l'ancien format sessionStorage (tab-isolated)
        const oldToken = sessionStorage.getItem(this.tokenKey);
        if (!oldToken) return null;
        token = oldToken;
        localStorage.setItem(this.tokenKey, token);
        sessionStorage.removeItem(this.tokenKey);
      }

      let userRaw = localStorage.getItem(this.userKey);
      if (!userRaw) {
        // Migration depuis sessionStorage
        userRaw = sessionStorage.getItem(this.userKey);
        if (userRaw) {
          localStorage.setItem(this.userKey, userRaw);
          sessionStorage.removeItem(this.userKey);
        }
      }

      return userRaw ? JSON.parse(userRaw) : null;
    } catch {
      return null;
    }
  }
}
