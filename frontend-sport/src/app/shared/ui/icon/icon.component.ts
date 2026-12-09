import { Component, Input } from '@angular/core';
import { NgClass } from '@angular/common';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { ICONS, IconName } from './icons';

@Component({
  selector: 'app-icon',
  standalone: true,
  imports: [NgClass],
  template: `
    <svg
      xmlns="http://www.w3.org/2000/svg"
      [attr.width]="size"
      [attr.height]="size"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      [attr.stroke-width]="strokeWidth"
      stroke-linecap="round"
      stroke-linejoin="round"
      class="app-icon"
      [ngClass]="className"
      aria-hidden="true"
      focusable="false"
      [innerHTML]="svg()"
    ></svg>
  `,
  styles: [`
    :host { display: inline-flex; align-items: center; justify-content: center; line-height: 0; vertical-align: middle; flex-shrink: 0; }
    .app-icon { display: block; }
  `]
})
export class IconComponent {
  @Input({ required: true }) name!: IconName | string;
  @Input() size: number | string = 18;
  @Input() strokeWidth: number | string = 1.8;
  @Input() className = '';

  constructor(private sanitizer: DomSanitizer) {}

  svg(): SafeHtml {
    const content = ICONS[this.name as IconName] ?? ICONS['info'];
    return this.sanitizer.bypassSecurityTrustHtml(content);
  }
}
