// Small DOM helpers shared by the views.
import { plate } from './art.js';
import { NEED, describe, directionsUrl, formatDistance, openStatus, spotDistance, nextClosure, closureText } from './logic.js';

// Everything from OpenStreetMap is typed by the public, so it is always escaped.
export const esc = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const plural = (n, word) => `${n.toLocaleString('en-SG')} ${word}${n === 1 ? '' : 's'}`;

export function buzz(pattern) {
  // Browsers only allow vibration after a tap; iPhones do not support it at all.
  if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(pattern);
}

const paths = {
  pin: '<path d="M12 21s7-6.1 7-11.5A7 7 0 0 0 5 9.5C5 14.9 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.6"/>',
  heart: '<path d="M12 20.3C6 16.4 3 13 3 9.2A4.7 4.7 0 0 1 12 7a4.7 4.7 0 0 1 9 2.2c0 3.8-3 7.200-9 11.1Z"/>',
  turn: '<path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 3.5v4.8h-4.8"/>',
  directions: '<path d="M12 2.6 21.4 12 12 21.4 2.6 12Z"/><path d="M8.8 15v-2.6c0-1 .8-1.8 1.8-1.8h4.2M12.8 8.4l2.4 2.2-2.4 2.2"/>',
  share: '<path d="M12 15V3.5M7.8 7.4 12 3.4l4.2 4M6 11H4.8v9.4h14.4V11H18"/>',
  search: '<circle cx="11" cy="11" r="6.6"/><path d="m16 16 4.6 4.600"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  chevron: '<path d="m6.5 9.5 5.5 5.5 5.5-5.5"/>',
  sliders: '<path d="M4 7h9M18 7h2M4 17h3M12 17h8"/><circle cx="15.500" cy="7" r="2.5"/><circle cx="9.500" cy="17" r="2.5"/>',
  locate: '<circle cx="12" cy="12" r="6.4"/><circle cx="12" cy="12" r="2.2"/><path d="M12 2v3.600M12 18.4V22M2 12h3.600M18.4 12H22"/>',
  out: '<path d="M14 4.500h5.500V10M19 5l-8 8M18 13.500V19H5V6h5.500"/>',
  skip: '<circle cx="12" cy="12" r="8.400"/><path d="m6.2 6.200 11.600 11.600"/>',
  phone: '<path d="M6.5 3.500 9.800 4l1.4 4-2 1.600a12 12 0 0 0 5.200 5.200l1.600-2 4 1.400.5 3.300c-.300 1.800-1.800 3-3.600 2.800C9.4 19.500 4.500 14.6 3.700 7.100 3.500 5.300 4.700 3.800 6.500 3.500Z"/>',
  table: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/><circle cx="12" cy="5.800" r="1.400"/><circle cx="18" cy="13.500" r="1.400"/><circle cx="7" cy="15.500" r="1.400"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.500" cy="6" r="1.2"/><circle cx="4.500" cy="12" r="1.2"/><circle cx="4.500" cy="18" r="1.2"/>',
  map: '<path d="M9 4 3.500 6v14L9 18l6 2 5.500-2V4L15 6 9 4Zm0 0v14m6-12v14"/>',
};

export const icon = (name, filled = false) =>
  `<svg class="icon${filled ? ' filled' : ''}" viewBox="0 0 24 24" aria-hidden="true">${paths[name]}</svg>`;

export const statusLine = (status) => `<span class="status ${status.state}">${esc(status.text)}</span>`;

// One place in a list: the row opens the details, the pin goes straight to Maps.
export function spotRow(spot, { schedules, clock, origin }) {
  const status = openStatus(spot, schedules, clock);
  const soon = status.state === 'shut' ? null : nextClosure(spot, clock.date);
  const tags = spot.f.filter((f) => NEED[f]?.diet && !(f === 'veg' && spot.f.includes('vegan')));
  const distance = origin ? formatDistance(spotDistance(origin, spot)) : '';
  return `
    <li class="row">
      <button type="button" class="row-main" data-open="${esc(spot.id)}">
        <span class="row-art">${plate(spot)}</span>
        <span class="row-text">
          <span class="row-name">${esc(spot.n)}</span>
          <span class="row-sub">${esc(describe(spot, spot.areaName))}</span>
          <span class="row-meta">
            ${distance ? `<span class="distance">${distance}</span>` : ''}
            ${statusLine(status)}
            ${tags.map((t) => `<span class="tag ${t}">${NEED[t].label}</span>`).join('')}
          </span>
          ${soon ? `<span class="row-warn">${esc(closureText(soon))}</span>` : ''}
        </span>
      </button>
      <a class="row-go" href="${directionsUrl(spot)}" target="_blank" rel="noopener"
         aria-label="Directions to ${esc(spot.n)}">${icon('directions')}</a>
    </li>`;
}

// The card that floats over a map when one place is tapped.
export function placeCard(spot, { schedules, clock, origin }) {
  return `
    <button type="button" class="map-card-main">
      <span class="row-art">${plate(spot)}</span>
      <span class="row-text">
        <span class="row-name">${esc(spot.n)}</span>
        <span class="row-sub">${esc(describe(spot, spot.areaName))}</span>
        <span class="row-meta">${origin ? `<span class="distance">${formatDistance(spotDistance(origin, spot))}</span>` : ''}${statusLine(openStatus(spot, schedules, clock))}</span>
      </span>
    </button>
    <a class="row-go" href="${directionsUrl(spot)}" target="_blank" rel="noopener" aria-label="Directions to ${esc(spot.n)}">${icon('directions')}</a>`;
}

let toastTimer;
export function toast(message, action) {
  const box = document.getElementById('toast');
  box.innerHTML = `<span>${esc(message)}</span>${action ? `<button type="button">${esc(action.label)}</button>` : ''}`;
  box.classList.add('show');
  box.querySelector('button')?.addEventListener('click', () => {
    box.classList.remove('show');
    action.run();
  });
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => box.classList.remove('show'), action ? 5000 : 2600);
}
