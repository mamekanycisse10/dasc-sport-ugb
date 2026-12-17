import { describe, it, expect } from 'vitest';
import { formatSystemMessageContent, TranslateFn } from './system-message.util';

describe('formatSystemMessageContent (FR/EN & cas limites)', () => {
  const dict: Record<'fr' | 'en', Record<string, string>> = {
    fr: {
      'msg.sys.res_subject': "Réservation d'espace — ",
      'msg.sys.res_request': "Demande de réservation d'espace pour {space}, du {start} au {end}.",
      'msg.sys.res_approved': "Bonne nouvelle ! Votre réservation \"{name}\" a été validée par l'administration. Vous pouvez profiter de l'espace réservé aux horaires convenus.",
      'msg.sys.res_refused': "Votre réservation \"{name}\" a été refusée par l'administration. Contactez-nous pour plus d'informations.",
      'messages.sys_reserv_subject': "Réservation d'espace — ",
      'messages.sys_reserv_for': 'Demande de réservation pour ',
      'messages.sys_reserv_from': ', du ',
      'messages.sys_reserv_to': ' au ',
    },
    en: {
      'msg.sys.res_subject': 'Space reservation — ',
      'msg.sys.res_request': 'Space reservation request for {space}, from {start} to {end}.',
      'msg.sys.res_approved': 'Good news! Your reservation "{name}" has been approved by the administration. You can enjoy the reserved space during the agreed hours.',
      'msg.sys.res_refused': 'Your reservation "{name}" has been declined by the administration. Please contact us for more information.',
      'messages.sys_reserv_subject': 'Space reservation — ',
      'messages.sys_reserv_for': 'Space reservation request for ',
      'messages.sys_reserv_from': ', from ',
      'messages.sys_reserv_to': ' to ',
    },
  };

  const tFor = (lang: 'fr' | 'en'): TranslateFn => (key) => dict[lang][key] ?? key;

  it('traduit le sujet (apostrophe droite/typographique) en FR et EN', () => {
    expect(formatSystemMessageContent("Réservation d'espace — Gymnase A", tFor('en'))).toBe('Space reservation — Gymnase A');
    expect(formatSystemMessageContent('Réservation d\u2019espace — Gymnase A', tFor('en'))).toBe('Space reservation — Gymnase A');
    expect(formatSystemMessageContent('Space reservation — Gymnase A', tFor('fr'))).toBe("Réservation d'espace — Gymnase A");
  });

  it('traduit une demande FR/EN en normalisant les espaces multiples', () => {
    expect(
      formatSystemMessageContent(
        "Demande de réservation d\u2019espace pour   Terrain Central ,  du 12/05/2026   au 14/05/2026.",
        tFor('en')
      )
    ).toBe('Space reservation request for Terrain Central, from 12/05/2026 to 14/05/2026.');
  });

  it("gère un nom contenant une apostrophe entre guillemets (approbation & refus)", () => {
    expect(
      formatSystemMessageContent(
        "Bonne nouvelle ! Votre réservation \"Salle d'honneur\" a été validée par l'administration. Vous pouvez profiter de l'espace réservé aux horaires convenus.",
        tFor('en')
      )
    ).toBe(
      "Good news! Your reservation \"Salle d'honneur\" has been approved by the administration. You can enjoy the reserved space during the agreed hours."
    );

    expect(
      formatSystemMessageContent(
        'Your reservation "Salle d\'honneur" has been declined by the administration. Please contact us for more information.',
        tFor('fr')
      )
    ).toBe(
      "Votre réservation \"Salle d'honneur\" a été refusée par l'administration. Contactez-nous pour plus d'informations."
    );
  });

  it('déclenche les fallbacks lâches si le texte diffère légèrement', () => {
    expect(
      formatSystemMessageContent('Bonne nouvelle : réservation « Court n°2 » validée par le bureau', tFor('en'))
    ).toBe(
      'Good news! Your reservation "Court n°2" has been approved by the administration. You can enjoy the reserved space during the agreed hours.'
    );
  });

  it('utilise le fallback messages.sys_reserv_* si msg.sys.* est absent', () => {
    const legacyT: TranslateFn = (key) => (key.startsWith('msg.sys.') ? key : dict.en[key] ?? key);
    expect(formatSystemMessageContent("Réservation d'espace — Salle B", legacyT)).toBe('Space reservation — Salle B');
  });

  it('laisse inchangé un message libre ou vide', () => {
    expect(formatSystemMessageContent('Bonjour, je serai en retard de 10 minutes.', tFor('en'))).toBe(
      'Bonjour, je serai en retard de 10 minutes.'
    );
    expect(formatSystemMessageContent('', tFor('en'))).toBe('');
  });
});
