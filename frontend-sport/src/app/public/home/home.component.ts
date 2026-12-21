import { Component, inject, signal, OnInit, OnDestroy } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgFor, NgIf, NgClass, SlicePipe, DatePipe, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NavbarComponent } from '../navbar/navbar.component';
import { CoachService } from '../../core/services/coach.service';
import { AnnonceService } from '../../core/services/annonce.service';
import { TemoignageService } from '../../core/services/temoignage.service';
import { EvenementCulturelService } from '../../core/services/evenement-culturel.service';
import { MessageService } from '../../core/services/message.service';
import { ToastService } from '../../core/services/toast.service';
import { AuthService } from '../../core/services/auth.service';
import { LanguageService } from '../../core/services/language.service';
import { Coach, Annonce, Temoignage, EvenementCulturel } from '../../core/models/models';
import { IconComponent } from '../../shared/ui/icon/icon.component';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [RouterLink, NgFor, NgIf, NgClass, SlicePipe, DatePipe, DecimalPipe, FormsModule, NavbarComponent, IconComponent],
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.css']
})
export class HomeComponent implements OnInit, OnDestroy {
  private coachService = inject(CoachService);
  private annonceService = inject(AnnonceService);
  private temoignageService = inject(TemoignageService);
  private evenementCulturelService = inject(EvenementCulturelService);
  private messageService = inject(MessageService);
  private toastService = inject(ToastService);
  authService = inject(AuthService);
  lang = inject(LanguageService);

  coachs = signal<Coach[]>([]);
  annonces = signal<Annonce[]>([]);
  temoignages = signal<Temoignage[]>([]);
  evenementsCulturels = signal<EvenementCulturel[]>([]);
  loading = signal(true);

  // Formulaire témoignage
  showTemoignageModal = signal(false);
  sendingTemoignage = signal(false);
  temoignageSuccess = signal(false);
  temoignageForm = { activite: '', note: 0, commentaire: '' };
  hoverNote = signal(0);

  // Slider
  currentSlide = 0;
  private sliderInterval: any;

  slides = [
    {
      id: 1,
      image: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=1920&q=80',
      overlay: 'linear-gradient(135deg, rgba(11,37,69,0.88) 0%, rgba(19,64,116,0.90) 100%)',
      titleKey: 'home.hero1.title',
      subtitleKey: 'home.hero1.sub'
    },
    {
      id: 2,
      image: 'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=1920&q=80',
      overlay: 'linear-gradient(135deg, rgba(16,52,95,0.86) 0%, rgba(11,37,69,0.92) 100%)',
      titleKey: 'home.hero2.title',
      subtitleKey: 'home.hero2.sub'
    },
    {
      id: 3,
      image: 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=1920&q=80',
      overlay: 'linear-gradient(135deg, rgba(11,37,69,0.84) 0%, rgba(140,102,20,0.45) 100%)',
      titleKey: 'home.hero3.title',
      subtitleKey: 'home.hero3.sub'
    },
    {
      id: 4,
      image: 'https://images.unsplash.com/photo-1540497077202-7c8a3999166f?w=1920&q=80',
      overlay: 'linear-gradient(135deg, rgba(19,64,116,0.86) 0%, rgba(11,37,69,0.94) 100%)',
      titleKey: 'home.hero4.title',
      subtitleKey: 'home.hero4.sub'
    }
  ];

  contactForm = {
    nom: '',
    email: '',
    sujet: '',
    contenu: ''
  };
  sendingContact = signal(false);

  ngOnInit(): void {
    this.loadData();
    this.startSlider();
    // Pré-remplir le formulaire si l'utilisateur est connecté
    const user = this.authService.currentUser();
    if (user) {
      this.contactForm.nom = ((user.prenom || '') + ' ' + (user.nom || '')).trim();
      this.contactForm.email = user.email || '';
    }
  }

  ngOnDestroy(): void {
    clearInterval(this.sliderInterval);
  }

  startSlider(): void {
    this.sliderInterval = setInterval(() => this.nextSlide(), 5000);
  }

  nextSlide(): void {
    this.currentSlide = (this.currentSlide + 1) % this.slides.length;
  }

  prevSlide(): void {
    this.currentSlide = (this.currentSlide - 1 + this.slides.length) % this.slides.length;
  }

  goToSlide(index: number): void {
    this.currentSlide = index;
    clearInterval(this.sliderInterval);
    this.startSlider();
  }

  loadData(): void {
    this.coachService.findAll().subscribe({
      next: data => this.coachs.set(data.slice(0, 4)),
      error: () => {}
    });

    this.annonceService.findActives().subscribe({
      next: data => {
        this.annonces.set(data.slice(0, 3));
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });

    this.temoignageService.findPublies().subscribe({
      next: data => this.temoignages.set(data),
      error: () => {}
    });

    this.evenementCulturelService.findPublies().subscribe({
      next: data => {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const futurs = data.filter(e => {
          if (!e.date) return true;
          // e.date est un LocalDate ISO (yyyy-MM-dd). On compare en date locale
          // (pas en UTC) pour ne pas exclure un evenement prevu aujourd'hui.
          const d = new Date(e.date + 'T00:00:00');
          return !isNaN(d.getTime()) && d >= today;
        });
        this.evenementsCulturels.set(futurs.slice(0, 3));
      },
      error: () => {}
    });
  }

  openTemoignageModal(): void {
    this.temoignageForm = { activite: '', note: 0, commentaire: '' };
    this.temoignageSuccess.set(false);
    this.showTemoignageModal.set(true);
  }

  closeTemoignageModal(): void {
    this.showTemoignageModal.set(false);
  }

  setNote(n: number): void {
    this.temoignageForm.note = n;
  }

  submitTemoignage(): void {
    if (!this.temoignageForm.commentaire.trim()) {
      this.toastService.warning(this.lang.t('home.testimonials.toast_req_comment'));
      return;
    }
    if (!this.temoignageForm.note) {
      this.toastService.warning(this.lang.t('home.testimonials.toast_req_note'));
      return;
    }
    const user = this.authService.currentUser();
    if (!user) return;
    this.sendingTemoignage.set(true);
    this.temoignageService.create({
      nom: user.nom || '',
      prenom: user.prenom || '',
      activite: this.temoignageForm.activite,
      note: this.temoignageForm.note,
      commentaire: this.temoignageForm.commentaire
    }).subscribe({
      next: () => {
        this.sendingTemoignage.set(false);
        this.temoignageSuccess.set(true);
      },
      error: () => {
        this.toastService.error(this.lang.t('contact.toast_err'));
        this.sendingTemoignage.set(false);
      }
    });
  }

  getInitialsTemoignage(t: Temoignage): string {
    return `${t.prenom?.charAt(0) || ''}${t.nom?.charAt(0) || ''}`.toUpperCase();
  }

  starsArray(note: number): number[] {
    return Array.from({ length: 5 }, (_, i) => i + 1);
  }

  getCoachInitials(coach: Coach): string {
    return `${coach.prenom?.charAt(0) || ''}${coach.nom?.charAt(0) || ''}`.toUpperCase();
  }

  getAnnonceTypeClass(type: string): string {
    switch (type) {
      case 'INFO': return 'badge-info';
      case 'URGENT': return 'badge-danger';
      case 'EVENEMENT': return 'badge-success';
      default: return 'badge-gray';
    }
  }

  submitContact(): void {
    if (!this.contactForm.nom || !this.contactForm.email || !this.contactForm.sujet || !this.contactForm.contenu) {
      this.toastService.warning(this.lang.t('contact.toast_req'));
      return;
    }
    this.sendingContact.set(true);

    const onSuccess = () => {
      this.toastService.success(this.lang.t('contact.toast_success'));
      this.contactForm = { nom: '', email: '', sujet: '', contenu: '' };
      this.sendingContact.set(false);
    };
    const onError = () => {
      this.toastService.error(this.lang.t('contact.toast_err'));
      this.sendingContact.set(false);
    };

    if (this.authService.isLoggedIn()) {
      // Étudiant connecté : envoie via l'endpoint JWT pour lier automatiquement son identité
      this.messageService.send({
        sujet: this.contactForm.sujet,
        contenu: this.contactForm.contenu
      }).subscribe({ next: onSuccess, error: onError });
    } else {
      // Visiteur non connecté : envoie via l'endpoint public avec les champs du formulaire
      this.messageService.sendPublic({
        nomExpediteur: this.contactForm.nom,
        emailExpediteur: this.contactForm.email,
        sujet: this.contactForm.sujet,
        contenu: this.contactForm.contenu
      }).subscribe({ next: onSuccess, error: onError });
    }
  }

  getReserveLink(): string {
    return this.authService.isLoggedIn() ? '/espace-etudiant/reservations' : '/auth/login';
  }

  reloadPage(): void { window.location.reload(); }
}
