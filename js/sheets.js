// The three bottom sheets: one place, where you are, and filters.
import { dish, plate } from './art.js';
import {
  CATEGORIES, TYPES, TYPE, NEEDS, NEED, DAY_NAMES, emptyFilters, openStatus, matches, formatTime,
  formatDistance, spotDistance, walkMinutes, describe, directionsUrl, googleSearchUrl, appleMapsUrl, sourceUrl,
  activeClosure, nextClosure, closureText, formatDate, mealName, normalise,
} from './logic.js';
import { HOST } from './host.js';
import { openSheet, closeSheet } from './sheet.js';
import { memory, save, isFavourite, toggleFavourite } from './store.js';
import { esc, icon, plural, statusLine, toast } from './ui.js';

const appleDevice = /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent);

// ---------------------------------------------------------------- a place

export function showSpot(spot, app, pick = null) {
  const context = app.context();
  const status = openStatus(spot, context.schedules, context.clock);
  const closure = activeClosure(spot, context.clock.date) ?? nextClosure(spot, context.clock.date, 30);
  const [station, stationMetres] = [app.data.stations[spot.m[0]], spot.m[1]];
  const away = context.origin ? spotDistance(context.origin, spot) : null;
  const week = spot.h === undefined ? null : context.schedules[spot.h];
  const lead = pick ? (pick.looking === 'treat' ? 'Treat yourself at' : `${mealName(context.clock)} is at`) : '';

  const hours = week
    ? `<table class="hours">${week.map((spans, day) => `
        <tr class="${day === context.clock.day ? 'today' : ''}"><th scope="row">${DAY_NAMES[day]}</th>
        <td>${spans.length ? spans.map(([a, b]) => (a === 0 && b === 1440 ? '24 hours' : `${formatTime(a)} to ${formatTime(b)}`)).join('<br>') : 'Closed'}</td></tr>`).join('')}
      </table><p class="note">Public holiday hours may differ.</p>`
    : spot.o ? `<p>As listed: ${esc(spot.o)}</p>` : '';

  const fact = (label, value) => (value ? `<div class="fact"><h3>${label}</h3>${value}</div>` : '');
  const features = spot.f.map((f) => `<span class="tag ${f}">${NEED[f].label}</span>`).join('');
  const host = spot.w ? spot.w.replace(/^https?:\/\/(www\.)?/i, '').split('/')[0] : '';

  const body = `
    <div class="spot-art">${plate(spot)}</div>
    ${lead ? `<p class="lead">${lead}</p>` : ''}
    <h2 class="spot-name">${esc(spot.n)}</h2>
    ${spot.z ? `<p class="spot-local">${esc(spot.z)}</p>` : ''}
    <p class="spot-sub">${esc(describe(spot, spot.areaName))}${spot.in ? `, near ${esc(spot.in)}` : ''}</p>
    <p class="spot-status">${statusLine(status)}</p>
    ${closure ? `<p class="banner">${esc(closureText(closure))}</p>` : ''}
    <p class="spot-where">
      ${away === null ? '' : `<strong>${formatDistance(away)} away</strong>${away < 2500 ? `, about ${walkMinutes(away)} min on foot` : ''}.<br>`}
      ${formatDistance(stationMetres)} from ${esc(station[0])} ${station[1]}.
    </p>

    <a class="button primary" href="${directionsUrl(spot)}" target="_blank" rel="noopener">${icon('directions')}Directions</a>
    <div class="button-row">
      <a class="button" href="${googleSearchUrl(spot, spot.areaName)}" target="_blank" rel="noopener">${icon('out')}Google Maps</a>
      ${appleDevice ? `<a class="button" href="${appleMapsUrl(spot)}" target="_blank" rel="noopener">${icon('map')}Apple Maps</a>` : ''}
    </div>
    <div class="button-row">
      <button type="button" class="button" data-act="save" aria-pressed="${isFavourite(spot.id)}">${icon('heart', isFavourite(spot.id))}<span>${isFavourite(spot.id) ? 'Saved' : 'Save'}</span></button>
      <button type="button" class="button" data-act="share">${icon('share')}${HOST.deviceLinks ? 'Share' : 'Copy for chat'}</button>
      ${spot.p && HOST.deviceLinks ? `<a class="button" href="tel:${spot.p.replace(/[^+\d]/g, '')}">${icon('phone')}Call</a>` : ''}
    </div>
    <p class="note copy-text" data-slot="copy" hidden></p>

    ${features ? `<div class="tags">${features}</div>` : ''}
    ${spot.f.includes('halal') ? '<p class="note">The halal tag comes from OpenStreetMap. Look for the MUIS certificate to be sure.</p>' : ''}
    ${fact('Cooked food stalls', spot.st ? `<p>${spot.st}, listed by the National Environment Agency</p>` : '')}
    ${fact('About', spot.ab ? `<p>${esc(spot.ab)}</p>` : '')}
    ${fact('Address', spot.ad ? `<p>${esc(spot.ad)}</p>` : '')}
    ${fact('Phone', spot.p && !HOST.deviceLinks ? `<p class="copy-text">${esc(spot.p)}</p>` : '')}
    ${fact('Opening hours', hours)}
    ${fact('Website', spot.w ? `<p><a href="${esc(spot.w)}" target="_blank" rel="noopener noreferrer">${esc(host)}</a></p>` : '')}
    <p class="source">
      ${spot.id.startsWith('hc:')
        ? `From the National Environment Agency via <a href="${sourceUrl(spot)}" target="_blank" rel="noopener">data.gov.sg</a>.${spot.om ? ' Opening hours and tags added from OpenStreetMap.' : ''}`
        : `From <a href="${sourceUrl(spot)}" target="_blank" rel="noopener">OpenStreetMap</a>, copied ${formatDate(app.data.osmDate)}. Wrong or out of date? Fix it there.`}
      ${spot.g ? ' The cuisine is our guess from the name.' : ''}
      ${spot.logoFrom?.kind === 'commons' ? ` Logo from <a href="${esc(spot.logoFrom.page)}" target="_blank" rel="noopener">Wikimedia Commons</a>.` : ''}
      ${spot.logoFrom?.kind === 'site' ? ` Logo from the website icon of ${esc(spot.logoFrom.domain)}.` : ''}
    </p>`;

  const footer = pick ? `
    <button type="button" class="button yolk" data-act="again">${icon('turn')}Spin again</button>
    <button type="button" class="button quiet" data-act="skip">${icon('skip')}Not today</button>` : '';

  const sheet = openSheet({ title: spot.n, body, footer, kind: pick ? 'for-spot picked' : 'for-spot' });

  sheet.el.addEventListener('click', async (e) => {
    const button = e.target.closest('[data-act]');
    if (!button) return;
    const act = button.dataset.act;
    if (act === 'save') {
      const on = toggleFavourite(spot.id);
      button.setAttribute('aria-pressed', on);
      button.innerHTML = `${icon('heart', on)}<span>${on ? 'Saved' : 'Save'}</span>`;
      app.refresh();
    } else if (act === 'share') {
      share(spot, sheet.el.querySelector('[data-slot="copy"]'));
    } else if (act === 'again') {
      closeSheet();
      pick.again();
    } else if (act === 'skip') {
      closeSheet();
      pick.skip();
    }
  });
}

async function share(spot, fallback) {
  const url = googleSearchUrl(spot, spot.areaName);
  const text = `Makan at ${spot.n} in ${spot.areaName}?`;
  try {
    if (HOST.deviceLinks && navigator.share) await navigator.share({ title: spot.n, text, url });
    else {
      await navigator.clipboard.writeText(`${text} ${url}`);
      toast('Copied. Paste it into your chat.');
    }
  } catch (error) {
    if (error.name === 'AbortError') return;
    // Some app views refuse the clipboard, so show the message ready to copy by hand.
    fallback.textContent = `${text} ${url}`;
    fallback.hidden = false;
    getSelection().selectAllChildren(fallback);
    toast('Copy the selected message below.');
  }
}

// ---------------------------------------------------------------- where

const RADII = [500, 1000, 2000, 5000, 0];

export function showWhere(app) {
  const { data } = app;
  const body = `
    <h2>Where are you eating?</h2>
    ${HOST.location ? `
      <button type="button" class="button primary" data-act="gps">${icon('locate')}Use my location</button>
      <p class="note" data-slot="gps" role="status">Your location stays on this phone.</p>`
    : '<p class="note">Choose the station or neighbourhood you are near.</p>'}
    <div data-slot="radius"></div>
    <label class="search">${icon('search')}<input type="search" placeholder="MRT station or neighbourhood" autocomplete="off" enterkeyhint="search"></label>
    <div data-slot="places"></div>`;
  const sheet = openSheet({ title: 'Where are you eating?', body, kind: 'for-where tall' });
  const slot = (name) => sheet.el.querySelector(`[data-slot="${name}"]`);
  const input = sheet.el.querySelector('input');

  const radius = () => {
    const point = memory.location && memory.location.kind !== 'area';
    slot('radius').innerHTML = point ? `
      <h3>How far from ${memory.location.kind === 'gps' ? 'you' : esc(memory.location.name)}?</h3>
      <div class="segmented light">${RADII.map((r) => `
        <button type="button" data-radius="${r}" aria-pressed="${memory.radius === r}">${r ? formatDistance(r) : 'Any'}</button>`).join('')}
      </div>` : '';
  };

  const areaChip = (i) => {
    const on = memory.location?.kind === 'area' && memory.location.area === i;
    return `<button type="button" class="chip" data-area="${i}" aria-pressed="${on}">${esc(data.areas[i][0])}<small>${data.areaCounts[i]}</small></button>`;
  };

  const places = () => {
    const query = normalise(input.value.trim());
    if (!query) {
      slot('places').innerHTML = `
        <div class="chips wrap"><button type="button" class="chip" data-all aria-pressed="${!memory.location}">All of Singapore</button></div>
        ${[...new Set(data.areas.map((a) => a[1]))].sort().map((region) => {
          const mine = data.areas.map((a, i) => i).filter((i) => data.areas[i][1] === region && data.areaCounts[i] >= 5);
          return mine.length ? `<h3>${region}</h3><div class="chips wrap">${mine.map(areaChip).join('')}</div>` : '';
        }).join('')}`;
      return;
    }
    const stations = data.stations.map((s, i) => [s, i]).filter(([s]) => normalise(`${s[0]} ${s[1]}`).includes(query)).slice(0, 12);
    const areas = data.areas.map((a, i) => [a, i]).filter(([a, i]) => data.areaCounts[i] && normalise(a[0]).includes(query)).slice(0, 8);
    slot('places').innerHTML = stations.length || areas.length ? `
      <ul class="choices">
        ${stations.map(([s, i]) => `<li><button type="button" data-station="${i}"><strong>${esc(s[0])}</strong><span>${s[1]} station</span></button></li>`).join('')}
        ${areas.map(([a, i]) => `<li><button type="button" data-area="${i}"><strong>${esc(a[0])}</strong><span>Neighbourhood, ${plural(data.areaCounts[i], 'place')}</span></button></li>`).join('')}
      </ul>` : '<p class="note">No station or neighbourhood by that name.</p>';
  };

  const choose = (location) => {
    memory.location = location;
    memory.filters.bounds = null;
    save();
    app.refresh();
    closeSheet();
  };

  radius();
  places();
  input.addEventListener('input', places);

  sheet.el.addEventListener('click', (e) => {
    const button = e.target.closest('button');
    if (!button) return;
    const { dataset } = button;
    if (dataset.radius !== undefined) {
      memory.radius = +dataset.radius;
      memory.filters.bounds = null;
      save();
      radius();
      app.refresh();
    } else if (dataset.station !== undefined) {
      const [name, kind, lat, lng] = data.stations[+dataset.station];
      if (!memory.radius) memory.radius = 1000;
      choose({ kind: 'station', name: `${name} ${kind}`, lat, lng });
    } else if (dataset.area !== undefined) {
      const [name, , lat, lng] = data.areas[+dataset.area];
      choose({ kind: 'area', name, lat, lng, area: +dataset.area });
    } else if (dataset.all !== undefined) {
      choose(null);
    } else if (dataset.act === 'gps') {
      slot('gps').textContent = 'Finding you…';
      app.locate().then(
        (location) => {
          if (!memory.radius) memory.radius = 1000;
          choose(location);
        },
        (error) => {
          slot('gps').textContent = error.message;
          slot('gps').classList.add('error');
        },
      );
    }
  });
}

// ---------------------------------------------------------------- filters

export function showFilters(app) {
  const body = '<h2>Filters</h2><div data-slot="groups"></div>';
  const footer = '<button type="button" class="button quiet" data-act="clear">Clear all</button><button type="button" class="button yolk" data-act="done"></button>';
  const sheet = openSheet({ title: 'Filters', body, footer, kind: 'for-filters tall' });
  const groups = sheet.el.querySelector('[data-slot="groups"]');
  const done = sheet.el.querySelector('[data-act="done"]');

  const render = () => {
    const context = app.context();
    const { filters } = memory;
    const count = (skip, keysOf) => {
      const totals = {};
      for (const spot of app.data.spots) {
        if (matches(spot, context, skip)) for (const key of keysOf(spot)) totals[key] = (totals[key] || 0) + 1;
      }
      return totals;
    };
    const cats = count('cats', (s) => s.c);
    const types = count('types', (s) => [s.t]);
    const needs = count('', (s) => s.f);
    const chip = (group, id, label, total, art = '') => {
      const on = filters[group].includes(id);
      return `<button type="button" class="chip${art ? ' with-art' : ''}" data-group="${group}" data-id="${id}" aria-pressed="${on}" ${total || on ? '' : 'disabled'}>${art}${label}<small>${total || 0}</small></button>`;
    };
    groups.innerHTML = `
      <h3>Right now</h3>
      <div class="chips wrap"><button type="button" class="chip" data-act="open" aria-pressed="${filters.openNow}">Open now</button></div>
      <p class="note">Only places with listed hours can count as open. Most hawker centres don’t list any.</p>
      <h3>Cuisine</h3>
      <div class="chips wrap">${CATEGORIES.map((c) => chip('cats', c.id, c.label, cats[c.id], dish(c.id))).join('')}</div>
      <h3>Kind of place</h3>
      <div class="chips wrap">${TYPES.map((t) => chip('types', t.id, TYPE[t.id].label, types[t.id])).join('')}</div>
      <h3>Dietary</h3>
      <div class="chips wrap">${NEEDS.filter((n) => n.diet).map((n) => chip('needs', n.id, n.label, needs[n.id])).join('')}</div>
      <p class="note">Only places that OpenStreetMap mappers have tagged. Many others may suit you but aren’t marked.</p>
      <h3>Good to have</h3>
      <div class="chips wrap">${NEEDS.filter((n) => !n.diet).map((n) => chip('needs', n.id, n.label, needs[n.id])).join('')}</div>`;
    const total = app.total();
    done.textContent = total ? `Show ${plural(total, 'place')}` : 'No places match';
  };

  sheet.el.addEventListener('click', (e) => {
    const button = e.target.closest('button');
    if (!button) return;
    const { act, group, id } = button.dataset;
    if (act === 'done') return closeSheet();
    if (act === 'clear') memory.filters = emptyFilters();
    else if (act === 'open') memory.filters.openNow = !memory.filters.openNow;
    else if (group) {
      const list = memory.filters[group];
      memory.filters[group] = list.includes(id) ? list.filter((v) => v !== id) : [...list, id];
    } else return;
    save();
    app.refresh();
    const top = sheet.body.scrollTop;
    render();
    sheet.body.scrollTop = top;
  });
  render();
}
