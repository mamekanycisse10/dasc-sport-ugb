import { Component, inject, signal, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgFor, NgIf } from '@angular/common';
import { NavbarComponent } from '../navbar/navbar.component';
import { CoachService } from '../../core/services/coach.service';
import { Coach } from '../../core/models/models';
import { LanguageService } from '../../core/services/language.service';
import { environment } from '../../../environments/environment';
import { IconComponent } from '../../shared/ui/icon/icon.component';

@Component({
  selector: 'app-coachs-public',
  standalone: true,
  imports: [RouterLink, NgFor, NgIf, NavbarComponent, IconComponent],
  templateUrl: './coachs.component.html',
  styleUrls: ['./coachs.component.css']
})
export class CoachsPublicComponent implements OnInit {
  private coachService = inject(CoachService);
  lang = inject(LanguageService);

  coachs = signal<Coach[]>([]);
  loading = signal(true);

  ngOnInit(): void {
    this.coachService.findPublies().subscribe({
      next: data => { this.coachs.set(data); this.loading.set(false); },
      error: () => this.loading.set(false)
    });
  }

  getInitials(coach: Coach): string {
    return `${coach.prenom?.charAt(0) || ''}${coach.nom?.charAt(0) || ''}`.toUpperCase();
  }

  getPhotoUrl(photo: string | undefined): string {
    if (!photo) return '';
    return photo.startsWith('http') ? photo : `${environment.apiBase}${photo}`;
  }

  zoomedPhoto = signal<string | null>(null);

  openZoom(photo: string | undefined): void {
    if (photo) this.zoomedPhoto.set(this.getPhotoUrl(photo));
  }

  getAvatarColor(coach: Coach): string {
    const colors = [
      { bg: 'rgba(27,58,107,0.15)', color: 'var(--ugb-navy-900)' },
      { bg: 'rgba(16,185,129,0.15)', color: '#059669' },
      { bg: 'rgba(124,58,237,0.15)', color: '#7C3AED' },
      { bg: 'rgba(249,115,22,0.15)', color: '#EA580C' },
      { bg: 'rgba(236,72,153,0.15)', color: '#DB2777' },
      { bg: 'rgba(14,165,233,0.15)', color: '#0284C7' },
    ];
    const idx = Math.abs((coach.nom?.charCodeAt(0) || 0) + (coach.prenom?.charCodeAt(0) || 0)) % colors.length;
    return `background:${colors[idx].bg};color:${colors[idx].color}`;
  }
}
