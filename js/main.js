import { dish } from './art.js';
import { loadData } from './data.js';
import { HOST } from './host.js';
import {
  CATEGORIES, CATEGORY, LOOKING, emptyFilters, filterCount, sgClock, matches, pickable, deal, describe,
  formatDistance, spotDistance, formatDate, normalise, shortScreen,
} from './logic.js';
import { createMapView } from './map.js';
import { memory, save, remember, skip, unskip, skippedToday } from './store.js';
import { showSpot, showWhere, showFilters } from './sheets.js';
import { createTable } from './table.js';
import { esc, icon, plural, spotRow, toast } from './ui.js';

const $ = (selector) => document.querySelector(selector);

let data;
let table;
let mapView;
let view = 'pick';
let pool = [];
let dealtFor = '';
const browse = { query: '', sort: null, shown: 0, results: [] };
const PAGE = 30;

// ---------------------------------------------------------------- shared state

function context() {
  const { filters, location, radius } = memory;
  return {
    filters, location, radius,
    // Distances are only meaningful from a point, not from a whole neighbourhood.
    origin: location && location.kind !== 'area' && !filters.bounds ? location : null,
    schedules: data.hours,
    clock: sgClock(),
  };
}

const matching = () => {
  const c = context();
  return data.spots.filter((spot) => matches(spot, c));
};

const app = {
  get data() { return data; },
  context,
  refresh,
  locate,
  total: () => (view === 'pick' ? pickable(data.spots, context(), memory.looking, skippedToday()).length : matching().length),
};

function locate() {
  return new Promise((resolve, reject) => {
    const fail = (message) => reject(new Error(message));
    if (!window.isSecureContext) return fail('Location only works over https. Choose a station below instead.');
    if (!navigator.geolocation) return fail('This browser can’t share a location. Choose a station below.');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const { latitude: lat, longitude: lng } = coords;
        if (lat < 1.15 || lat > 1.48 || lng < 103.59 || lng > 104.1) return fail('You seem to be outside Singapore. Choose a station below.');
        resolve({ kind: 'gps', name: 'you', lat, lng });
      },
      (error) => fail(error.code === 1 ? 'Location is blocked for this site. Choose a station below.' : 'Couldn’t find you. Choose a station below.'),
      { timeout: 10000, maximumAge: 60000 },
    );
  });
}

// ---------------------------------------------------------------- header and chips

// Two short lines: the place, then how far around it.
function whereLabel() {
  const { location, radius, filters } = memory;
  if (filters.bounds) return ['Map area'];
  if (!location) return ['All of Singapore'];
  if (location.kind === 'area') return [location.name, 'neighbourhood'];
  const name = location.kind === 'gps' ? 'Near you' : location.name.replace(/ (MRT|LRT)$/, '');
  return [name, radius ? `within ${formatDistance(radius)}` : 'any distance'];
}

function renderChrome() {
  const { filters } = memory;
  const [place, reach] = whereLabel();
  $('#where-label').innerHTML = `<b>${esc(place)}</b>${reach ? `<small>${reach}</small>` : ''}`;
  const n = filterCount(filters);
  const quick = [
    ['open', 'Open now', filters.openNow],
    ['needs:halal', 'Halal', filters.needs.includes('halal')],
    ['needs:veg', 'Vegetarian', filters.needs.includes('veg')],
    ['types:hawker', 'Hawker centres', filters.types.includes('hawker')],
    ['needs:aircon', 'Air-con', filters.needs.includes('aircon')],
  ];
  const chosen = filters.cats.map((id) => [`cats:${id}`, CATEGORY[id].label]);
  if (filters.bounds) chosen.unshift(['bounds', 'Map area']);
  $('#filterbar').innerHTML = `
    <button type="button" class="chip filters-button" data-quick="all">${icon('sliders')}Filters${n ? `<b>${n}</b>` : ''}</button>
    ${chosen.map(([id, label]) => `<button type="button" class="chip removable" data-quick="${id}" aria-label="Remove ${esc(label)}">${esc(label)}${icon('close')}</button>`).join('')}
    ${quick.map(([id, label, on]) => `<button type="button" class="chip" data-quick="${id}" aria-pressed="${on}">${label}</button>`).join('')}`;
}

function onQuick(id) {
  if (id === 'all') return showFilters(app);
  const { filters } = memory;
  if (id === 'open') filters.openNow = !filters.openNow;
  else if (id === 'bounds') filters.bounds = null;
  else {
    const [group, value] = id.split(':');
    filters[group] = filters[group].includes(value) ? filters[group].filter((v) => v !== value) : [...filters[group], value];
  }
  save();
  refresh();
}

// ---------------------------------------------------------------- pick

function ticker(name, meta) {
  $('#ticker-name').textContent = name;
  $('#ticker-meta').textContent = meta;
}

function spotMeta(spot) {
  const { origin } = context();
  const base = describe(spot, spot.areaName);
  return origin ? `${base}, ${formatDistance(spotDistance(origin, spot))} away` : base;
}

function renderPick(redeal = false) {
  const c = context();
  const hidden = skippedToday();
  pool = pickable(data.spots, c, memory.looking, hidden);
  const key = JSON.stringify([memory.filters, memory.location, memory.radius, memory.looking, [...hidden]]);
  const chosen = memory.filters.cats.length || memory.filters.types.length;
  document.querySelectorAll('#looking button').forEach((b) => b.setAttribute('aria-pressed', !chosen && b.dataset.looking === memory.looking));

  if (key !== dealtFor || redeal) {
    dealtFor = key;
    const recent = new Set(memory.history.slice(0, 10).map((h) => h.id));
    table.deal(deal(pool, 8, redeal ? new Set([...recent, ...table.spots.map((s) => s.id)]) : recent));
    if (pool.length) ticker('Flick the table', 'or tap Spin and let it decide');
    else ticker('Nothing matches', 'Loosen something and try again');
  }

  const help = [];
  if (!pool.length) {
    if (memory.location && memory.location.kind !== 'area' && memory.radius && memory.radius < 5000 && !memory.filters.bounds) help.push(['widen', 'Search within 5 km']);
    if (filterCount(memory.filters) || memory.filters.bounds) help.push(['clear', 'Clear filters']);
    if (!chosen && memory.looking !== 'any') help.push(['any', 'Look for anything']);
    if (memory.location) help.push(['everywhere', 'All of Singapore']);
  } else if (!memory.location && !memory.filters.bounds) {
    help.push(['where', 'Set your area for nearby picks']);
  }
  $('#count').textContent = pool.length ? `${plural(pool.length, 'place')} in the running` : '';
  $('#pick-help').innerHTML = help.map(([id, label]) => `<button type="button" class="link" data-help="${id}">${label}</button>`).join('');
  $('#redeal').hidden = pool.length <= table.spots.length;
}

function onHelp(id) {
  if (id === 'where') return showWhere(app);
  if (id === 'widen') memory.radius = 5000;
  if (id === 'clear') memory.filters = emptyFilters();
  if (id === 'any') memory.looking = 'any';
  if (id === 'everywhere') {
    memory.location = null;
    memory.filters.bounds = null;
  }
  save();
  refresh();
}

function landed(spot) {
  remember(spot.id);
  ticker(spot.n, spotMeta(spot));
  if (view !== 'pick') return;
  showSpot(spot, app, {
    looking: memory.filters.cats.length || memory.filters.types.length ? 'any' : memory.looking,
    again: () => setTimeout(() => table.spin(undefined, spot.id), 320),
    skip: () => {
      skip(spot.id);
      refresh();
      toast(`Skipping ${spot.n} today`, { label: 'Undo', run: () => { unskip(spot.id); refresh(); } });
    },
  });
}

// ---------------------------------------------------------------- browse

function renderBrowse() {
  const c = context();
  const terms = normalise(browse.query).split(/\s+/).filter(Boolean);
  const found = (spot) => terms.every((t) => spot.search.includes(t));
  const results = data.spots.filter((spot) => matches(spot, c) && found(spot));
  const sort = c.origin ? browse.sort ?? 'near' : 'az';
  if (sort === 'near') {
    const d = new Map(results.map((s) => [s, spotDistance(c.origin, s)]));
    results.sort((a, b) => d.get(a) - d.get(b));
  }
  browse.results = results;

  $('#cats').innerHTML = CATEGORIES.filter((cat) => cat.id !== 'other').map((cat) => `
    <button type="button" data-cat="${cat.id}" aria-pressed="${memory.filters.cats.includes(cat.id)}">
      ${dish(cat.id)}<span>${cat.label}</span>
    </button>`).join('');
  $('#total').textContent = plural(results.length, 'place');
  document.querySelectorAll('#sort button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.sort === sort));

  let empty = '';
  if (!results.length) {
    const elsewhere = terms.length && (memory.location || memory.filters.bounds) ? data.spots.filter(found).length : 0;
    empty = `<div class="empty"><h2>No places match</h2><p>Try fewer filters or a wider area.</p>
      ${elsewhere ? `<button type="button" class="button primary" data-help="everywhere">Search all of Singapore (${elsewhere})</button>` : ''}
      ${filterCount(memory.filters) ? '<button type="button" class="button" data-help="clear">Clear filters</button>' : ''}</div>`;
  } else if (!memory.location && !memory.filters.bounds) {
    empty = `<button type="button" class="nudge" data-help="where">${icon('pin')}Set where you are to see the nearest first</button>`;
  }
  $('#browse-note').innerHTML = empty;
  $('#list').innerHTML = '';
  browse.shown = 0;
  more();
}

function more() {
  const next = browse.results.slice(browse.shown, browse.shown + PAGE);
  if (!next.length) return;
  const c = context();
  $('#list').insertAdjacentHTML('beforeend', next.map((spot) => spotRow(spot, c)).join(''));
  browse.shown += next.length;
}

// ---------------------------------------------------------------- saved

function renderSaved() {
  const c = context();
  const seen = fitScreen();
  const find = (ids) => ids.map((id) => data.byId.get(id)).filter(Boolean);
  const list = (spots) => `<ul class="list">${spots.map((s) => spotRow(s, c)).join('')}</ul>`;
  const favourites = find(memory.favourites);
  const recent = find(memory.history.map((h) => h.id)).slice(0, 8);
  const skipped = find([...skippedToday()]);
  const hawkers = data.spots.filter((s) => s.id.startsWith('hc:')).length;
  // Creative Commons logos must name their author and licence.
  const credits = data.logoSources.filter((s) => s.kind === 'commons' && s.licence.startsWith('CC BY-SA')).map((s) =>
    `<a href="${esc(s.page)}" target="_blank" rel="noopener">${esc(s.brand)}</a> by ${esc(s.author)} (<a href="https://creativecommons.org/licenses/by-sa/${esc(s.licence.split(' ').pop())}/" target="_blank" rel="noopener">${esc(s.licence)}</a>)`);
  $('#view-saved').innerHTML = `
    <h2>Saved places</h2>
    ${favourites.length ? list(favourites) : '<p class="empty-line">Tap Save on any place and it stays here, on this phone.</p>'}
    ${recent.length ? `<h2>Recently picked</h2>${list(recent)}` : ''}
    ${skipped.length ? `<h2>Skipped today</h2><div class="chips wrap">${skipped.map((s) => `
      <button type="button" class="chip removable" data-unskip="${esc(s.id)}" aria-label="Bring back ${esc(s.n)}">${esc(s.n)}${icon('close')}</button>`).join('')}</div>` : ''}
    <section class="about">
      <h2>Where this comes from</h2>
      <p>${data.spots.length.toLocaleString('en-SG')} places. ${hawkers} hawker centres come from the National Environment Agency, with their ${esc(data.closureYear)} cleaning dates. The rest come from OpenStreetMap volunteers, copied ${formatDate(data.osmDate)} ${data.osmDate.slice(0, 4)}.</p>
      ${data.logoSources.length ? '<p>Logos belong to the businesses they stand for. Chain logos come from Wikimedia Commons, others from the icon of the business’s own website. A place without one shows its initials.</p>' : ''}
      ${credits.length ? `<p>Logos under Creative Commons, trimmed and resized, shared under the same licence: ${credits.join('; ')}.</p>` : ''}
      <p>There are no star ratings or prices, because no open source has them. Many places have no opening hours or dietary tags, and some may have closed since they were mapped.</p>
      <p>Map data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>, ODbL. Hawker, station and neighbourhood data from <a href="https://data.gov.sg/open-data-licence" target="_blank" rel="noopener">data.gov.sg</a> (NEA, LTA, URA) under the Singapore Open Data Licence.</p>
      <p>Screen check: ${seen.screen} tall, page ${seen.page}, edges ${seen.top} and ${seen.bottom}, ${seen.standalone ? 'Home Screen app' : 'browser'}${seen.short ? ', short' : ''}.</p>
    </section>`;
}

// ---------------------------------------------------------------- the screen

// Marks the page when iOS has drawn it short, and reports what was measured.
function fitScreen() {
  const probe = document.createElement('div');
  probe.style.cssText = 'position:fixed;visibility:hidden;padding:env(safe-area-inset-top,0px) 0 env(safe-area-inset-bottom,0px)';
  document.body.append(probe);
  const edges = getComputedStyle(probe);
  const seen = {
    standalone: navigator.standalone === true || matchMedia('(display-mode: standalone)').matches,
    screen: screen.height,
    page: innerHeight,
    width: innerWidth,
    top: parseFloat(edges.paddingTop) || 0,
    bottom: parseFloat(edges.paddingBottom) || 0,
  };
  probe.remove();
  seen.short = shortScreen(seen);
  document.documentElement.classList.toggle('short-screen', seen.short);
  return seen;
}

// ---------------------------------------------------------------- views

function refresh() {
  renderChrome();
  if (view === 'pick') renderPick();
  else if (view === 'browse') renderBrowse();
  else if (view === 'map') mapView.update(matching());
  else renderSaved();
}

function go(next) {
  if (view === next) {
    document.querySelector(`#view-${next}`).scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }
  if (view === 'pick') {
    table.stop();
    dealtFor = '';
  }
  view = next;
  $('#app').dataset.view = view;
  document.querySelectorAll('.view').forEach((v) => { v.hidden = v.id !== `view-${view}`; });
  document.querySelectorAll('.tabs button').forEach((b) => {
    if (b.dataset.view === view) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  });
  if (view === 'map') {
    renderChrome();
    mapView.show(matching());
  } else refresh();
}

function wire() {
  $('.tabs').innerHTML = [['pick', 'table', 'Pick'], ['browse', 'list', 'Browse'], ['map', 'map', 'Map'], ['saved', 'heart', 'Saved']]
    .map(([id, glyph, label]) => `<button type="button" data-view="${id}" ${id === view ? 'aria-current="page"' : ''}>${icon(glyph)}<span>${label}</span></button>`).join('');
  $('#where-pin').innerHTML = icon('pin');
  $('#where-chevron').innerHTML = icon('chevron');
  $('#search-icon').innerHTML = icon('search');
  $('#redeal').innerHTML = `${icon('turn')}New dishes`;
  $('#looking').innerHTML = LOOKING.map((l) => `<button type="button" data-looking="${l.id}">${l.label}</button>`).join('');

  table = createTable($('#table'), {
    onTick: (spot) => ticker(spot.n, spotMeta(spot)),
    onSpin: () => { $('#pick-help').innerHTML = ''; },
    onLand: landed,
    onOpen: (spot) => showSpot(spot, app),
  });
  mapView = createMapView($('#view-map'), app, {
    onOpen: (spot) => showSpot(spot, app),
    onPickHere: (bounds) => {
      memory.filters.bounds = bounds;
      go('pick');
    },
    onLocate: () => locate().then(
      (location) => {
        memory.location = location;
        memory.filters.bounds = null;
        if (!memory.radius) memory.radius = 1000;
        save();
        refresh();
      },
      (error) => toast(error.message.replace(' below', ' from the top bar')),
    ),
  });

  $('.tabs').addEventListener('click', (e) => {
    const button = e.target.closest('button');
    if (button) go(button.dataset.view);
  });
  $('#where').addEventListener('click', () => showWhere(app));
  $('#filterbar').addEventListener('click', (e) => {
    const button = e.target.closest('[data-quick]');
    if (button) onQuick(button.dataset.quick);
  });
  $('#looking').addEventListener('click', (e) => {
    const button = e.target.closest('button');
    if (!button) return;
    memory.looking = button.dataset.looking;
    memory.filters.cats = [];
    memory.filters.types = [];
    save();
    refresh();
  });
  $('#redeal').addEventListener('click', () => renderPick(true));
  document.addEventListener('click', (e) => {
    const help = e.target.closest('[data-help]');
    if (help) return onHelp(help.dataset.help);
    const open = e.target.closest('[data-open]');
    if (open) return showSpot(data.byId.get(open.dataset.open), app);
    const back = e.target.closest('[data-unskip]');
    if (back) {
      unskip(back.dataset.unskip);
      refresh();
    }
  });

  let typing;
  $('#q').addEventListener('input', (e) => {
    clearTimeout(typing);
    typing = setTimeout(() => {
      browse.query = e.target.value;
      renderBrowse();
    }, 140);
  });
  $('#cats').addEventListener('click', (e) => {
    const button = e.target.closest('button');
    if (!button) return;
    const strip = $('#cats');
    const left = strip.scrollLeft;
    onQuick(`cats:${button.dataset.cat}`);
    strip.scrollLeft = left;
  });
  $('#sort').addEventListener('click', (e) => {
    const button = e.target.closest('button');
    if (!button) return;
    if (button.dataset.sort === 'near' && !context().origin) return showWhere(app);
    browse.sort = button.dataset.sort;
    renderBrowse();
  });
  new IntersectionObserver(([entry]) => entry.isIntersecting && view === 'browse' && more(), {
    root: $('#view-browse'), rootMargin: '600px',
  }).observe($('#sentinel'));

  // Coming back to the app later: opening hours and dates may have moved on.
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && !table.spinning && view !== 'map') refresh();
  });
}

async function boot() {
  fitScreen();
  addEventListener('resize', fitScreen);
  try {
    data = await loadData();
  } catch (error) {
    console.error(error);
    $('#ticker-name').textContent = 'The menu didn’t load';
    $('#ticker-meta').textContent = 'Check your connection, then reload the page.';
    return;
  }
  // A saved neighbourhood number could shift if the data is rebuilt.
  if (memory.location?.kind === 'area') {
    const index = data.areas.findIndex((a) => a[0] === memory.location.name);
    memory.location = index < 0 ? null : { ...memory.location, area: index };
  }
  wire();
  refresh();
  $('#app').classList.add('ready');

  // Move with the person if they have already allowed location.
  if (HOST.location && memory.location?.kind === 'gps') {
    navigator.permissions?.query({ name: 'geolocation' }).then((permission) => {
      if (permission.state === 'granted') locate().then((l) => { memory.location = l; save(); refresh(); }, () => {});
    });
  }
  if (HOST.ownPage && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
}

boot();
