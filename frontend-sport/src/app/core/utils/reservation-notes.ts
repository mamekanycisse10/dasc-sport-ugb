// Le backend ne stocke qu'un seul champ `notes` (TEXT) pour une réservation d'espace.
// On y encode plusieurs sous-champs structurés ("Clé: valeur" séparés par " | ") afin
// d'éviter une migration de schéma — ces helpers centralisent l'encodage/décodage
// pour que les pages admin et étudiant restent synchronisées sur le même format.

export interface NotesReservation {
  responsable: string;
  contact: string;
  email: string;
  typeEvenement: string;
  description: string;
}

const PREFIXES: { cle: keyof NotesReservation; prefixe: string }[] = [
  { cle: 'responsable', prefixe: 'Responsable:' },
  { cle: 'contact', prefixe: 'Contact:' },
  { cle: 'email', prefixe: 'Email:' },
  { cle: 'typeEvenement', prefixe: 'Événement:' }
];

export function parseReservationNotes(notes: string | undefined): NotesReservation {
  const result: NotesReservation = { responsable: '', contact: '', email: '', typeEvenement: '', description: '' };
  if (!notes) return result;

  const reste: string[] = [];
  for (const part of notes.split(' | ')) {
    const match = PREFIXES.find(p => part.startsWith(p.prefixe));
    if (match) {
      result[match.cle] = part.slice(match.prefixe.length).trim();
    } else if (part.trim()) {
      reste.push(part.trim());
    }
  }
  result.description = reste.join(' | ');
  return result;
}

export function splitDateHeure(iso: string | undefined): [string, string] {
  if (!iso) return ['', ''];
  const [date, heure] = iso.split('T');
  return [date || '', (heure || '').slice(0, 5)];
}

export function buildReservationNotes(v: {
  responsable: string;
  contact?: string;
  email?: string;
  typeEvenement: string;
  description?: string;
}): string {
  const segments = [`Responsable: ${v.responsable}`];
  if (v.contact) segments.push(`Contact: ${v.contact}`);
  if (v.email) segments.push(`Email: ${v.email}`);
  segments.push(`Événement: ${v.typeEvenement}`);
  if (v.description) segments.push(v.description);
  return segments.join(' | ');
}
