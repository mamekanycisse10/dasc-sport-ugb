import { Component, inject, signal, OnInit } from '@angular/core';
import { CarteMembreService } from '../../core/services/carte-membre.service';
import { MembreCardComponent } from '../../shared/membre-card/membre-card.component';
import { CarteMembre } from '../../core/models/models';
import { LanguageService } from '../../core/services/language.service';

@Component({
  selector: 'app-etudiant-carte-membre',
  standalone: true,
  imports: [MembreCardComponent],
  templateUrl: './carte-membre.component.html',
  styleUrls: ['./carte-membre.component.css']
})
export class EtudiantCarteMembreComponent implements OnInit {
  private carteService = inject(CarteMembreService);
  readonly lang = inject(LanguageService);

  carte   = signal<CarteMembre | null>(null);
  loading = signal(true);
  error   = signal('');

  ngOnInit(): void {
    this.carteService.getMaCarte().subscribe({
      next:  c  => { this.carte.set(c);  this.loading.set(false); },
      error: () => { this.error.set(this.lang.t('carte.err_load')); this.loading.set(false); }
    });
  }

  imprimer(): void { window.print(); }
}
