import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { NgFor, NgIf, NgClass, DatePipe } from '@angular/common';
import { TemoignageService } from '../../core/services/temoignage.service';
import { ToastService } from '../../core/services/toast.service';
import { LanguageService } from '../../core/services/language.service';
import { Temoignage } from '../../core/models/models';
import { IconComponent } from '../../shared/ui/icon/icon.component';

@Component({
  selector: 'app-temoignages-admin',
  standalone: true,
  imports: [NgFor, NgIf, NgClass, DatePipe, IconComponent],
  templateUrl: './temoignages.component.html',
  styleUrls: ['./temoignages.component.css']
})
export class TemoignagesAdminComponent implements OnInit {
  private service = inject(TemoignageService);
  private toastService = inject(ToastService);
  lang = inject(LanguageService);

  temoignages = signal<Temoignage[]>([]);
  loading = signal(true);
  activeTab = signal<'TOUS' | 'EN_ATTENTE' | 'PUBLIE' | 'REFUSE'>('EN_ATTENTE');

  filtered = computed(() => {
    const tab = this.activeTab();
    if (tab === 'TOUS') return this.temoignages();
    return this.temoignages().filter(t => t.statut === tab);
  });

  totalEnAttente = computed(() => this.temoignages().filter(t => t.statut === 'EN_ATTENTE').length);
  totalPublies = computed(() => this.temoignages().filter(t => t.statut === 'PUBLIE').length);

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    this.service.findAll().subscribe({
      next: data => { this.temoignages.set(data); this.loading.set(false); },
      error: () => this.loading.set(false)
    });
  }

  publier(t: Temoignage): void {
    this.service.publier(t.id!).subscribe({
      next: updated => {
        this.temoignages.update(list => list.map(x => x.id === updated.id ? updated : x));
        this.toastService.success(this.lang.t('adm.temoin.toast_published'));
      },
      error: () => this.toastService.error(this.lang.t('adm.temoin.toast_err'))
    });
  }

  refuser(t: Temoignage): void {
    this.service.refuser(t.id!).subscribe({
      next: updated => {
        this.temoignages.update(list => list.map(x => x.id === updated.id ? updated : x));
        this.toastService.info(this.lang.t('adm.temoin.toast_refused'));
      },
      error: () => this.toastService.error(this.lang.t('adm.temoin.toast_err'))
    });
  }

  delete(t: Temoignage): void {
    if (!confirm(this.lang.t('adm.temoin.confirm_delete'))) return;
    this.service.delete(t.id!).subscribe({
      next: () => {
        this.temoignages.update(list => list.filter(x => x.id !== t.id));
        this.toastService.success(this.lang.t('adm.temoin.toast_deleted'));
      },
      error: () => this.toastService.error(this.lang.t('adm.temoin.toast_err'))
    });
  }

  getInitials(t: Temoignage): string {
    return `${t.prenom?.charAt(0) || ''}${t.nom?.charAt(0) || ''}`.toUpperCase();
  }

  stars(note: number): string {
    return '⭐'.repeat(note) + '☆'.repeat(5 - note);
  }

  getStatutClass(statut: string): string {
    switch (statut) {
      case 'EN_ATTENTE': return 'badge-warning';
      case 'PUBLIE': return 'badge-success';
      case 'REFUSE': return 'badge-danger';
      default: return 'badge-gray';
    }
  }
}
