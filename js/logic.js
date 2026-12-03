// Pure functions only (no DOM), so they can be tested with `node --test`.

export const CATEGORIES = [
  { id: 'local', label: 'Hawker & local', color: '#F2802E' },
  { id: 'chinese', label: 'Chinese', color: '#D8392B' },
  { id: 'malay', label: 'Malay & Indonesian', color: '#1F9D63' },
  { id: 'indian', label: 'Indian', color: '#D99A00' },
  { id: 'japanese', label: 'Japanese', color: '#3567C9' },
  { id: 'korean', label: 'Korean', color: '#B8386F' },
  { id: 'seasia', label: 'Thai & Viet', color: '#5E9E2E' },
  { id: 'western', label: 'Western', color: '#8C5638' },
  { id: 'italian', label: 'Pizza & pasta', color: '#D9577A' },
  { id: 'mideast', label: 'Middle Eastern', color: '#A8742A' },
  { id: 'fastfood', label: 'Burgers & chicken', color: '#E8A800' },
  { id: 'seafood', label: 'Seafood', color: '#128FB0' },
  { id: 'cafe', label: 'Café & brunch', color: '#7A5A44' },
  { id: 'dessert', label: 'Bakes & dessert', color: '#EC7FA0' },
  { id: 'drinks', label: 'Bubble tea & drinks', color: '#8D72D6' },
  { id: 'bar', label: 'Bars', color: '#53648A' },
  { id: 'other', label: 'Cuisine not listed', color: '#7F958E' },
];
export const CATEGORY = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));

// The letters on the plate of a place with no logo: "Ya Kun Kaya Toast" is YK.
export function initials(name) {
  const split = (text) => text.replace(/['’]/g, '').split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean);
  let words = split(String(name).replace(/\([^)]*\)/g, ' ')); // drop branch notes
  if (!words.length) words = split(String(name));
  const useful = words.filter((w) => !/^(the|and|at|by|of)$/i.test(w));
  const [first = '', second = ''] = useful.length ? useful : words;
  // Chinese, Japanese and Korean names read as characters, not as words.
  if (/^[\p{sc=Han}\p{sc=Hangul}\p{sc=Hiragana}\p{sc=Katakana}]/u.test(first)) return [...first].slice(0, 2).join('');
  return [first, second].map((w) => [...w][0] ?? '').join('').toUpperCase();
}

// An iPhone Home Screen app that draws under the status bar, yet stops about that
// far short of the bottom of the screen.
export const shortScreen = ({ standalone, screen, page, width, top }) =>
  standalone && page > width && top > 0 && screen - page >= top * 0.75;

export const TYPES = [
  { id: 'hawker', label: 'Hawker centre' },
  { id: 'foodcourt', label: 'Food court' },
  { id: 'coffeeshop', label: 'Coffee shop' },
  { id: 'restaurant', label: 'Restaurant' },
  { id: 'fastfood', label: 'Fast food' },
  { id: 'cafe', label: 'Café' },
  { id: 'bakery', label: 'Bakery' },
  { id: 'dessert', label: 'Dessert shop' },
  { id: 'bar', label: 'Bar or pub' },
];
export const TYPE = Object.fromEntries(TYPES.map((t) => [t.id, t]));

export const NEEDS = [
  { id: 'halal', label: 'Halal', diet: true },
  { id: 'veg', label: 'Vegetarian', diet: true },
  { id: 'vegan', label: 'Vegan', diet: true },
  { id: 'aircon', label: 'Air-con' },
  { id: 'outdoor', label: 'Outdoor seats' },
  { id: 'takeaway', label: 'Takeaway' },
  { id: 'wheelchair', label: 'Wheelchair access' },
];
export const NEED = Object.fromEntries(NEEDS.map((n) => [n.id, n]));

export const LOOKING = [
  { id: 'meal', label: 'A meal' },
  { id: 'treat', label: 'A treat' },
  { id: 'any', label: 'Anything' },
];

export const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function emptyFilters() {
  return { cats: [], types: [], needs: [], openNow: false, bounds: null };
}

export const filterCount = (f) => f.cats.length + f.types.length + f.needs.length + (f.openNow ? 1 : 0);

// ---------------------------------------------------------------- time

// Singapore is UTC+8 all year, whatever the phone is set to.
export function sgClock(date = new Date()) {
  const t = new Date(date.getTime() + 8 * 3600e3);
  return {
    day: (t.getUTCDay() + 6) % 7,
    hour: t.getUTCHours(),
    minutes: t.getUTCHours() * 60 + t.getUTCMinutes(),
    date: t.toISOString().slice(0, 10),
  };
}

export function formatTime(minutes) {
  const m = ((minutes % 1440) + 1440) % 1440;
  if (m === 0) return 'midnight';
  if (m === 720) return 'noon';
  const h = Math.floor(m / 60);
  const mm = m % 60;
  return `${h % 12 || 12}${mm ? `:${String(mm).padStart(2, '0')}` : ''}${h < 12 ? 'am' : 'pm'}`;
}

export function formatDate(iso) {
  const [, month, day] = iso.split('-').map(Number);
  return `${day} ${MONTHS[month - 1]}`;
}

const addDays = (iso, days) => new Date(Date.parse(`${iso}T00:00:00Z`) + days * 864e5).toISOString().slice(0, 10);

// Closures are [start, end, reason]; an empty end means "until further notice".
export const activeClosure = (spot, date) =>
  spot.cl?.find(([start, end]) => start <= date && (!end || date <= end)) ?? null;

export const nextClosure = (spot, date, days = 14) =>
  spot.cl?.find(([start]) => start > date && start <= addDays(date, days)) ?? null;

export function closureText([start, end, why]) {
  const span = !end ? `from ${formatDate(start)}` : start === end ? `on ${formatDate(start)}` : `${formatDate(start)} to ${formatDate(end)}`;
  return `${why === 'Cleaning' ? 'Cleaning' : why.trim().replace(/\.$/, '')}, ${span}`;
}

export function openStatus(spot, schedules, clock) {
  const closure = activeClosure(spot, clock.date);
  if (closure) {
    const [, end, why] = closure;
    const what = why === 'Cleaning' ? 'Closed for cleaning' : 'Closed for works';
    return { state: 'shut', text: end ? `${what} until ${formatDate(end)}` : what };
  }
  const week = spot.h === undefined ? null : schedules[spot.h];
  if (!week) {
    return { state: 'unknown', text: spot.t === 'hawker' ? 'Hours vary by stall' : spot.o ? 'Check opening hours' : 'Hours not listed' };
  }
  if (week.every((d) => d.length === 1 && d[0][0] === 0 && d[0][1] === 1440)) return { state: 'open', text: 'Open 24 hours' };

  const { day, minutes } = clock;
  let end = null;
  for (const [from, to] of week[(day + 6) % 7]) if (to > 1440 && minutes < to - 1440) end = to - 1440;
  for (const [from, to] of week[day]) if (from <= minutes && minutes < to) end = Math.max(end ?? 0, to);
  if (end !== null) {
    // "…-24:00" followed by "00:00-…" is one continuous stretch.
    if (end === 1440) {
      const next = week[(day + 1) % 7].find(([from]) => from === 0);
      if (next) end += next[1];
    }
    const left = end - minutes;
    return left <= 45
      ? { state: 'closing', text: `Closes soon, at ${formatTime(end)}` }
      : { state: 'open', text: `Open until ${formatTime(end)}` };
  }
  for (let k = 0; k < 8; k++) {
    for (const [from] of week[(day + k) % 7]) {
      if (k === 0 && from <= minutes) continue;
      const when = k === 0 ? '' : k === 1 ? ' tomorrow' : ` ${DAY_NAMES[(day + k) % 7]}`;
      return { state: 'closed', text: `Closed, opens ${formatTime(from)}${when}` };
    }
  }
  return { state: 'closed', text: 'Closed' };
}

export function mealName(clock) {
  const m = clock.minutes;
  if (m >= 300 && m < 630) return 'Breakfast';
  if (m >= 630 && m < 870) return 'Lunch';
  if (m >= 870 && m < 1020) return 'Tea break';
  if (m >= 1020 && m < 1290) return 'Dinner';
  return 'Supper';
}

// ---------------------------------------------------------------- distance

export function metresBetween(a, b) {
  const rad = Math.PI / 180;
  const x = (b.lng - a.lng) * rad * Math.cos(((a.lat + b.lat) / 2) * rad);
  const y = (b.lat - a.lat) * rad;
  return Math.hypot(x, y) * 6371000;
}

export const spotDistance = (origin, spot) => metresBetween(origin, { lat: spot.y, lng: spot.x });

export function formatDistance(m) {
  if (m < 950) return `${Math.max(10, Math.round(m / 10) * 10)} m`;
  return `${(m / 1000).toFixed(m < 9950 ? 1 : 0).replace(/\.0$/, '')} km`;
}

// Straight-line distance plus a quarter for corners, at an unhurried 80 m a minute.
export const walkMinutes = (m) => Math.max(1, Math.round((m * 1.25) / 80));

// ---------------------------------------------------------------- filtering

const TREAT_CATS = new Set(['cafe', 'dessert', 'drinks']);
const NOT_A_MEAL = new Set(['cafe', 'dessert', 'drinks', 'bar']);
const MEAL_TYPES = new Set(['hawker', 'foodcourt', 'coffeeshop', 'restaurant', 'fastfood', 'cafe']);

export function suits(spot, looking) {
  if (looking === 'meal') return MEAL_TYPES.has(spot.t) && !spot.c.every((c) => NOT_A_MEAL.has(c));
  if (looking === 'treat') return ['bakery', 'dessert', 'cafe'].includes(spot.t) || spot.c.some((c) => TREAT_CATS.has(c));
  return true;
}

// Where: a drawn map area wins; otherwise a neighbourhood, or a radius round a point.
export function inPlace(spot, { filters, location, radius }) {
  if (filters.bounds) {
    const [west, south, east, north] = filters.bounds;
    return spot.x >= west && spot.x <= east && spot.y >= south && spot.y <= north;
  }
  if (!location) return true;
  if (location.kind === 'area') return spot.a === location.area;
  return !radius || spotDistance(location, spot) <= radius;
}

// `skip` leaves one group out, which is how the per-option counts are worked out.
export function matches(spot, context, skip = '') {
  const { filters, schedules, clock } = context;
  if (!inPlace(spot, context)) return false;
  if (skip !== 'cats' && filters.cats.length && !filters.cats.some((c) => spot.c.includes(c))) return false;
  if (skip !== 'types' && filters.types.length && !filters.types.includes(spot.t)) return false;
  for (const need of filters.needs) if (!spot.f.includes(need)) return false;
  if (filters.openNow) {
    const { state } = openStatus(spot, schedules, clock);
    if (state !== 'open' && state !== 'closing') return false;
  }
  return true;
}

// What the table may land on: never a place known to be shut right now.
export function pickable(spots, context, looking, hidden = new Set()) {
  const chosen = context.filters.cats.length || context.filters.types.length;
  return spots.filter((spot) => {
    if (hidden.has(spot.id) || !matches(spot, context)) return false;
    if (!chosen && !suits(spot, looking)) return false;
    const { state } = openStatus(spot, context.schedules, context.clock);
    return state !== 'closed' && state !== 'shut';
  });
}

export const randomInt = (n) => {
  const box = new Uint32Array(1);
  const limit = Math.floor(2 ** 32 / n) * n;
  do globalThis.crypto.getRandomValues(box);
  while (box[0] >= limit);
  return box[0] % n;
};

// Deal up to `size` places, leaving out recent picks when possible. For a varied
// table: one per chain, two per cuisine and one of unlisted cuisine, if the pool allows.
export function deal(pool, size = 8, avoid = new Set()) {
  const fresh = pool.filter((s) => !avoid.has(s.id));
  const source = (fresh.length >= size ? fresh : pool).slice();
  const out = [];
  const names = new Set();
  const cuisines = {};
  const spare = [];
  for (let i = 0; i < source.length && out.length < size; i++) {
    const j = i + randomInt(source.length - i);
    [source[i], source[j]] = [source[j], source[i]];
    const key = source[i].n.toLowerCase();
    const cuisine = source[i].c[0];
    if (names.has(key) || (cuisines[cuisine] ?? 0) >= (cuisine === 'other' ? 1 : 2)) spare.push(source[i]);
    else {
      names.add(key);
      cuisines[cuisine] = (cuisines[cuisine] ?? 0) + 1;
      out.push(source[i]);
    }
  }
  // Too few cuisines to be picky: still use different chains first, then anything.
  for (const strict of [true, false]) {
    for (let i = 0; i < spare.length && out.length < size; i++) {
      const key = spare[i].n.toLowerCase();
      if (strict && names.has(key)) continue;
      names.add(key);
      out.push(...spare.splice(i--, 1));
    }
  }
  return out;
}

// ---------------------------------------------------------------- links

export const directionsUrl = (spot) =>
  `https://www.google.com/maps/dir/?api=1&destination=${spot.y},${spot.x}`;

export function googleSearchUrl(spot, areaName) {
  const postcode = spot.ad?.match(/\b\d{6}\b/)?.[0];
  const query = `${spot.n}, ${postcode ? `Singapore ${postcode}` : `${areaName}, Singapore`}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export const appleMapsUrl = (spot) =>
  `https://maps.apple.com/?daddr=${spot.y},${spot.x}&q=${encodeURIComponent(spot.n)}`;

export function sourceUrl(spot) {
  const match = spot.id.match(/^([nwr])(\d+)$/);
  if (!match) return 'https://data.gov.sg/datasets/d_4a086da0a5553be1d89383cd90d07ecd/view';
  return `https://www.openstreetmap.org/${{ n: 'node', w: 'way', r: 'relation' }[match[1]]}/${match[2]}`;
}

// Cuisines that read naturally in front of "restaurant" or "café".
const ADJECTIVE = {
  local: 'Local', chinese: 'Chinese', malay: 'Malay & Indonesian', indian: 'Indian', japanese: 'Japanese',
  korean: 'Korean', seasia: 'Thai & Viet', western: 'Western', italian: 'Pizza & pasta',
  mideast: 'Middle Eastern', seafood: 'Seafood',
};

export function describe(spot, areaName) {
  const type = TYPE[spot.t].label;
  const cuisine = spot.c[0];
  if (['hawker', 'foodcourt', 'coffeeshop', 'bakery', 'bar'].includes(spot.t)) return `${type} in ${areaName}`;
  if (cuisine === 'drinks') return `Bubble tea and drinks in ${areaName}`;
  const lead = ADJECTIVE[cuisine] ? `${ADJECTIVE[cuisine]} ${type.toLowerCase()}` : type;
  return `${lead} in ${areaName}`;
}

export const normalise = (text) => text.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase();
