import { TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { Router, ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { authGuard, adminGuard } from './auth.guard';
import { AuthService } from '../services/auth.service';

function fakeJwt(expSeconds: number): string {
  const header = btoa(JSON.stringify({ alg: 'none', typ: 'JWT' }))
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
  const payload = btoa(JSON.stringify({ exp: expSeconds }))
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
  return `${header}.${payload}.sig`;
}

function runGuard(guard: typeof authGuard | typeof adminGuard, url = '/etudiant/dashboard') {
  const route = {} as ActivatedRouteSnapshot;
  const state = { url } as RouterStateSnapshot;
  return TestBed.runInInjectionContext(() => guard(route, state));
}

describe('authGuard / adminGuard', () => {
  let routerNavigate: ReturnType<typeof vi.fn>;
  let logout: ReturnType<typeof vi.fn>;
  let getToken: ReturnType<typeof vi.fn>;
  let isAdmin: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    localStorage.clear();
    routerNavigate = vi.fn();
    logout = vi.fn();
    getToken = vi.fn().mockReturnValue(null);
    isAdmin = vi.fn().mockReturnValue(false);

    TestBed.configureTestingModule({
      providers: [
        { provide: Router, useValue: { navigate: routerNavigate } },
        { provide: AuthService, useValue: { getToken, logout, isAdmin } },
      ],
    });
  });

  it('authGuard redirige vers /auth/login quand non connecté', () => {
    getToken.mockReturnValue(null);

    const result = runGuard(authGuard, '/etudiant/reservations');

    expect(result).toBe(false);
    expect(logout).toHaveBeenCalled();
    expect(routerNavigate).toHaveBeenCalledWith(['/auth/login'], { queryParams: { returnUrl: '/etudiant/reservations' } });
  });

  it('authGuard redirige quand le token est expiré', () => {
    const expired = fakeJwt(Math.floor(Date.now() / 1000) - 3600);
    getToken.mockReturnValue(expired);

    const result = runGuard(authGuard, '/etudiant/paiements');

    expect(result).toBe(false);
    expect(logout).toHaveBeenCalled();
    expect(routerNavigate).toHaveBeenCalledWith(['/auth/login'], { queryParams: { returnUrl: '/etudiant/paiements' } });
  });

  it('authGuard autorise quand le token est valide (non expiré)', () => {
    const valid = fakeJwt(Math.floor(Date.now() / 1000) + 3600);
    getToken.mockReturnValue(valid);

    const result = runGuard(authGuard, '/etudiant/profil');

    expect(result).toBe(true);
    expect(logout).not.toHaveBeenCalled();
    expect(routerNavigate).not.toHaveBeenCalled();
  });

  it('adminGuard redirige vers /admin/login quand rôle non autorisé', () => {
    const valid = fakeJwt(Math.floor(Date.now() / 1000) + 3600);
    getToken.mockReturnValue(valid);
    isAdmin.mockReturnValue(false);

    const result = runGuard(adminGuard, '/admin/dashboard');

    expect(result).toBe(false);
    expect(routerNavigate).toHaveBeenCalledWith(['/admin/login']);
  });

  it('adminGuard autorise un admin connecté avec token valide', () => {
    const valid = fakeJwt(Math.floor(Date.now() / 1000) + 3600);
    getToken.mockReturnValue(valid);
    isAdmin.mockReturnValue(true);

    const result = runGuard(adminGuard, '/admin/dashboard');

    expect(result).toBe(true);
    expect(logout).not.toHaveBeenCalled();
    expect(routerNavigate).not.toHaveBeenCalled();
  });
});
