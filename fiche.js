import {thesisLabels, defenseDate, thesisOrder} from './thesis-details.js';
import {compareDoctorants, loadPeople, labels, normalize, escapeHTML, profileURL} from './personnes.js';

const container = document.querySelector('#member-profile');
const requestedId = new URLSearchParams(location.search).get('id') || container.dataset.profileId;
const id = requestedId === 'membre-el-maliani-drssi-ahmed' ? 'membre-drissi-el-maliani-ahmed' : requestedId;
const grades = {
  PES: 'Professeur de l’enseignement supérieur',
  MCH: 'Maître de conférences habilité',
  MC: 'Maître de conférences',
  DR: 'Docteur',
  Dr: 'Docteur'
};

function supervisorKey(name) {
  return normalize(name).replace(/[^a-z0-9]/g, '');
}

const supervisorAliases = {
  elmaliani: 'drissielmaliani',
  chardal: 'cherdal',
  elhazti: 'elhaziti',
  houichime: 'houchim',
  ataalah: 'ataaallah'
};

function findSupervisor(name, people) {
  const key = supervisorKey(name);
  if (!key) return undefined;
  const resolvedKey = supervisorAliases[key] || key;
  const matches = people.filter(member => member.statut !== 'doctorant' && [
    member.nom,
    member.name,
    member.displayName
  ].some(candidate => supervisorKey(candidate) === resolvedKey));
  return matches.length === 1 ? matches[0] : undefined;
}

function externalLink(link) {
  if (!/^(?:https?:\/\/|(?:\.\.\/)?master-it\/)/i.test(link.url)) return '';
  return `<a href="${escapeHTML(link.url)}" target="_blank" rel="noopener">${escapeHTML(link.label)} ↗</a>`;
}

try {
  const people = await loadPeople();
  const person = people.find(candidate => candidate.id === id);
  if (!person) {
    document.title = 'Fiche introuvable — LRIT';
    container.innerHTML = '<h1>Fiche introuvable</h1><p>Cette adresse ne correspond à aucune fiche de l’annuaire.</p><a class="text-link" href="membres.html">Consulter l’annuaire →</a>';
  } else {
    document.title = person.displayName + ' — LRIT';
    const category = labels[person.statut];
    const group = {permanent: 'permanents', associe: 'associes', doctorant: 'doctorants'}[person.statut];
    const grade = person.gradeLabel || grades[person.grade] || person.grade || '';
    const initials = person.displayName.split(/\s+/).filter(Boolean).slice(0, 2).map(word => word[0]).join('');
    const photo = person.photo
      ? `<img class="profile-photo" src="${escapeHTML(person.photo)}" alt="Portrait de ${escapeHTML(person.displayName)}">`
      : `<div class="profile-initials" aria-hidden="true">${escapeHTML(initials)}</div>`;
    const information = [
      ['Statut', category],
      ['Grade', grade],
      ['Établissement', person.etablissement],
      ['Contact', person.email],
      ['Laboratoire', 'Laboratoire de Recherche en Informatique et Télécommunications · Faculté des Sciences de Rabat'],
      ['Année d’inscription', person.year]
    ].filter(([, value]) => value);

    const supervisionRoles = {director: 'Direction de thèse', coSupervisor: 'Co-encadrement'};
    function supervisionOf(student) {
      if (student.supervisors?.length) return student.supervisors;
      return (student.supervision || '').split('/').map(name => name.trim().replace(/\s+/g, ' '))
        .filter(Boolean).map(name => ({name, memberId: findSupervisor(name, people)?.id}));
    }
    const supervisors = supervisionOf(person).map(supervisor => {
      const match = people.find(candidate => candidate.id === supervisor.memberId);
      const name = escapeHTML(match?.displayName || supervisor.name);
      const link = match ? `<a href="${profileURL(match)}">${name}</a>` : name;
      return supervisor.role ? `${supervisionRoles[supervisor.role]} · ${link}` : link;
    }).join('<br>');

    const students = person.statut !== 'doctorant' ? people.filter(student =>
      student.statut === 'doctorant' && supervisionOf(student).some(
        supervisor => supervisor.memberId === person.id
      )
    ).sort(compareDoctorants) : [];
    const defended = person.statut === 'doctorant' ? [] : await fetch('theses.json')
      .then(response => {
        if (!response.ok) throw Error('Thesis list unavailable');
        return response.json();
      }).then(theses => theses.filter(thesis => thesis.type === 'Doctorat' &&
        [...(thesis.directors || []), ...(thesis.coDirectors || []), ...(thesis.coSupervisors || [])]
          .some(supervisor => supervisor.memberId === person.id)).sort(thesisOrder))
      .catch(() => null);
    const defendedSection = person.statut === 'doctorant' ? '' : `
      <section id="theses-soutenues"><h2>${thesisLabels.defended}</h2>
        ${defended?.length ? `<ul class="profile-students">${defended.map(thesis => {
          const roles = [
            [thesisLabels.director, thesis.directors],
            [thesisLabels.coDirector, thesis.coDirectors],
            [thesisLabels.coSupervisor, thesis.coSupervisors]
          ].flatMap(([label, supervisors]) => (supervisors || [])
            .filter(supervisor => supervisor.memberId === person.id)
            .map(() => label));
          return `<li><a href="theses.html?q=${encodeURIComponent(thesis.name)}">${escapeHTML(thesis.name)}</a>
            <span>${escapeHTML(defenseDate(thesis))} · ${escapeHTML(roles.join(' / '))}</span></li>`;
        }).join('')}</ul>` : `<p>${defended ? thesisLabels.empty : thesisLabels.unavailable}</p>`}
      </section>`;
    const thesisProject = person.thesisTitle
      ? `<section><h2>Sujet de thèse</h2><p data-original-language="true"><strong>${escapeHTML(person.thesisTitle)}</strong></p>${person.researchAxis ? `<p>Axe de recherche · <span data-original-language="true">${escapeHTML(person.researchAxis)}</span></p>` : ''}</section>`
      : '';
    const searchName = person.nom || person.name;
    const research = person.specialties?.length
      ? `<h3>Spécialités</h3><ul class="profile-topics">${person.specialties.map(topic => `<li>${escapeHTML(topic)}</li>`).join('')}</ul>`
      : '';
    const publications = person.publications?.length
      ? `<h3>${escapeHTML(person.publicationHeading || (person.statut === 'doctorant' ? 'Publications dans Scopus' : 'Publications récentes'))}</h3><div class="profile-publications">${person.publications.map(publication => `<article><small>${[publication.journal, publication.year].filter(Boolean).map(escapeHTML).join(' · ')}</small><h4>${escapeHTML(publication.title)}</h4>${publication.authors ? `<p>${escapeHTML(publication.authors)}</p>` : ''}${externalLink({label: 'Consulter la publication', url: publication.url})}</article>`).join('')}</div>`
      : person.statut === 'doctorant' ? '' : '<p>Aucune publication n’a pu être rattachée à cette fiche dans les sources disponibles.</p>';

    container.innerHTML = `
      <div class="breadcrumb"><a href="index.html">Accueil</a><span>/</span><a href="membres.html#${group}">${escapeHTML(category)}</a><span>/</span>${escapeHTML(person.displayName)}</div>
      <header class="profile-heading">${photo}<div><p class="profile-category">${escapeHTML(category)} · LRIT</p><h1>${escapeHTML(person.displayName)}</h1>${grade ? `<p class="profile-grade">${escapeHTML(grade)}</p>` : ''}<p>${escapeHTML(person.etablissement || '')}</p></div></header>
      <div class="profile-columns"><aside class="profile-identity"><h2>Informations</h2><dl>${information.map(([label, value]) => `<dt>${escapeHTML(label)}</dt><dd>${escapeHTML(value)}</dd>`).join('')}${supervisors ? `<dt>Encadrement</dt><dd>${supervisors}</dd>` : ''}</dl><a class="text-link" href="membres.html#${group}">Retour à l’annuaire →</a></aside>
      <div class="profile-content">
        ${thesisProject}
        <section><h2>Présentation</h2>${person.presentation?.length ? person.presentation.map(text => `<p${person.thesisTitle ? ' data-original-language="true"' : ''}>${escapeHTML(text)}</p>`).join('') : `<p>${escapeHTML(person.displayName)} est ${category.toLowerCase()} du LRIT${person.year ? ', avec une inscription en ' + escapeHTML(person.year) : ''}.</p>`}</section>
        <section><h2>Recherche et publications</h2>${research}<a class="button secondary" href="publications.html?q=${encodeURIComponent(searchName)}">Rechercher des références dans les publications du LRIT ↗</a>${person.links?.length ? `<h3>Profils et sites scientifiques</h3><div class="profile-scientific-links">${person.links.map(externalLink).join('')}</div>` : ''}${publications}</section>
        ${person.statut !== 'doctorant' ? `<section id="encadrement-doctoral"><h2>Encadrement doctoral</h2>
          ${students.length ? `<ul class="profile-students">${students.map(student => {
            const role = supervisionRoles[supervisionOf(student).find(supervisor => supervisor.memberId === person.id)?.role];
            return `<li><a href="${profileURL(student)}">${escapeHTML(student.name)}</a>${student.year ? `<span>Inscription ${escapeHTML(student.year)}</span>` : ''}${role ? `<span>${role}</span>` : ''}</li>`;
          }).join('')}</ul>` : '<p>Aucun encadrement doctoral renseigné dans l’annuaire.</p>'}
        </section>` : ''}
        ${defendedSection}
      </div></div>`;
  }
} catch (error) {
  container.innerHTML = '<h1>Fiche individuelle</h1><p>Le chargement a échoué. Actualisez la page pour réessayer.</p><a class="text-link" href="membres.html">Retour à l’annuaire →</a>';
}
