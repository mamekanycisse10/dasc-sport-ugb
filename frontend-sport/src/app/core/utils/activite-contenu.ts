// Photo de présentation déduite du nom de l'activité (mots-clés), même logique que getActivityIcon / getCouleurActivite.

interface CategoriePhoto {
  motifs: string[];
  photo: string;
}

const PHOTO_DEFAUT = 'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=1200&q=80';

const CATEGORIES: CategoriePhoto[] = [
  { motifs: ['musculation', 'fitness', 'gym'], photo: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=1200&q=80' },
  { motifs: ['football', 'foot', 'futsal'], photo: 'https://images.unsplash.com/photo-1517466787929-bc90951d0974?w=1200&q=80' },
  { motifs: ['basket'], photo: 'https://images.unsplash.com/photo-1546519638-68e109498ffc?w=1200&q=80' },
  { motifs: ['hand'], photo: 'https://images.unsplash.com/photo-1544919982-b61976f0ba43?w=1200&q=80' },
  { motifs: ['volley'], photo: 'https://images.unsplash.com/photo-1592656094267-764a45160876?w=1200&q=80' },
  { motifs: ['tennis', 'badminton'], photo: 'https://images.unsplash.com/photo-1554068865-24cecd4e34b8?w=1200&q=80' },
  { motifs: ['natation', 'piscine', 'aquatique'], photo: 'https://images.unsplash.com/photo-1530549387789-4c1017266635?w=1200&q=80' },
  { motifs: ['boxe', 'karate', 'judo', 'taekwondo', 'aikido', 'kung', 'nanbudo', 'viet', 'savate', 'arts martiaux'], photo: 'https://images.unsplash.com/photo-1517438476312-10d79c077509?w=1200&q=80' },
  { motifs: ['course', 'running', 'athl'], photo: 'https://images.unsplash.com/photo-1552674605-db6ffd4facb5?w=1200&q=80' },
  { motifs: ['danse', 'zumba'], photo: 'https://images.unsplash.com/photo-1547153760-18fc86324498?w=1200&q=80' },
  { motifs: ['yoga', 'pilates'], photo: 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=1200&q=80' },
  { motifs: ['gymnastique'], photo: 'https://images.unsplash.com/photo-1526506118085-60ce8714f8c5?w=1200&q=80' }
];

export function getPhotoActivite(nom: string): string {
  const n = (nom || '').toLowerCase();
  return CATEGORIES.find(c => c.motifs.some(m => n.includes(m)))?.photo || PHOTO_DEFAUT;
}

export function getDescriptionParDefaut(nom: string): string {
  return `${nom} est une activité proposée à la salle de sport DASC, encadrée par nos coachs, ouverte à tous les niveaux souhaitant progresser dans une ambiance conviviale et professionnelle.`;
}
