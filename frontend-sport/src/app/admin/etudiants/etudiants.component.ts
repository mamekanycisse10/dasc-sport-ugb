import { Component, inject, signal, OnInit, computed } from '@angular/core';
import { NgFor, NgIf, NgClass } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { EtudiantService } from '../../core/services/etudiant.service';
import { ToastService } from '../../core/services/toast.service';
import { CarteMembreService } from '../../core/services/carte-membre.service';
import { Etudiant, CarteMembre } from '../../core/models/models';
import { LanguageService } from '../../core/services/language.service';
import { MembreCardComponent } from '../../shared/membre-card/membre-card.component';
import { environment } from '../../../environments/environment';
import { IconComponent } from '../../shared/ui/icon/icon.component';

@Component({
  selector: 'app-etudiants',
  standalone: true,
  imports: [NgFor, NgIf, NgClass, FormsModule, ReactiveFormsModule, MembreCardComponent, IconComponent],
  templateUrl: './etudiants.component.html',
  styleUrls: ['./etudiants.component.css']
})
export class EtudiantsComponent implements OnInit {
  readonly apiBase = environment.apiBase;
  private service      = inject(EtudiantService);
  private carteService = inject(CarteMembreService);
  lang = inject(LanguageService);
  private toastService = inject(ToastService);
  private fb = inject(FormBuilder);

  showCarteModal = signal(false);
  carteModalData = signal<CarteMembre | null>(null);
  loadingCarte   = signal(false);

  etudiants = signal<Etudiant[]>([]);
  loading = signal(true);
  showModal = signal(false);
  isEditing = signal(false);
  editId = signal<number | null>(null);
  submitting = signal(false);
  searchTerm = signal('');
  filterStatut = signal('');
  filterNiveau = signal('');
  page = signal(1);
  pageSize = 10;
  activeTab = signal<'etudiants' | 'autres'>('etudiants');

  niveaux = ['L1', 'L2', 'L3', 'M1', 'M2', 'Doctorat'];
  statuts = ['ACTIF', 'INACTIF', 'SUSPENDU'];
  typesNonEtudiant = [
    { value: 'ENSEIGNANT' },
    { value: 'PERSONNEL_ADMINISTRATIF' },
    { value: 'EXTERNE' }
  ];

  get sexes() {
    return [
      { value: 'M', label: this.lang.t('profil.male') },
      { value: 'F', label: this.lang.t('profil.female') }
    ];
  }

  getStatutLabel(s: string): string {
    return this.lang.t('etu.stat.' + s) || s;
  }

  form = this.fb.group({
    nom: ['', Validators.required],
    prenom: ['', Validators.required],
    promotion: [''],
    email: ['', [Validators.required, Validators.email]],
    telephone: ['', Validators.required],
    faculte: [''],
    departement: [''],
    niveau: [''],
    sexe: ['', Validators.required],
    statut: ['ACTIF'],
    typePratiquant: ['ETUDIANT'],
    password: ['']
  });

  listeEtudiants = computed(() =>
    this.etudiants().filter(e => !e.typePratiquant || e.typePratiquant === 'ETUDIANT')
  );

  listeAutres = computed(() =>
    this.etudiants().filter(e => e.typePratiquant && e.typePratiquant !== 'ETUDIANT')
  );

  filtered = computed(() => {
    const base = this.activeTab() === 'etudiants' ? this.listeEtudiants() : this.listeAutres();
    let list = base;
    const q = this.searchTerm().toLowerCase();
    if (q) list = list.filter(e =>
      (e.nom + ' ' + e.prenom + ' ' + e.email + ' ' + (e.matricule || '')).toLowerCase().includes(q)
    );
    if (this.filterStatut()) list = list.filter(e => e.statut === this.filterStatut());
    if (this.activeTab() === 'etudiants' && this.filterNiveau()) {
      list = list.filter(e => e.niveau === this.filterNiveau());
    }
    return list;
  });

  paginated = computed(() => {
    const start = (this.page() - 1) * this.pageSize;
    return this.filtered().slice(start, start + this.pageSize);
  });

  totalPages = computed(() => Math.max(1, Math.ceil(this.filtered().length / this.pageSize)));

  totalActifs = computed(() => this.etudiants().filter(e => e.statut === 'ACTIF').length);
  totalInactifs = computed(() => this.etudiants().filter(e => e.statut !== 'ACTIF').length);

  // Number of table columns depending on active tab (for colspan)
  colCount = computed(() => this.activeTab() === 'etudiants' ? 8 : 6);

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    this.service.findAll().subscribe({
      next: data => {
        this.etudiants.set(data);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  setTab(tab: 'etudiants' | 'autres'): void {
    this.activeTab.set(tab);
    this.page.set(1);
    this.searchTerm.set('');
    this.filterStatut.set('');
    this.filterNiveau.set('');
  }

  openAdd(): void {
    this.isEditing.set(false);
    this.editId.set(null);
    this.form.reset({
      statut: 'ACTIF',
      typePratiquant: this.activeTab() === 'etudiants' ? 'ETUDIANT' : 'ENSEIGNANT'
    });
    this.showModal.set(true);
  }

  openEdit(e: Etudiant): void {
    this.isEditing.set(true);
    this.editId.set(e.id!);
    this.form.patchValue({
      ...e,
      promotion: e.matricule || '',
      password: '',
      typePratiquant: e.typePratiquant || 'ETUDIANT'
    });
    this.showModal.set(true);
  }

  closeModal(): void { this.showModal.set(false); }

  voirCarte(e: Etudiant): void {
    this.loadingCarte.set(true);
    this.showCarteModal.set(true);
    this.carteModalData.set(null);
    const id = e.id!;
    this.carteService.getCarteEtudiant(id).subscribe({
      next:  c  => { this.carteModalData.set(c);  this.loadingCarte.set(false); },
      error: () => { this.loadingCarte.set(false); }
    });
  }

  fermerCarte(): void { this.showCarteModal.set(false); this.carteModalData.set(null); }

  imprimerCarte(): void { window.print(); }

  submit(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.submitting.set(true);
    const raw = this.form.value as any;
    const { promotion, ...rest } = raw;
    const data: Etudiant = { ...rest, matricule: promotion };
    const obs = this.isEditing()
      ? this.service.update(this.editId()!, data)
      : this.service.create(data);
    obs.subscribe({
      next: () => {
        this.toastService.success(this.isEditing() ? this.lang.t('adm.etu.toast_edited') : this.lang.t('adm.etu.toast_added'));
        this.closeModal();
        this.submitting.set(false);
        this.load();
      },
      error: () => { this.toastService.error(this.lang.t('adm.etu.toast_err')); this.submitting.set(false); }
    });
  }

  delete(id: number): void {
    if (!confirm(this.lang.t('adm.etu.confirm_delete'))) return;
    this.service.delete(id).subscribe({
      next: () => { this.toastService.success(this.lang.t('adm.etu.toast_deleted')); this.load(); },
      error: () => this.toastService.error(this.lang.t('adm.etu.toast_err'))
    });
  }

  getTypeIcon(type?: string): string {
    const icons: Record<string, string> = {
      ETUDIANT: '🎓',
      ENSEIGNANT: '📚',
      PERSONNEL_ADMINISTRATIF: '🏛️',
      EXTERNE: '🌍'
    };
    return icons[type || 'ETUDIANT'] || '👤';
  }

  getTypeLabel(type?: string): string {
    return this.lang.t('adm.type.' + (type || 'ETUDIANT'));
  }

  getInitials(e: Etudiant): string {
    return `${e.prenom?.charAt(0) || ''}${e.nom?.charAt(0) || ''}`.toUpperCase();
  }

  getStatutClass(statut: string): string {
    switch (statut) {
      case 'ACTIF': return 'badge-success';
      case 'INACTIF': return 'badge-gray';
      case 'SUSPENDU': return 'badge-danger';
      default: return 'badge-gray';
    }
  }

  isStudent(): boolean {
    return this.f('typePratiquant').value === 'ETUDIANT';
  }

  f(n: string) { return this.form.get(n)!; }
  goPage(p: number) { if (p >= 1 && p <= this.totalPages()) this.page.set(p); }
  pages() { return Array.from({ length: this.totalPages() }, (_, i) => i + 1); }
}
