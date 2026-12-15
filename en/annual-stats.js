(() => {
  const section = document.querySelector('[data-annual-stats]');
  if (!section) return;
  const dataset = section.dataset.annualStats;
  const english = document.documentElement.lang === 'en';
  const format = new Intl.NumberFormat(english ? 'en' : 'fr');
  const isPublication = dataset === 'publications';

  async function render() {
    const response = await fetch(dataset + '.json');
    if (!response.ok) throw new Error('Statistics unavailable');
    const years = new Map();
    for (const record of await response.json()) {
      const year = /^\d{4}$/.test(String(record.year)) ? String(record.year) : '';
      const counts = years.get(year) ?? [0, 0, 0, 0];
      counts[0]++;
      if (isPublication) {
        if (record.eid) counts[1]++;
        if (record.type === 'article') counts[2]++;
        if (record.type === 'conference') counts[3]++;
      } else {
        counts[record.type === 'HDR' ? 2 : 1]++;
      }
      years.set(year, counts);
    }
    const body = section.querySelector('tbody');
    let highest = 1;
    for (const counts of years.values()) highest = Math.max(highest, counts[0]);
    const totals = [0, 0, 0, 0];
    const columns = isPublication ? 4 : 3;
    for (const year of [...years.keys()].sort((a, b) => Number(b) - Number(a))) {
      const counts = years.get(year);
      const row = body.insertRow();
      const label = document.createElement('th');
      label.scope = 'row';
      label.textContent = year || (english ? 'Not specified' : 'Non renseignée');
      row.append(label);
      counts.slice(0, columns).forEach((count, index) => {
        totals[index] += count;
        const cell = row.insertCell();
        cell.textContent = format.format(count);
        if (index === 0) {
          const bar = document.createElement('span');
          bar.className = 'annual-bar';
          bar.setAttribute('aria-hidden', 'true');
          bar.style.setProperty('--annual-width', (count / highest * 100) + '%');
          cell.prepend(bar);
        }
      });
    }
    const footer = section.querySelector('tfoot tr');
    for (const count of totals.slice(0, columns)) footer.insertCell().textContent = format.format(count);
  }

  render().catch(() => {
    section.querySelector('.annual-unavailable').hidden = false;
  });
})();
