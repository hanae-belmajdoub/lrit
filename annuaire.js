import {compareDoctorants, loadPeople, normalize, escapeHTML, profileURL} from './personnes.js';

const search = document.querySelector('#roster-search');
const status = document.querySelector('#roster-status');
const yearField = document.querySelector('#roster-year-field');
const year = document.querySelector('#roster-year');
const institution = document.querySelector('#roster-institution');
const groups = document.querySelector('#roster-groups');
const message = document.querySelector('#roster-status-message');
const reset = document.querySelector('#roster-reset');
const parameters = new URLSearchParams(location.search);
const categories = [
  {value: 'permanent', id: 'permanents', title: 'Membres permanents'},
  {value: 'associe', id: 'associes', title: 'Membres associés'},
  {value: 'doctorant', id: 'doctorants', title: 'Doctorants'}
];

function personCard(person) {
  const isDoctorant = person.statut === 'doctorant';
  const formattedName = person.directoryName || (person.nom && person.prenom
    ? person.nom.toLocaleLowerCase('fr').replace(/(^|[\s-])\p{L}/gu, letter => letter.toLocaleUpperCase('fr')) + ' ' + person.prenom
    : person.displayName || person.name);
  const title = /^dr$/i.test(person.grade || '') ? 'Dr. ' : 'Pr. ';
  const name = isDoctorant ? formattedName : title + formattedName;
  const initials = formattedName.trim().split(/\s+/).slice(0, 2)
    .map(word => word.charAt(0).toLocaleUpperCase('fr')).join('');
  const detail = isDoctorant
    ? [person.year ? 'Inscription ' + person.year : '', person.supervision ? 'Encadrement ' + person.supervision.replace(/\s+/g, ' ') : ''].filter(Boolean).join(' · ')
    : person.etablissement || '';
  const portrait = person.photo
    ? `<img class="roster-portrait" src="${escapeHTML(person.photo)}" alt="" width="56" height="56" loading="lazy" decoding="async">`
    : `<span class="roster-portrait roster-initials" aria-hidden="true">${escapeHTML(initials)}</span>`;
  const contact = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(person.email || '')
    ? `<a class="roster-email" href="mailto:${escapeHTML(person.email)}">${escapeHTML(person.email)}</a>`
    : '';
  return `<li class="roster-card">${portrait}<div><a href="${profileURL(person)}"><strong>${escapeHTML(name)}</strong></a>${detail ? `<span class="roster-affiliation">${escapeHTML(detail)}</span>` : ''}${contact}</div></li>`;
}

try {
  const people = await loadPeople();
  const institutions = [...new Set(people.map(person => person.etablissement).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b, 'fr'));
  institutions.forEach(name => institution.add(new Option(name, name)));
  const years = [...new Set(people.filter(person => person.statut === 'doctorant')
    .map(person => String(person.year ?? '')).filter(Boolean))]
    .sort((a, b) => Number.parseInt(b, 10) - Number.parseInt(a, 10));
  years.forEach(value => year.add(new Option(value, value)));
  search.value = parameters.get('q') || '';
  if (categories.some(category => category.value === parameters.get('statut'))) {
    status.value = parameters.get('statut');
  }
  if (status.value === 'doctorant' && years.includes(parameters.get('annee'))) {
    year.value = parameters.get('annee');
  }
  if (institutions.includes(parameters.get('etablissement'))) {
    institution.value = parameters.get('etablissement');
  }

  function render() {
    const showYear = status.value === 'doctorant';
    yearField.hidden = !showYear;
    year.disabled = !showYear;
    if (!showYear) year.value = 'all';
    const query = normalize(search.value.trim());
    const filtered = people.filter(person =>
      (status.value === 'all' || person.statut === status.value) &&
      (institution.value === 'all' || person.etablissement === institution.value) &&
      (year.value === 'all' || String(person.year) === year.value) &&
      normalize([person.name, person.displayName, person.email, person.etablissement, person.supervision, person.thesisTitle, person.researchAxis, person.year, ...(person.specialties || [])].join(' ')).includes(query)
    );

    groups.innerHTML = categories.map(category => {
      const rows = filtered.filter(person => person.statut === category.value);
      if (category.value === 'doctorant') rows.sort(compareDoctorants);
      const hidden = !rows.length && (query || status.value !== 'all' || institution.value !== 'all');
      return `<section id="${category.id}" class="roster-group" ${hidden ? 'hidden' : ''}>
        <h2>${category.title}</h2>
        <ul class="roster-list roster-cards">${rows.map(personCard).join('')}</ul>
      </section>`;
    }).join('');
    message.textContent = filtered.length
      ? ''
      : 'Aucun résultat. Essayez un autre nom ou réinitialisez les filtres.';

    const next = new URLSearchParams();
    if (search.value.trim()) next.set('q', search.value.trim());
    if (status.value !== 'all') next.set('statut', status.value);
    if (institution.value !== 'all') next.set('etablissement', institution.value);
    if (year.value !== 'all') next.set('annee', year.value);
    history.replaceState(null, '', location.pathname + (next.size ? '?' + next : '') + location.hash);
  }

  search.addEventListener('input', render);
  status.addEventListener('change', render);
  year.addEventListener('change', render);
  institution.addEventListener('change', render);
  reset.addEventListener('click', () => {
    search.value = '';
    status.value = 'all';
    institution.value = 'all';
    year.value = 'all';
    render();
    search.focus();
  });
  render();

  // Category links also restore a category hidden by a previous search.
  function revealCategory() {
    const target = categories.find(category => '#' + category.id === location.hash);
    if (!target) return;
    search.value = '';
    status.value = target.value === 'doctorant' ? 'doctorant' : 'all';
    institution.value = 'all';
    year.value = 'all';
    render();
    document.getElementById(target.id).scrollIntoView({block: 'start'});
  }
  window.addEventListener('hashchange', revealCategory);
  if (location.hash && !parameters.size) revealCategory();
} catch (error) {
  message.textContent = 'L’annuaire ne peut pas être chargé. Actualisez la page pour réessayer.';
}
