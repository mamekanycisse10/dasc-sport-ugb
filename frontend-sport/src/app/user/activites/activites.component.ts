import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ActiviteService, Activite } from '../../admin/shared/services/activite.service';
import { MembreService, Membre } from '../../admin/shared/services/membre.service';
import { IconComponent } from '../../shared/ui/icon/icon.component';
import { LanguageService } from '../../core/services/language.service';

@Component({
  selector: 'app-user-activites',
  standalone: true,
  imports: [CommonModule, FormsModule, IconComponent],
  templateUrl: './activites.component.html',
  styleUrl: './activites.component.css'
})
export class UserActivitesComponent implements OnInit {
  protected activites = signal<Activite[]>([]);
  protected isLoading = signal(true);
  protected errorMessage = signal('');
  protected selectedActivite = signal<Activite | null>(null);
  protected showDetailModal = signal(false);
  protected showInscriptionForm = signal(false);
  protected inscriptionFormData = signal<Membre>({
    nom: '',
    prenom: '',
    telephone: '',
    email: '',
    statut: 'ACTIF'
  });
  protected inscriptionErrorMessage = signal('');
  public lang = inject(LanguageService);

  constructor(private activiteService: ActiviteService, private router: Router, private membreService: MembreService) {}

  ngOnInit() {
    this.loadActivites();
  }

  private loadActivites() {
    this.isLoading.set(true);
    this.errorMessage.set('');

    this.activiteService.getAllActivites().subscribe({
      next: (data: Activite[]) => {
        this.activites.set(data.filter(a => a.publie === true));
        this.isLoading.set(false);
      },
      error: (error) => {
        console.error('Erreur lors du chargement des activités:', error);
        this.errorMessage.set(this.lang.t('user.activities.err_load'));
        this.isLoading.set(false);
      }
    });
  }

  protected showDetail(activite: Activite) {
    this.selectedActivite.set(activite);
    this.showDetailModal.set(true);
  }

  protected closeDetail() {
    this.showDetailModal.set(false);
    this.selectedActivite.set(null);
  }

  protected goToInscription(activite: Activite) {
    this.closeDetail();
    this.openInscriptionForm();
  }

  protected openInscriptionForm() {
    this.inscriptionFormData.set({
      nom: '',
      prenom: '',
      telephone: '',
      email: '',
      statut: 'ACTIF'
    });
    this.inscriptionErrorMessage.set('');
    this.showInscriptionForm.set(true);
  }

  protected closeInscriptionForm() {
    this.showInscriptionForm.set(false);
    this.inscriptionFormData.set({
      nom: '',
      prenom: '',
      telephone: '',
      email: '',
      statut: 'ACTIF'
    });
    this.inscriptionErrorMessage.set('');
  }

  protected saveInscription() {
    const data = this.inscriptionFormData();

    if (!data.nom.trim() || !data.prenom.trim() || !data.telephone.trim() || !data.email.trim()) {
      this.inscriptionErrorMessage.set(this.lang.t('user.activities.err_required'));
      return;
    }

    const membreData = {
      nom: data.nom,
      prenom: data.prenom,
      telephone: data.telephone,
      email: data.email,
      statut: data.statut || 'ACTIF'
    };

    this.membreService.createMembre(membreData).subscribe({
      next: (newMembre) => {
        console.log('Membre créé:', newMembre);
        this.closeInscriptionForm();
        alert(this.lang.t('user.activities.success'));
      },
      error: (error) => {
        console.error('Erreur lors de l\'inscription:', error);
        this.inscriptionErrorMessage.set('Erreur: ' + (error.error?.message || this.lang.t('user.activities.err_register')));
      }
    });
  }

  protected updateInscriptionFormField(field: string, value: any) {
    const current = this.inscriptionFormData();
    this.inscriptionFormData.set({ ...current, [field]: value });
  }
}
