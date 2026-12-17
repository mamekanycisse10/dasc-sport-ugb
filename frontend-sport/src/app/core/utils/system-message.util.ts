export type TranslateFn = (key: string) => string;

export function formatSystemMessageContent(content: string, t: TranslateFn): string {
  if (!content) return content;
  const normalized = String(content).trim().replace(/\s+/g, ' ');
  if (!normalized) return content;

  const apos = "['\u2019]";
  const quote = '["\u00AB\u00BB\u201C\u201D]';
  const anyQuote = '["\u00AB\u00BB\u201C\u201D\u2018\u2019\u0027]';

  // 1. Subject (FR/EN)
  const subjectMatch = normalized.match(
    new RegExp(`^(?:R[ée]servation d${apos}espace|Space reservation)\\s*[—–\\-:]\\s*(.+)$`, 'i')
  );
  if (subjectMatch) {
    const name = subjectMatch[1].trim();
    const subj = t('msg.sys.res_subject');
    if (subj && subj !== 'msg.sys.res_subject') return subj + name;
    return t('messages.sys_reserv_subject') + name;
  }

  // 2. Request FR / EN
  const requestFrMatch = normalized.match(
    new RegExp(`^Demande de r[ée]servation(?: d${apos}espace)? pour\\s+(.+?),\\s*du\\s+(.+?)\\s+au\\s+(.+?)\\.?$`, 'i')
  );
  const requestEnMatch = normalized.match(
    /^Space reservation request for\s+(.+?),\s*from\s+(.+?)\s*to\s+(.+?)\.?$/i
  );
  const reqMatch = requestFrMatch || requestEnMatch;
  if (reqMatch) {
    const space = reqMatch[1].trim();
    const start = reqMatch[2].trim();
    const end = reqMatch[3].trim();
    const tpl = t('msg.sys.res_request');
    if (tpl && tpl !== 'msg.sys.res_request') {
      return tpl.replace('{space}', space).replace('{start}', start).replace('{end}', end);
    }
    return (
      t('messages.sys_reserv_for') +
      space +
      t('messages.sys_reserv_from') +
      start +
      t('messages.sys_reserv_to') +
      end +
      '.'
    );
  }

  // Helper pour extraire le nom entre guillemets (ex: "Salle d'honneur" ou « Salle A »)
  const quotedName = `${quote}(.+?)${quote}`;

  // 3. Approval FR / EN (strict)
  const approvedFrMatch = normalized.match(
    new RegExp(
      `^Bonne nouvelle\\s*!\\s*Votre r[ée]servation\\s*${quotedName}\\s*a [ée]t[ée] valid[ée]e par l${apos}administration\\.\\s*Vous pouvez profiter de l${apos}espace r[ée]serv[ée] aux horaires convenus\\.?$`,
      'i'
    )
  );
  if (approvedFrMatch) {
    return t('msg.sys.res_approved').replace('{name}', approvedFrMatch[1].trim());
  }

  const approvedEnMatch = normalized.match(
    new RegExp(
      `^Good news\\s*!\\s*Your reservation\\s*${quotedName}\\s*has been approved by the administration\\.\\s*You can enjoy the reserved space during the agreed hours\\.?$`,
      'i'
    )
  );
  if (approvedEnMatch) {
    return t('msg.sys.res_approved').replace('{name}', approvedEnMatch[1].trim());
  }

  // 4. Refusal FR / EN (strict)
  const refusedFrMatch = normalized.match(
    new RegExp(
      `^Votre r[ée]servation\\s*${quotedName}\\s*a [ée]t[ée] refus[ée]e par l${apos}administration\\.\\s*Contactez-nous pour plus d${apos}informations\\.?$`,
      'i'
    )
  );
  if (refusedFrMatch) {
    return t('msg.sys.res_refused').replace('{name}', refusedFrMatch[1].trim());
  }

  const refusedEnMatch = normalized.match(
    new RegExp(
      `^Your reservation\\s*${quotedName}\\s*has been declined by the administration\\.\\s*Please contact us for more information\\.?$`,
      'i'
    )
  );
  if (refusedEnMatch) {
    return t('msg.sys.res_refused').replace('{name}', refusedEnMatch[1].trim());
  }

  // 5. Fallbacks lâches
  const looseApprovedFr = normalized.match(
    new RegExp(`^Bonne nouvelle[\\s\\S]*r[ée]servation\\s*${anyQuote}(.+?)${anyQuote}[\\s\\S]*valid[ée]e`, 'i')
  );
  if (looseApprovedFr) {
    return t('msg.sys.res_approved').replace('{name}', looseApprovedFr[1].trim());
  }

  const looseApprovedEn = normalized.match(
    new RegExp(`^Good news[\\s\\S]*reservation\\s*${anyQuote}(.+?)${anyQuote}[\\s\\S]*approved`, 'i')
  );
  if (looseApprovedEn) {
    return t('msg.sys.res_approved').replace('{name}', looseApprovedEn[1].trim());
  }

  const looseRefusedFr = normalized.match(
    new RegExp(`^Votre r[ée]servation\\s*${anyQuote}(.+?)${anyQuote}[\\s\\S]*refus[ée]e`, 'i')
  );
  if (looseRefusedFr) {
    return t('msg.sys.res_refused').replace('{name}', looseRefusedFr[1].trim());
  }

  const looseRefusedEn = normalized.match(
    new RegExp(`^Your reservation\\s*${anyQuote}(.+?)${anyQuote}[\\s\\S]*declined`, 'i')
  );
  if (looseRefusedEn) {
    return t('msg.sys.res_refused').replace('{name}', looseRefusedEn[1].trim());
  }

  return content;
}
