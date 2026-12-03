// What this phone remembers. Team features would sit beside this, keyed by the
// same spot ids ("n123" from OpenStreetMap, "hc:..." for hawker centres).
import { emptyFilters, sgClock } from './logic.js';

const KEY = 'makan-where:v1';

const fresh = () => ({
  favourites: [],
  history: [], // [{ id, at }], newest first
  skipped: { date: '', ids: [] },
  location: null, // { kind: 'gps' | 'station' | 'area', name, lat, lng, area? }
  radius: 1000,
  looking: 'meal',
  filters: emptyFilters(),
});

function read() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (!saved) return fresh();
    // A drawn map area and "open now" are for the moment, not for next week.
    return { ...fresh(), ...saved, filters: { ...emptyFilters(), ...saved.filters, bounds: null, openNow: false } };
  } catch {
    return fresh();
  }
}

export const memory = read();

export function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(memory));
  } catch {
    // Private browsing: carry on without remembering.
  }
}

export const isFavourite = (id) => memory.favourites.includes(id);

export function toggleFavourite(id) {
  const on = !isFavourite(id);
  memory.favourites = on ? [id, ...memory.favourites] : memory.favourites.filter((f) => f !== id);
  save();
  return on;
}

export function remember(id) {
  memory.history = [{ id, at: Date.now() }, ...memory.history.filter((h) => h.id !== id)].slice(0, 20);
  save();
}

export function skippedToday() {
  return new Set(memory.skipped.date === sgClock().date ? memory.skipped.ids : []);
}

export function skip(id) {
  memory.skipped = { date: sgClock().date, ids: [...skippedToday().add(id)] };
  save();
}

export function unskip(id) {
  memory.skipped = { date: sgClock().date, ids: [...skippedToday()].filter((s) => s !== id) };
  save();
}
