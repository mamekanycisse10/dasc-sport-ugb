import { Component, inject, signal, OnInit, computed } from '@angular/core';
import { NgFor, NgIf, NgClass, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HistoriqueService } from '../../core/services/historique.service';
import { ToastService } from '../../core/services/toast.service';
import { Historique } from '../../core/models/models';
import { LanguageService } from '../../core/services/language.service';
import { IconComponent } from '../../shared/ui/icon/icon.component';

@Component({
  selector: 'app-historique',
  standalone: true,
  imports: [NgFor, NgIf, NgClass, DatePipe, FormsModule, IconComponent],
  templateUrl: './historique.component.html',
  styleUrls: ['./historique.component.css']
})
export class HistoriqueComponent implements OnInit {
  private service = inject(HistoriqueService);
  lang = inject(LanguageService);
  private toastService = inject(ToastService);

  historique = signal<Historique[]>([]);
  loading = signal(true);
  filterDate = signal('');
  page = signal(1);
  pageSize = 20;

  filtered = computed(() => {
    let list = this.historique();
    if (this.filterDate()) {
      list = list.filter(h => h.dateAction?.startsWith(this.filterDate()));
    }
    return list;
  });

  paginated = computed(() => {
    const start = (this.page() - 1) * this.pageSize;
    return this.filtered().slice(start, start + this.pageSize);
  });

  totalPages = computed(() => Math.ceil(this.filtered().length / this.pageSize));

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    this.service.findAll().subscribe({
      next: data => { this.historique.set(data); this.loading.set(false); },
      error: () => this.loading.set(false)
    });
  }

  delete(id: number): void {
    if (!confirm(this.lang.t('adm.hist.confirm_delete'))) return;
    this.service.delete(id).subscribe({
      next: () => {
        this.toastService.success(this.lang.t('adm.hist.toast_deleted'));
        this.historique.update(list => list.filter(h => h.id !== id));
      },
      error: () => this.toastService.error(this.lang.t('adm.hist.toast_err'))
    });
  }

  getActionClass(action: string): string {
    const m: Record<string, string> = {
      CONNEXION: 'badge-info',
      CREATION: 'badge-success',
      MODIFICATION: 'badge-warning',
      SUPPRESSION: 'badge-danger'
    };
    return m[action] || 'badge-gray';
  }

  pages() { return Array.from({ length: this.totalPages() }, (_, i) => i + 1); }
  goPage(p: number) { if (p >= 1 && p <= this.totalPages()) this.page.set(p); }
}
