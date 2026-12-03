// Drawn dishes stand for cuisines. A place gets its own logo, or its initials.
import { CATEGORY, initials } from './logic.js';

const circle = (x, y, r, fill, extra = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${extra}/>`;
const oval = (x, y, rx, ry, fill, turn = 0, extra = '') =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" transform="rotate(${turn} ${x} ${y})" ${extra}/>`;
const rect = (x, y, w, h, fill, turn = 0, r = 2) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" transform="rotate(${turn} ${x + w / 2} ${y + h / 2})"/>`;
const path = (d, fill, extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`;
const line = (d, stroke, width, extra = '') =>
  `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" ${extra}/>`;
const many = (points, draw) => points.map((p, i) => draw(...p, i)).join('');
const ring = (n, r, draw, start = 0) =>
  Array.from({ length: n }, (_, i) => {
    const a = start + (i / n) * Math.PI * 2;
    return draw(+(50 + Math.sin(a) * r).toFixed(1), +(50 - Math.cos(a) * r).toFixed(1), i);
  }).join('');
const cucumber = (x, y) => circle(x, y, 5.4, '#7DBE68') + circle(x, y, 3.8, '#D6EFC4') + circle(x, y, 1.2, '#B9DDA2');
const leaf = (x, y, turn, size = 1) => oval(x, y, 4.6 * size, 2.4 * size, '#3C9247', turn) + line(`M${x - 3} ${y}h6`, '#7DBE68', 0.6, `transform="rotate(${turn} ${x} ${y})"`);

const FOOD = {
  // Chicken rice
  local: () =>
    oval(42, 53, 19, 18, '#F3E7C6') +
    many([[34, 46], [44, 42], [50, 52], [38, 58], [46, 62], [33, 54], [43, 51]], (x, y, i) => oval(x, y, 1.9, 0.9, '#FFFBEC', i * 47)) +
    many([[50, 31], [57, 36], [63, 43], [67, 51]], (x, y, i) =>
      rect(x - 5, y - 9, 10, 18, '#F6E3BD', -52 + i * 9, 4) + rect(x - 5, y - 9, 3.4, 18, '#D89442', -52 + i * 9, 1.6)) +
    cucumber(30, 34) + cucumber(38, 30) +
    circle(63, 68, 9, '#FFFFFF', 'stroke="#D5DCD8" stroke-width="1.5"') + circle(63, 68, 6, '#D4322A') + circle(61, 66, 1.4, '#F2806E'),

  // Xiao long bao in a bamboo steamer
  chinese: () =>
    circle(50, 50, 36, '#B98545') + circle(50, 50, 32, '#E8C487') + circle(50, 50, 28, '#D9AE6C') +
    many([[28], [36], [44], [52], [60], [68]], (x) => line(`M${x} 26V74`, '#CE9F58', 1.2)) +
    ring(5, 17, (x, y) => dumpling(x, y)) + dumpling(50, 50),

  // Nasi lemak on banana leaf
  malay: () =>
    path('M17 55C20 26 52 15 79 27C86 55 66 83 34 80C25 76 18 66 17 55Z', '#27774A') +
    line('M23 69C40 52 58 40 77 29', '#4E9E6A', 1.4) + line('M40 55l-7-9M52 46l-5-12M52 46l14 2M40 55l12 8', '#4E9E6A', 0.9) +
    circle(40, 47, 14, '#FBF7E9') + many([[35, 43], [43, 41], [46, 50], [37, 53]], (x, y, i) => oval(x, y, 1.8, 0.9, '#E7DEC2', i * 60)) +
    path('M54 47c7-7 21-3 19 8c4 7-5 15-13 12c-9 3-17-7-11-12c0-3 2-6 5-8Z', '#FFFFFF', 'stroke="#E9E2CF" stroke-width="1"') +
    circle(63, 56, 6, '#FFB21E') + circle(61, 54, 1.7, '#FFD877') +
    path('M30 65c6-5 15-3 17 3c-2 8-15 9-17 2Z', '#A9261A') + circle(37, 68, 1.4, '#D9503F') +
    many([[57, 32], [62, 34], [60, 38], [66, 31], [66, 37]], (x, y, i) => oval(x, y, 2.6, 1.8, '#D7A45F', i * 40)) +
    cucumber(50, 29),

  // Thali with curries and a folded prata
  indian: () =>
    circle(50, 50, 36, '#C3CCD1') + circle(50, 50, 33, '#E4EAED') +
    many([[34, 36, '#D86F25'], [54, 29, '#E9B321'], [70, 44, '#5F8F34']], (x, y, fill) =>
      circle(x, y, 11, '#AEB9BF') + circle(x, y, 9.4, '#F5F7F8') + circle(x, y, 8, fill) + circle(x - 2.5, y - 2.5, 1.6, '#FFF3C4', 'opacity=".6"')) +
    path('M24 58Q25 52 31 53L69 56Q76 57 71 62L52 80Q48 84 43 80Z', '#E8BC71', 'stroke="#C9914A" stroke-width="1.4"') +
    many([[40, 62, 3.4], [52, 66, 2.6], [47, 74, 2], [60, 60, 1.8], [33, 58, 1.6]], (x, y, r) => oval(x, y, r, r * 0.7, '#B97A36', 25)) +
    leaf(51, 52, 20, 0.8),

  // Nigiri and maki
  japanese: () =>
    rect(21, 26, 58, 48, '#2E3B3A', -8, 5) +
    many([[34, 38, '#F4764F'], [49, 36, '#C2303F'], [64, 34, '#F6C33C']], (x, y, fill, i) =>
      oval(x, y + 3, 6.6, 11, '#F8F4E8', -8) + rect(x - 6, y - 10, 12, 20, fill, -8, 6) +
      (i < 2 ? line(`M${x - 4} ${y - 5}l8 2M${x - 4} ${y + 1}l8 2`, '#FFD9C9', 1.2) : rect(x - 6.6, y - 2, 13.2, 4.4, '#1E2A27', -8, 1))) +
    many([[38, 64], [53, 62]], (x, y) => circle(x, y, 7.6, '#17211F') + circle(x, y, 5.8, '#F8F4E8') + circle(x - 1, y, 2.4, '#F4764F') + circle(x + 2, y + 1, 1.8, '#6BAA4B')) +
    path('M65 60c4-4 10-1 9 4s-8 7-10 3c-2-2-1-5 1-7Z', '#8CBF4E') + oval(68, 49, 5, 3.4, '#F5A9A4', 30) + oval(71, 51, 4, 2.8, '#F8C1BC', -20),

  // Bibimbap in a stone bowl
  korean: () =>
    circle(50, 50, 37, '#2D3033') + circle(50, 50, 33, '#45494C') + circle(50, 50, 29, '#F4EFDF') +
    many([['#E9762A', 0], ['#3E8B3F', 1], ['#EFE3B5', 2], ['#7B4326', 3], ['#C6352A', 4], ['#8DBA48', 5]], (fill, k) => wedge(k, 6, 28, fill)) +
    circle(50, 50, 11, '#FFFFFF') + circle(50, 50, 7, '#FFB01C') + circle(48, 48, 2, '#FFD777') +
    many([[44, 34], [56, 66], [66, 46], [35, 58]], (x, y) => circle(x, y, 0.9, '#FFF8E0')),

  // Tom yum
  seasia: () =>
    circle(50, 50, 36, '#DCE4E1') + circle(50, 50, 33, '#FFFFFF') + circle(50, 50, 29, '#E4682A') +
    circle(50, 50, 29, 'none', 'stroke="#C9501C" stroke-width="2"') +
    line('M30 56q8-8 16 0t16 0M32 63q8-7 15 0t14-1', '#F9DE9A', 2.4) +
    prawn(40, 39, -20) + prawn(63, 47, 115) +
    path('M55 62a11 11 0 0 0 17-6l-9-4Z', '#7FB539') + line('M63 53l2 10M63 53l-5 8M63 53l8 5', '#D4EC9A', 0.9) +
    leaf(36, 52, -35) + leaf(52, 31, 30) + leaf(58, 37, -60, 0.8) +
    circle(46, 49, 3.4, '#C93225') + circle(52, 56, 2.4, '#C93225'),

  // Steak and fries
  western: () =>
    path('M27 40c8-13 27-13 33-3c8 9 2 24-11 25c-12 8-30-8-22-22Z', '#7C3F26') +
    path('M31 43c6-9 20-9 25-2c5 7 1 16-9 17c-9 5-22-5-16-15Z', '#9A5232') +
    line('M33 47l14-11M36 55l20-16M45 58l12-10', '#4A2214', 2.4) +
    many([[63, 50, 12], [68, 52, -5], [66, 58, 32], [60, 62, -28], [70, 63, 8], [64, 66, 55]], (x, y, turn) => rect(x - 2, y - 10, 4.2, 20, '#F2C043', turn, 1)) +
    many([[37, 68], [43, 71], [49, 68], [42, 64]], (x, y) => circle(x, y, 3.4, '#5E9E3A') + circle(x - 1, y - 1, 1, '#A6CF7C')) +
    circle(46, 45, 4.2, '#FBE39A'),

  // Pizza
  italian: () =>
    circle(50, 50, 36, '#D8974A') + circle(50, 50, 31, '#C9452C') + circle(50, 50, 29, '#F6D466') +
    many([[38, 36], [60, 34], [66, 54], [52, 66], [34, 58], [50, 47]], (x, y) => circle(x, y, 5.6, '#C23B2A') + circle(x - 1.5, y - 1.5, 1.2, '#E2705C')) +
    leaf(47, 31, 25, 1.1) + leaf(63, 45, -40, 1.1) + leaf(41, 49, 70, 1.1) + leaf(61, 63, 10) +
    line('M50 14V86M19 32L81 68M19 68L81 32', '#E3A854', 1.1),

  // Hummus, skewer and flatbread
  mideast: () =>
    circle(37, 40, 20, '#B4573B') + circle(37, 40, 17, '#E7CD91') + line('M37 29c9 0 12 8 8 13s-14 4-13-3s9-6 8 0', '#CBA862', 2) +
    circle(38, 41, 3.4, '#8E9B35') + many([[29, 33], [47, 34], [28, 48]], (x, y) => circle(x, y, 1.3, '#B3362A')) +
    line('M36 78L82 40', '#B89160', 2) +
    many([[44, 71, '#7C4527'], [53, 64, '#C8392B'], [61, 57, '#7C4527'], [69, 51, '#5E9E3A'], [76, 45, '#7C4527']], (x, y, fill) => rect(x - 5.5, y - 5.5, 11, 11, fill, -40, 3)) +
    path('M56 17a22 22 0 0 1 27 20q-18 5-27-20Z', '#EBC987', 'stroke="#CFA052" stroke-width="1.2"') + circle(70, 25, 2.2, '#C08C44') + circle(76, 32, 1.6, '#C08C44'),

  // Burger and fries
  fastfood: () =>
    many([[68, 43, -18], [73, 46, 4], [70, 52, 24], [76, 55, 40], [66, 38, -40]], (x, y, turn) => rect(x - 2, y - 12, 4.4, 24, '#F2BF3E', turn, 1)) +
    path(blob(41, 54, 25, 11), '#6BA83E') + rect(23, 36, 36, 36, '#F6C02C', 18, 4) +
    circle(41, 54, 21, '#B8692A') + circle(40, 53, 19, '#DB9140') + oval(35, 46, 10, 6, '#EDAE62', -35) +
    many([[34, 45], [43, 42], [49, 51], [38, 55], [45, 61], [31, 58], [52, 60], [40, 49]], (x, y, i) => oval(x, y, 2, 1.1, '#FBEBC4', i * 53)),

  // Chilli crab
  seafood: () =>
    path(blob(50, 52, 32, 9), '#E7852F') + path(blob(50, 52, 26, 7), '#D9631F') +
    line('M33 48l-11-5M32 56l-12 2M35 63l-10 8M67 48l11-5M68 56l12 2M65 63l10 8', '#C63B22', 3.6) +
    line('M38 42Q26 37 29 27M62 42Q74 37 71 27', '#D8462B', 5.4) +
    claw(30, 26, -28) + claw(70, 26, 28) +
    oval(50, 54, 20, 15, '#D8462B') + oval(50, 50, 13, 7, '#EA6A45') +
    circle(44, 41, 2.6, '#2A1A14') + circle(56, 41, 2.6, '#2A1A14') + circle(43.4, 40.4, 0.8, '#fff') + circle(55.4, 40.4, 0.8, '#fff') +
    many([[30, 68], [68, 71], [74, 62]], (x, y) => leaf(x, y, 30, 0.7)),

  // Coffee with latte art
  cafe: () =>
    circle(48, 51, 34, '#E3E7E3', 'stroke="#C9D2CD" stroke-width="1.2"') + circle(48, 51, 26, '#EEF1EE') +
    line('M68 48c14-3 15 16 0 14', '#FFFFFF', 6) + line('M68 48c14-3 15 16 0 14', '#C9D2CD', 1) +
    circle(48, 51, 22, '#FFFFFF', 'stroke="#C9D2CD" stroke-width="1.2"') + circle(48, 51, 18, '#8C5731') + circle(48, 51, 15, '#A56B3F') +
    path('M48 62C34 52 36 42 43 42c3 0 5 2 5 4c0-2 2-4 5-4c7 0 9 10-5 20Z', '#F4E0C2') +
    line('M20 76L36 66', '#AEB9BF', 3.4) + oval(19, 77, 5.4, 4, '#AEB9BF', -32),

  // Donut and a strawberry
  dessert: () =>
    circle(45, 53, 27, '#D4924B') + path(blob(45, 53, 23.5, 13), '#F08CAC') + circle(45, 53, 9, '#C98A44') + circle(45, 53, 7, '#FBFCF8') +
    many([[34, 39, '#fff'], [49, 34, '#5AC8D8'], [61, 45, '#FFE066'], [63, 60, '#fff'], [53, 71, '#7DBE68'], [37, 70, '#FFE066'], [27, 58, '#5AC8D8'], [28, 46, '#8D72D6']], (x, y, fill, i) => rect(x - 2.8, y - 1, 5.6, 2, fill, i * 49, 1)) +
    path('M66 20c8-6 17 2 13 10l-9 12l-9-12c-2-4 1-9 5-10Z', '#D8353A') + many([[69, 26], [75, 27], [72, 32], [69, 33]], (x, y) => oval(x, y, 0.7, 1.1, '#FFD7A8')) +
    path('M66 21l5-5l2 4l5-2l-3 6Z', '#3C9247'),

  // Bubble tea, from the top
  drinks: () =>
    circle(50, 50, 33, '#E7ECEF', 'stroke="#C5CFD4" stroke-width="1.4"') + circle(50, 50, 29, '#C9955F') + circle(50, 50, 29, 'none', 'stroke="#E5C29A" stroke-width="3"') +
    rect(31, 33, 14, 14, '#F3E0C4', 18, 3) + rect(52, 56, 13, 13, '#EFD8B7', -24, 3) +
    many([[36, 58], [43, 66], [34, 67], [44, 56], [57, 42], [66, 48], [61, 35], [27, 50], [52, 73], [70, 59]], (x, y) => circle(x, y, 4.2, '#3A2116') + circle(x - 1.2, y - 1.2, 1.1, '#8B6552')) +
    circle(52, 49, 7.4, '#F25C7A') + circle(52, 49, 4.6, '#7A3E32') + line('M47.5 46a5.5 5.5 0 0 1 5-3', '#FFC2CF', 1.4),

  // A mug of beer and peanuts
  bar: () =>
    line('M62 38c22-4 22 28 0 24', '#CFE0E4', 8) +
    circle(45, 50, 27, '#CFE0E4', 'stroke="#A9C3C9" stroke-width="1.4"') + circle(45, 50, 22, '#E89F14') + path(blob(44, 49, 19, 12), '#FFF8E6') +
    many([[37, 43, 4], [50, 40, 3], [52, 56, 4.4], [39, 57, 2.6], [45, 49, 2]], (x, y, r) => circle(x, y, r, '#FFFFFF', 'stroke="#F0E2BF" stroke-width=".8"')) +
    many([[70, 74], [77, 68], [64, 79], [75, 77]], (x, y, i) => oval(x, y, 4.2, 2.8, '#C98F4B', i * 55)),

  // Fork and spoon
  other: () =>
    line('M38 46v32', '#93A8A1', 5.4) + path('M30 22v14c0 7 4 11 8 11s8-4 8-11V22h-3v13h-3.4V22h-3.2v13H33V22Z', '#93A8A1') +
    line('M63 46v32', '#93A8A1', 5.4) + oval(63, 34, 9.4, 13.6, '#93A8A1') + oval(61, 32, 5, 8.6, '#B6C6C0'),
};

function dumpling(x, y) {
  const pleats = [0, 60, 120, 180, 240, 300]
    .map((a) => line(`M${x} ${y}q3 -2 2.4 -7`, '#D8C69C', 1, `transform="rotate(${a} ${x} ${y})"`)).join('');
  return circle(x + 0.8, y + 1.4, 9.4, '#A8793B', 'opacity=".35"') + circle(x, y, 9.4, '#F9F1DC') + pleats + circle(x, y, 2, '#E9D9AF');
}

function wedge(k, n, r, fill) {
  const at = (i) => {
    const a = (i / n) * Math.PI * 2;
    return `${(50 + Math.sin(a) * r).toFixed(1)} ${(50 - Math.cos(a) * r).toFixed(1)}`;
  };
  return path(`M50 50L${at(k + 0.05)}A${r} ${r} 0 0 1 ${at(k + 0.95)}Z`, fill);
}

function prawn(x, y, turn) {
  return `<g transform="rotate(${turn} ${x} ${y})">` +
    line(`M${x - 7} ${y + 4}C${x - 8} ${y - 9} ${x + 9} ${y - 9} ${x + 7} ${y + 5}`, '#FF9B73', 6.4) +
    line(`M${x - 5} ${y - 3}l3 3M${x} ${y - 5}v4M${x + 5} ${y - 3}l-3 3`, '#FFE0D1', 1) +
    path(`M${x + 7} ${y + 4}l5 6l-8 1Z`, '#E8603C') + '</g>';
}

function claw(x, y, turn) {
  return `<g transform="rotate(${turn} ${x} ${y})">${oval(x, y, 7, 9.5, '#D8462B')}${path(`M${x} ${y - 11}l-3 10l3 2l3-2Z`, '#D9631F')}</g>`;
}

// A soft wobbly circle for sauces, cheese and foam.
function blob(cx, cy, r, bumps) {
  let d = '';
  for (let i = 0; i <= bumps; i++) {
    const a = (i / bumps) * Math.PI * 2;
    const m = ((i - 0.5) / bumps) * Math.PI * 2;
    const p = [cx + Math.sin(a) * r * 0.94, cy - Math.cos(a) * r * 0.94].map((v) => v.toFixed(1));
    const q = [cx + Math.sin(m) * r * 1.13, cy - Math.cos(m) * r * 1.13].map((v) => v.toFixed(1));
    d += i ? `Q${q} ${p}` : `M${p}`;
  }
  return `${d}Z`;
}

const cache = new Map();

// A dish on its melamine plate; the rim colour is the category colour everywhere.
export function dish(category) {
  const id = FOOD[category] ? category : 'other';
  if (!cache.has(id)) {
    cache.set(id, `<svg class="dish" viewBox="0 0 100 100" aria-hidden="true" focusable="false">
${circle(50, 50, 49, CATEGORY[id].color)}${circle(50, 50, 46, 'none', 'stroke="#fff" stroke-opacity=".28" stroke-width="2"')}
${circle(50, 50, 41, '#FBFCF8')}${circle(50, 50, 40, 'none', 'stroke="#0F2E28" stroke-opacity=".09" stroke-width="2"')}
${FOOD[id]()}</svg>`);
  }
  return cache.get(id);
}

const pale = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255) > 150;
};

// A place's own plate. The initials sit underneath, so they show if the logo
// can't load. initials() returns only letters and digits, safe to put in markup.
export function plate(spot) {
  const color = (CATEGORY[spot.c[0]] ?? CATEGORY.other).color;
  const ink = pale(color) ? '#0F2E28' : '#FFFFFF';
  const text = initials(spot.n);
  return `<span class="dish badge" aria-hidden="true"><svg viewBox="0 0 100 100" focusable="false">
${circle(50, 50, 49, color)}${circle(50, 50, 42, 'none', `stroke="${ink}" stroke-opacity=".3" stroke-width="2"`)}
<text x="50" y="51" fill="${ink}" font-size="${[...text].length > 1 ? 32 : 42}" text-anchor="middle" dominant-baseline="central">${text}</text></svg>
${spot.logo ? `<img src="${spot.logo}" alt="" decoding="async">` : ''}</span>`;
}

// A logo that can't load (offline, say) is removed, leaving the initials.
globalThis.document?.addEventListener('error', (e) => {
  if (e.target.matches?.('.badge img')) e.target.remove();
}, true);
