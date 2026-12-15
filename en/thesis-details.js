const english = document.documentElement.lang === 'en';

export const thesisLabels = english
  ? {director: 'Thesis supervision', coDirector: 'Co-supervision', cotutelle: 'Joint doctoral supervision', coSupervisor: 'Research co-supervision', source: 'View source',
    defended: 'Supervised doctoral theses', empty: 'No supervised doctoral theses listed.',
    unavailable: 'The list of defended theses could not be loaded.'}
  : {director: 'Direction de thèse', coDirector: 'Codirection ou coencadrement', cotutelle: 'Direction en cotutelle', coSupervisor: 'Co-encadrement', source: 'Consulter la source',
    defended: 'Thèses soutenues encadrées', empty: 'Aucune thèse soutenue encadrée n’est répertoriée.',
    unavailable: 'La liste des thèses soutenues n’a pas pu être chargée.'};

export function formatDefenseDate(date) {
  return new Intl.DateTimeFormat(english ? 'en-GB' : 'fr-FR', {
    dateStyle: 'long', timeZone: 'UTC'
  }).format(new Date(date));
}

export function defenseDate(thesis) {
  const evidence = thesis.defenseDateEvidence || [];
  if (thesis.defenseDateStatus === 'announced' && evidence.length) {
    const date = formatDefenseDate(evidence[0].date);
    return english ? `Announced date: ${date}` : `Date annoncée : ${date}`;
  }
  if (thesis.defenseDateStatus === 'disputed') {
    return english ? `${thesis.year} · Conflicting dates` : `${thesis.year} · Dates divergentes`;
  }
  return thesis.defenseDate ? formatDefenseDate(thesis.defenseDate) : String(thesis.year);
}

export function thesisOrder(a, b) {
  return (b.defenseDate || String(b.year)).localeCompare(a.defenseDate || String(a.year));
}
