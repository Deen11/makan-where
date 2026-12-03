import { CATEGORY, TYPE, normalise } from './logic.js';

export async function loadData() {
  // Logos are an extra: without that file every place shows its initials.
  const [reply, logos] = await Promise.all([
    fetch('data/spots.json'),
    fetch('data/logos.json').then((r) => (r.ok ? r.json() : null)).catch(() => null),
  ]);
  if (!reply.ok) throw new Error(`spots.json: ${reply.status}`);
  const data = await reply.json();
  data.byId = new Map();
  data.logoSources = logos?.sources ?? [];
  for (const spot of data.spots) {
    const logo = logos?.spots[spot.id];
    if (logo !== undefined) {
      spot.logo = logos.files[logo];
      spot.logoFrom = logos.sources[logo];
    }
    spot.areaName = data.areas[spot.a][0];
    spot.search = normalise([
      spot.n, spot.z, spot.ad, spot.areaName, TYPE[spot.t].label, ...spot.c.map((c) => CATEGORY[c].label),
      data.stations[spot.m[0]][0],
    ].filter(Boolean).join(' '));
    data.byId.set(spot.id, spot);
  }
  data.areaCounts = data.areas.map(() => 0);
  for (const spot of data.spots) data.areaCounts[spot.a]++;
  return data;
}
