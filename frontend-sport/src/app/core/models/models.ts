// ===== AUTH MODELS =====
export interface AuthResponse {
  token: string;
  email: string;
  role: string;
  nom: string;
  prenom: string;
  userId: number;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  nom: string;
  prenom: string;
  email: string;
  telephone: string;
  sexe: string;
  typePratiquant: string;
  password: string;
  // Champs académiques (uniquement pour ETUDIANT)
  matricule?: string;
  faculte?: string;
  departement?: string;
  niveau?: string;
}

// ===== ETUDIANT =====
export interface Etudiant {
  id?: number;
  photo?: string;
  matricule?: string;
  nom: string;
  prenom: string;
  email: string;
  telephone?: string;
  faculte?: string;
  departement?: string;
  niveau?: string;
  sexe?: string;
  statut?: string;
  dateInscription?: string;
  password?: string;
  typePratiquant?: string;
}

// ===== COACH =====
export interface Coach {
  id?: number;
  photo?: string;
  nom: string;
  prenom: string;
  specialite?: string;
  experience?: string;
  email?: string;
  telephone?: string;
  statut?: string;
  publie?: boolean;
}

// ===== ACTIVITE =====
export interface Activite {
  id?: number;
  photo?: string;
  nom: string;
  description?: string;
  coach?: Coach;
  coachId?: number;
  coachNom?: string;
  salle?: string;
  horaire?: string;
  duree?: number;
  maxPersonnes?: number;
  placesDisponibles?: number;
  prix?: number;
  niveau?: string;
  statut?: string;
  publie?: boolean;
  createdAt?: string;
}

// ===== RESERVATION =====
export interface Reservation {
  id?: number;
  etudiant?: Etudiant;
  etudiantId?: number;
  etudiantNom?: string;
  etudiantPrenom?: string;
  activite?: Activite;
  activiteId?: number;
  activiteNom?: string;
  activiteSalle?: string;
  dateReservation?: string;
  statut?: string;
  notes?: string;
  commentaire?: string;
  organisation?: string;
  typeEspace?: string;
  dateDebut?: string;
  dateFin?: string;
}

// ===== PAIEMENT =====
export interface Paiement {
  id?: number;
  reservation?: Reservation;
  reservationId?: number;
  etudiantId?: number;
  etudiantNom?: string;
  etudiantPrenom?: string;
  activiteId?: number;
  activiteNom?: string;
  typePaiement?: string;
  moisConcerne?: string;
  dateLimite?: string;
  montant?: number;
  modePaiement?: string;
  statut?: string;
  datePaiement?: string;
  reference?: string;
  preuvePath?: string;
  commentaire?: string;
  motifRefus?: string;
  createdAt?: string;
}

// ===== QR CODE WAVE (un par montant, même numéro Wave pour tous) =====
export interface QrCodeWave {
  id?: number;
  montant?: number;
  image?: string;
  updatedAt?: string;
}

export interface WaveConfig {
  id?: number;
  numeroWave?: string;
  beneficiaire?: string;
  updatedAt?: string;
}

// ===== MESSAGE =====
export interface Message {
  id?: number;
  etudiantId?: number;
  nomExpediteur?: string;
  emailExpediteur?: string;
  matricule?: string;
  sujet: string;
  contenu: string;
  reponse?: string;
  lu?: boolean;
  luParEtudiant?: boolean;
  dateEnvoi?: string;
  dateReponse?: string;
}

// ===== ANNONCE =====
export interface Annonce {
  id?: number;
  titre: string;
  contenu: string;
  type?: string;
  actif?: boolean;
  dateCreation?: string;
  datePublication?: string;
  dateExpiration?: string;
  dateProgrammee?: string;
}

// ===== HISTORIQUE =====
export interface Historique {
  id?: number;
  utilisateur?: string;
  utilisateurEmail?: string;
  action?: string;
  entite?: string;
  entiteId?: number;
  details?: string;
  dateAction?: string;
}

// ===== INSCRIPTION ACTIVITE =====
export interface InscriptionActivite {
  id?: number;
  etudiantId?: number;
  etudiantNom?: string;
  etudiantPrenom?: string;
  etudiantEmail?: string;
  etudiantPhoto?: string;
  etudiantFaculte?: string;
  etudiantMatricule?: string;
  etudiantTypePratiquant?: string; // ETUDIANT | ENSEIGNANT | PERSONNEL_ADMINISTRATIF | EXTERNE
  activiteId?: number;
  activiteNom?: string;
  activitePrix?: number;
  statut?: string;
  createdAt?: string;
}

// ===== TEMOIGNAGE =====
export interface Temoignage {
  id?: number;
  utilisateurId?: number;
  nom: string;
  prenom: string;
  activite?: string;
  note: number;
  commentaire: string;
  statut?: string;
  dateCreation?: string;
}

// ===== EVENEMENT CULTUREL =====
export interface EvenementCulturel {
  id?: number;
  titre: string;
  description?: string;
  categorie?: string;
  imageUrl?: string;
  date?: string;
  heureDebut?: string;
  heureFin?: string;
  lieu?: string;
  organisateur?: string;
  prix?: number;
  maxPlaces?: number;
  placesDisponibles?: number;
  inscriptionRequise?: boolean;
  publie?: boolean;
  createdAt?: string;
}

// ===== INSCRIPTION CULTURELLE =====
export interface InscriptionCulturelle {
  id?: number;
  etudiantId?: number;
  etudiantNom?: string;
  etudiantPrenom?: string;
  etudiantEmail?: string;
  etudiantPhoto?: string;
  evenementId?: number;
  evenementTitre?: string;
  evenementCategorie?: string;
  evenementDate?: string;
  nbPlaces?: number;
  statut?: string;
  createdAt?: string;
}

// ===== MENSUALITES =====
export interface MoisStatut {
  mois: number;            // 1-12
  annee: number;
  moisConcerne: string;   // "2026-08"
  paiementId?: number;
  statut: 'PAYE' | 'EN_ATTENTE' | 'FUTUR';
  montant?: number;
  datePaiement?: string;
  modePaiement?: string;
  reference?: string;
  dateLimite?: string;
  dateDepassee: boolean;
}

export interface MensualiteSuivi {
  etudiantId: number;
  etudiantNom: string;
  etudiantPrenom: string;
  etudiantEmail: string;
  etudiantPhoto?: string;
  moisStatuts: MoisStatut[];
}

export interface MensualiteStats {
  moisConcerne: string;
  totalMembres: number;
  payesCount: number;
  impayesCount: number;
  futurCount: number;
  montantEncaisse: number;
  montantRestant: number;
  tauxPaiement: number;
}

export interface EnregistrerPaiement {
  etudiantId: number;
  moisConcerne: string;
  montant: number;
  modePaiement: string;
  reference?: string;
  commentaire?: string;
}

export interface PaiementScanInfo {
  moisConcerne: string;
  mois: number;
  annee: number;
  montant?: number;
  statut: 'PAYE' | 'EN_ATTENTE' | 'FUTUR' | 'NON_GENERE';
  paiementId?: number;
  dateLimite?: string;
  reference?: string;
  etudiantNom: string;
  etudiantPrenom: string;
  etudiantEmail: string;
  qrCodeWaveImage?: string;
  numeroWave?: string;
  beneficiaire?: string;
}

export interface MesMensualiteItem {
  moisConcerne: string;        // "2026-08"
  mois: number;
  annee: number;
  montant?: number;
  statut: 'PAYE' | 'EN_ATTENTE' | 'FUTUR';
  paiementId?: number;
  dateLimite?: string;         // ISO "2026-08-31T23:59:59"
  reference?: string;
  etudiantNom?: string;
  etudiantPrenom?: string;
  etudiantEmail?: string;
  qrCodeWaveImage?: string;
  numeroWave?: string;
  beneficiaire?: string;
}

export interface MesMensualites {
  etudiantNom: string;
  etudiantPrenom: string;
  etudiantEmail: string;
  annee: number;
  numeroWave?: string;
  beneficiaire?: string;
  mensualites: MesMensualiteItem[];
}

export interface ConfirmerPaiementScan {
  moisConcerne: string;
  montant?: number;
  reference: string;
  commentaire?: string;
  modePaiement?: string;
}

// ===== CARTE MEMBRE =====
export interface CarteMembre {
  id?: number;
  numeroMembre: string;
  type: 'ETUDIANT' | 'AUTRE';
  typePratiquant?: string;
  nom: string;
  prenom: string;
  email?: string;
  telephone?: string;
  photo?: string;
  matricule?: string;
  faculte?: string;
  departement?: string;
  niveau?: string;
  sexe?: string;             // 'M' | 'F' — détermine la couleur de la carte
  statut?: string;
  validite: 'ACTIVE' | 'EXPIREE' | 'INACTIVE';
  dateInscription?: string;
  activitePrincipale?: string;
  derniereMensualite?: string;
  derniereMensualiteStatut?: string;
  qrCodeToken?: string;      // UUID persistant
  qrCodeImage?: string;
}

// ===== DASHBOARD STATS =====
export interface DashboardStats {
  totalEtudiants: number;
  etudiantsActifs: number;
  totalActivites: number;
  totalReservations: number;
  reservationsEnAttente: number;
  totalMessages: number;
  messagesNonLus: number;
  totalAnnonces: number;
  revenusTotal: number;
  totalCoachs: number;
}
