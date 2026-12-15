import {thesisLabels, defenseDate, formatDefenseDate, thesisOrder} from './thesis-details.js';
import {compareDoctorants, slug, normalize, escapeHTML, loadPeople} from './personnes.js';
function thesisSupervisors(thesis) {
  const groups = [
    [thesis.cotutelle ? thesisLabels.cotutelle : thesisLabels.director, thesis.directors],
    [thesisLabels.coSupervisor, thesis.coSupervisors],
    [thesisLabels.coDirector, thesis.coDirectors]
  ].filter(([, people]) => people?.length);
  const source = /^https:\/\//.test(thesis.sourceUrl || '')
    ? `<a class="text-link" href="${escapeHTML(thesis.sourceUrl)}" target="_blank" rel="noopener noreferrer">${thesisLabels.source} ↗</a>` : '';
  const dateEvidence = (thesis.defenseDateEvidence || []).concat(
    thesis.defenseDateSourceUrl && thesis.defenseDate
      ? [{date: thesis.defenseDate, url: thesis.defenseDateSourceUrl}] : []
  );
  const dateSources = dateEvidence.filter(({url}) => url?.startsWith('https://')).map(({date, url}) =>
    `<a class="text-link" href="${escapeHTML(url)}" target="_blank" rel="noopener noreferrer">${thesisLabels.source} · ${escapeHTML(formatDefenseDate(date))} ↗</a>`
  ).join(' · ');
  const sources = [source, dateSources].filter(Boolean).join(' · ');
  if (!groups.length) return sources;
  return `<dl class="thesis-supervisors">${groups.map(([label, people]) => {
    const names = people.map(person => {
      const name = escapeHTML(person.name);
      const link = person.memberId ? `<a href="membre.html?id=${encodeURIComponent(person.memberId)}">${name}</a>` : name;
      return link + (person.institution ? ` (${escapeHTML(person.institution)})` : '');
    }).join(' · ');
    return `<dt>${label}</dt><dd>${names}</dd>`;
  }).join('')}</dl>${sources}`;
}
(async()=>{const host=document.querySelector('[data-research-directory]');if(!host)return;const kind=host.dataset.researchDirectory,search=document.querySelector('#research-search'),year=document.querySelector('#research-year'),type=document.querySelector('#research-type'),results=document.querySelector('#research-results'),count=document.querySelector('#research-count'),pages=document.querySelector('#research-pages');const parameters=new URLSearchParams(location.search);let data=[],page=1;try{if(kind==='doctorants'){data=(await loadPeople()).filter(person=>person.statut==='doctorant').sort(compareDoctorants)}else{const response=await fetch(kind+'.json');if(!response.ok)throw Error();data=(await response.json()).sort(thesisOrder)}[...new Set(data.map(x=>x.year))].sort((a,b)=>b-a).forEach(y=>year.add(new Option(y,y)));search.value=parameters.get('q')||'';if(kind==='doctorants'){const selected=parameters.get('annee');if([...year.options].some(option=>option.value===selected))year.value=selected}render()}catch(e){count.textContent='Le chargement a échoué. Veuillez actualiser la page.'}function render(){
  if(kind==='doctorants'){
    const url=new URL(location.href);
    if(search.value.trim())url.searchParams.set('q',search.value.trim());
    else url.searchParams.delete('q');
    if(year.value!=='all')url.searchParams.set('annee',year.value);
    else url.searchParams.delete('annee');
    history.replaceState(null,'',url);
  }
  const q=normalize(search.value.trim());const list=data.filter(x=>normalize(x.name+' '+(x.thesisTitle||x.title||'')+' '+(x.supervision||'')+' '+[...(x.directors||[]),...(x.coDirectors||[]),...(x.coSupervisors||[])].map(person=>person.name).join(' ')).includes(q)&&(year.value==='all'||String(x.year)===year.value)&&(!type||type.value==='all'||x.type===type.value));const total=Math.ceil(list.length/12);page=Math.min(page,total||1);count.textContent=list.length+' résultat'+(list.length===1?'':'s');results.innerHTML=list.slice((page-1)*12,page*12).map(x=>`<article class="research-record"><div class="research-badge">${escapeHTML(defenseDate(x))}${x.type?' · '+escapeHTML(x.degree || x.type):''}</div><div class="lrit-record-heading">${x.photo?`<img src="${escapeHTML(x.photo)}" alt="" width="48" height="48" loading="lazy">`:''}<h2>${kind==='doctorants'?`<a href="membre.html?id=doctorant-${slug(x.name)}">${escapeHTML(x.name)}</a>`:escapeHTML(x.name)}</h2></div>${(x.thesisTitle||x.title)?`<p>${escapeHTML(x.thesisTitle||x.title)}</p>`:'<p class="research-muted">Inscription en '+x.year+'</p>'+(x.supervision?'<p class="supervision"><strong>Encadrement</strong><br>'+escapeHTML(x.supervision)+'</p>':'')}${thesisSupervisors(x)}</article>`).join('')||'<p>Aucun résultat pour ces critères.</p>';pages.innerHTML=total>1?`<button class="button secondary" ${page===1?'disabled':''} data-step="-1">← Précédent</button><span>Page ${page} sur ${total}</span><button class="button secondary" ${page===total?'disabled':''} data-step="1">Suivant →</button>`:'';pages.querySelectorAll('button').forEach(b=>b.onclick=()=>{page+=Number(b.dataset.step);render();document.querySelector('.directory-section').scrollIntoView({behavior:'smooth'})})}search.addEventListener('input',()=>{page=1;render()});[year,type].filter(Boolean).forEach(el=>el.addEventListener('change',()=>{page=1;render()}));document.querySelector('#research-reset').onclick=()=>{search.value='';year.value='all';if(type)type.value='all';page=1;render()}})();
