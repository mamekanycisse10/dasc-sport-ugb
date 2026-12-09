import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { DashboardComponent } from './dashboard.component';
import { DashboardService } from '../../core/services/dashboard.service';
import { ReservationService } from '../../core/services/reservation.service';
import { EtudiantService } from '../../core/services/etudiant.service';
import { DashboardStats } from '../../core/models/models';

describe('DashboardComponent', () => {
  let component: DashboardComponent;
  let fixture: ComponentFixture<DashboardComponent>;

  const mockStats: DashboardStats = {
    totalEtudiants: 250,
    etudiantsActifs: 200,
    totalActivites: 15,
    totalReservations: 80,
    reservationsEnAttente: 5,
    totalMessages: 10,
    messagesNonLus: 2,
    totalAnnonces: 3,
    revenusTotal: 0,
    totalCoachs: 12
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DashboardComponent],
      providers: [
        provideRouter([]),
        { provide: DashboardService, useValue: { getStats: () => of(mockStats) } },
        { provide: ReservationService, useValue: { findAll: () => of([]) } },
        { provide: EtudiantService, useValue: { findAll: () => of([]) } }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(DashboardComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should load dashboard stats', () => {
    const stats = component.stats();
    expect(stats).not.toBeNull();
    expect(stats?.totalEtudiants).toBe(250);
    expect(stats?.totalCoachs).toBe(12);
  });
});
