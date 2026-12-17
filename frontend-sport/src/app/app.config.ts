import { ApplicationConfig, Injectable, provideZoneChangeDetection, LOCALE_ID, isDevMode } from '@angular/core';
import { provideRouter, withPreloading, PreloadAllModules } from '@angular/router';
import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { registerLocaleData } from '@angular/common';
import localeFr from '@angular/common/locales/fr';
import localeEn from '@angular/common/locales/en';
import { provideServiceWorker } from '@angular/service-worker';

import { routes } from './app.routes';
import { authInterceptor } from './core/services/auth.interceptor';
import { LanguageService } from './core/services/language.service';

registerLocaleData(localeFr);
registerLocaleData(localeEn);

@Injectable()
export class DynamicLocaleId extends String {
  constructor(private lang: LanguageService) {
    super();
  }
  override toString(): string {
    return this.lang.currentLang() === 'en' ? 'en' : 'fr';
  }
  override valueOf(): string {
    return this.toString();
  }
}

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes, withPreloading(PreloadAllModules)),
    provideHttpClient(withFetch(), withInterceptors([authInterceptor])),
    { provide: LOCALE_ID, useClass: DynamicLocaleId, deps: [LanguageService] },
    provideServiceWorker('ngsw-worker.js', {
      enabled: !isDevMode(),
      registrationStrategy: 'registerWhenStable:30000'
    })
  ]
};
