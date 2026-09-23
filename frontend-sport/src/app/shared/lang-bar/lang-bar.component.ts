import { Component, inject } from '@angular/core';
import { LanguageService } from '../../core/services/language.service';

@Component({
  selector: 'app-lang-bar',
  standalone: true,
  template: `
    <div id="lang-bar">
      <span class="lang-label">🌐</span>
      <button
        class="lang-btn"
        [class.gt-active]="lang.currentLang() === 'fr'"
        (click)="lang.setLang('fr')"
        [attr.aria-pressed]="lang.currentLang() === 'fr'"
        title="Français">
        FR
      </button>
      <button
        class="lang-btn"
        [class.gt-active]="lang.currentLang() === 'en'"
        (click)="lang.setLang('en')"
        [attr.aria-pressed]="lang.currentLang() === 'en'"
        title="English">
        EN
      </button>
    </div>
  `,
  styles: [`
    #lang-bar {
      position: fixed;
      bottom: 20px;
      right: 20px;
      z-index: 99999;
      display: flex;
      align-items: center;
      gap: 6px;
      background: #1e293b;
      color: #e2e8f0;
      border-radius: 10px;
      padding: 6px 12px;
      box-shadow: 0 4px 16px rgba(0,0,0,0.25);
      font-family: 'Inter', sans-serif;
      font-size: 0.8rem;
    }
    .lang-label { opacity: 0.7; font-size: 0.78rem; }
    .lang-btn {
      background: transparent;
      border: 1px solid rgba(255,255,255,0.25);
      border-radius: 5px;
      color: #94a3b8;
      cursor: pointer;
      font-family: 'Inter', sans-serif;
      font-size: 0.78rem;
      font-weight: 600;
      padding: 3px 10px;
      transition: all 0.18s;
    }
    .lang-btn:hover {
      background: rgba(255,255,255,0.1);
      border-color: rgba(255,255,255,0.5);
      color: #e2e8f0;
    }
    .lang-btn.gt-active {
      background: rgba(99,102,241,0.3);
      border-color: #6366f1;
      color: #fff;
    }
  `]
})
export class LangBarComponent {
  readonly lang = inject(LanguageService);
}
