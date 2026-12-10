// Palette institutionnelle UGB : couleurs sobres et cohérentes par activité (basée sur son id).
const PALETTE_ACTIVITES: string[] = [
  '#0B2545', // Bleu marine UGB
  '#C59B27', // Or académique
  '#134074', // Bleu marine clair
  '#1E40AF', // Bleu ardoise
  '#15803D', // Vert émeraude sobre
  '#881337', // Bordeaux académique
  '#334155', // Ardoise
  '#8C6614', // Or profond
  '#10345F', // Marine moyen
  '#1D4ED8', // Bleu institutionnel (accent)
  '#475569', // Gris ardoise
  '#B8891E', // Or moyen
  '#0F766E'  // Sarcelle sobre
];

export function getCouleurActivite(id: number | undefined | null): string {
  if (!id) return '#E8EEF5';
  return PALETTE_ACTIVITES[id % PALETTE_ACTIVITES.length];
}
