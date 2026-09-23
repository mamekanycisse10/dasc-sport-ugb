// Palette inspirée du planning papier de la salle : une couleur stable par activité (basée sur son id).
const PALETTE_ACTIVITES: string[] = [
  '#fbbc6b', '#9fc5e8', '#93c47d', '#4fc3e8', '#fff98a', '#ea6b6b',
  '#bdbdbd', '#bcd9ea', '#f6c9a3', '#c8e0b4', '#d0d0d0', '#d9cdf0', '#cfe2f3'
];

export function getCouleurActivite(id: number | undefined | null): string {
  if (!id) return '#ffffff';
  return PALETTE_ACTIVITES[id % PALETTE_ACTIVITES.length];
}
