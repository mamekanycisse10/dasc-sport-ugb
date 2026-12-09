import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { IconComponent } from '../../shared/ui/icon/icon.component';

interface Slide {
  image: string;
  title: string;
  description: string;
}

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, IconComponent],
  templateUrl: './home.component.html',
  styleUrl: './home.component.css'
})
export class HomeComponent implements OnInit {
  slides: Slide[] = [
    {
      image: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=1200&h=600&fit=crop',
      title: 'Musculation',
      description: 'Équipements modernes pour vos séances de musculation'
    },
    {
      image: 'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=1200&h=600&fit=crop',
      title: 'Cardio',
      description: 'Améliorez votre endurance avec nos équipements cardio'
    },
    {
      image: 'https://images.unsplash.com/photo-1518611012118-696072aa579a?w=1200&h=600&fit=crop',
      title: 'Yoga & Pilates',
      description: 'Détendez-vous et renforcez votre corps'
    },
    {
      image: 'https://images.unsplash.com/photo-1599058945522-28d584b6f0ff?w=1200&h=600&fit=crop',
      title: 'CrossFit',
      description: 'Entraînements intensifs pour repousser vos limites'
    }
  ];

  currentSlide = 0;

  constructor(private router: Router) {}

  ngOnInit() {
    this.startAutoSlide();
  }

  navigateToActivites() {
    this.router.navigate(['/user/activites']);
  }

  nextSlide() {
    this.currentSlide = (this.currentSlide + 1) % this.slides.length;
  }

  prevSlide() {
    this.currentSlide = (this.currentSlide - 1 + this.slides.length) % this.slides.length;
  }

  goToSlide(index: number) {
    this.currentSlide = index;
  }

  startAutoSlide() {
    setInterval(() => {
      this.nextSlide();
    }, 5000);
  }
}
