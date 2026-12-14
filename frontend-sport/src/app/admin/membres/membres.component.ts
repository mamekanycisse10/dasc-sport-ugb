import { Component, OnInit, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MembreService, Membre } from '../shared/services/membre.service';
import { LanguageService } from '../../core/services/language.service';

@Component({
  selector: 'app-membres',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './membres.component.html',
  styleUrl: './membres.component.css'
})
export class MembresComponent implements OnInit {
  protected membres = signal<Membre[]>([]);
  protected isLoading = signal(true);
  protected errorMessage = signal('');
  protected showForm = signal(false);
  protected editingId = signal<number | null>(null);

  protected formData = signal<Membre>({
    nom: '',
    prenom: '',
    telephone: '',
    email: '',
    statut: 'ACTIF'
  });

  readonly lang = inject(LanguageService);

  constructor(private membreService: MembreService) {}

  ngOnInit() {
    this.loadMembres();
  }

  private loadMembres() {
    this.isLoading.set(true);
    this.errorMessage.set('');

    console.log('Chargement des membres...');
    this.membreService.getAllMembres().subscribe({
      next: (data: Membre[]) => {
        console.log('Membres reçus:', data);
        this.membres.set(data);
        this.isLoading.set(false);
      },
      error: (error) => {
        console.error('Erreur lors du chargement des membres:', error);
        this.errorMessage.set(this.lang.t('adm.membres.err_load'));
        this.isLoading.set(false);
      }
    });
  }

  protected openForm(membre?: Membre) {
    if (membre) {
      this.editingId.set(membre.id || null);
      this.formData.set({ ...membre });
    } else {
      this.editingId.set(null);
      this.formData.set({
        nom: '',
        prenom: '',
        telephone: '',
        email: '',
        statut: 'ACTIF'
      });
    }
    this.showForm.set(true);
  }

  protected closeForm() {
    this.showForm.set(false);
    this.editingId.set(null);
  }

  protected saveMembre() {
    const data = this.formData();

    if (!data.nom.trim() || !data.prenom.trim() || !data.telephone.trim() || !data.email.trim()) {
      this.errorMessage.set(this.lang.t('adm.membres.err_fields'));
      return;
    }

    const membreData = {
      nom: data.nom,
      prenom: data.prenom,
      telephone: data.telephone,
      email: data.email,
      statut: data.statut || 'ACTIF'
    };

    if (this.editingId()) {
      // Mise à jour
      console.log('Mise à jour du membre', this.editingId(), membreData);
      this.membreService.updateMembre(this.editingId()!, membreData).subscribe({
        next: (updatedMembre) => {
          console.log('Membre mis à jour:', updatedMembre);
          this.loadMembres();
          this.closeForm();
          this.errorMessage.set('');
        },
        error: (error) => {
          console.error('Erreur lors de la mise à jour:', error);
          this.errorMessage.set(this.lang.t('adm.membres.err_create') + (error.error?.message ? ': ' + error.error.message : ''));
        }
      });
    } else {
      // Création
      console.log('Création d\'un nouveau membre:', membreData);
      this.membreService.createMembre(membreData).subscribe({
        next: (newMembre) => {
          console.log('Membre créé:', newMembre);
          this.membres.update(membres => [...membres, newMembre]);
          this.closeForm();
          this.errorMessage.set('');
        },
        error: (error) => {
          console.error('Erreur lors de la création:', error);
          this.errorMessage.set(this.lang.t('adm.membres.err_create') + (error.error?.message ? ': ' + error.error.message : ''));
        }
      });
    }
  }

  protected deleteMembre(id: number) {
    if (confirm(this.lang.t('adm.membres.confirm_delete'))) {
      this.membreService.deleteMembre(id).subscribe({
        next: () => {
          this.loadMembres();
        },
        error: (error) => {
          console.error('Erreur lors de la suppression:', error);
          this.errorMessage.set(this.lang.t('adm.membres.err_delete'));
        }
      });
    }
  }

  protected updateFormField(field: string, value: any) {
    const current = this.formData();
    this.formData.set({ ...current, [field]: value });
  }

  protected getStatutClass(statut: string): string {
    switch (statut) {
      case 'ACTIF':
        return 'statut-actif';
      case 'INACTIF':
        return 'statut-inactif';
      case 'SUSPENDU':
        return 'statut-suspendu';
      default:
        return '';
    }
  }
}
