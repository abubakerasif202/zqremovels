function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
}

export function normaliseAreaText(value) {
  return String(value ?? '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

export function matchesArea(text, query) {
  const haystack = normaliseAreaText(text);
  const terms = normaliseAreaText(query).split(' ').filter(Boolean);
  // A nonblank input made entirely of punctuation is not a suburb name.
  return terms.length ? terms.every((term) => haystack.includes(term)) : !String(query ?? '').trim();
}

export function render({ locations }) {
  const groups = new Map();
  for (const { label, href, region } of locations) {
    if (typeof href !== 'string' || !/^\/[a-z0-9][a-z0-9-]*(?:\/[a-z0-9][a-z0-9-]*)*\/$/.test(href)) {
      throw new TypeError('Area finder requires a canonical internal route.');
    }
    const group = region || 'Regional guides';
    if (!groups.has(group)) groups.set(group, []);
    groups.get(group).push(`<li><a href="${href}">${escapeHtml(label)}</a></li>`);
  }
  const links = Array.from(groups, ([name, entries]) => `<section data-area-group>
    <h3>${escapeHtml(name)}</h3><ul class="planning-area-links">${entries.join('')}</ul>
  </section>`).join('');
  return `<h2>Adelaide service-area finder</h2>
  <p>Look up a suburb or broader region to read location-specific moving advice. These are published guides, not a coverage or availability check.</p>
  <div data-area-filter hidden>
    <label for="area-finder-search">Suburb or region</label>
    <input id="area-finder-search" type="search" autocomplete="off" maxlength="80" placeholder="e.g. Salisbury">
    <button class="button button-secondary" type="button" data-clear-area>Clear search</button>
    <p role="status" data-area-status></p>
  </div>
  <div data-area-links>${links}</div>
  <p>Can’t find your suburb or want to check a date? <a href="/contact-us/#quote-form">Ask about your move</a>.</p>`;
}

export function init(root) {
  const filter = root.querySelector('[data-area-filter]');
  const input = filter.querySelector('input');
  const status = filter.querySelector('[data-area-status]');
  const list = root.querySelector('[data-area-links]');
  const groups = Array.from(list.querySelectorAll('[data-area-group]'), (group) => ({
    group,
    entries: Array.from(group.querySelectorAll('li'), (entry) => ({
      entry, name: `${entry.textContent} ${group.querySelector('h3').textContent}`,
    })),
  }));

  function update() {
    let count = 0;
    for (const { group, entries } of groups) {
      let matches = 0;
      for (const { entry, name } of entries) {
        const show = matchesArea(name, input.value);
        entry.hidden = !show;
        if (show) matches++;
      }
      group.hidden = matches === 0;
      count += matches;
    }
    list.hidden = count === 0;
    status.textContent = count ? `${count} area guide${count === 1 ? '' : 's'}`
      : 'No matching guide. Try a nearby suburb or contact us to check.';
  }

  input.addEventListener('input', update);
  filter.querySelector('[data-clear-area]').addEventListener('click', () => {
    input.value = '';
    update();
    input.focus();
  });
  update();
  filter.hidden = false;
}
