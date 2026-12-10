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
      gap: 8px;
      background: rgba(255, 255, 255, 0.96);
      color: #0B2545;
      border-radius: 999px;
      padding: 8px 14px;
      border: 1px solid rgba(11, 37, 69, 0.12);
      box-shadow: 0 8px 24px rgba(11, 37, 69, 0.22);
      font-family: 'Inter', sans-serif;
      font-size: 0.8rem;
      backdrop-filter: blur(6px);
    }
    .lang-label { font-size: 0.82rem; line-height: 1; }
    .lang-btn {
      background: transparent;
      border: 1px solid transparent;
      border-radius: 999px;
      color: #0B2545;
      cursor: pointer;
      font-family: 'Inter', sans-serif;
      font-size: 0.76rem;
      font-weight: 700;
      padding: 5px 12px;
      transition: all 0.18s ease;
      min-width: 42px;
    }
    .lang-btn:hover {
      background: #FDFBF3;
      border-color: #C59B27;
      color: #8C6614;
    }
    .lang-btn.gt-active {
      background: #C59B27;
      border-color: #C59B27;
      color: #0B2545;
      box-shadow: 0 2px 8px rgba(197, 155, 39, 0.35);
    }
    .lang-btn:focus-visible {
      outline: 2px solid rgba(197, 155, 39, 0.45);
      outline-offset: 2px;
    }
  `]
})
export class LangBarComponent {
  readonly lang = inject(LanguageService);
}
