// Map of whatever the filters leave. MapLibre is only fetched when first opened.
import { CATEGORIES } from './logic.js';
import { icon, plural, placeCard, toast } from './ui.js';

const LIB = 'https://cdn.jsdelivr.net/npm/maplibre-gl@4.7.1/dist/maplibre-gl';
const STYLE = (dark) => `https://tiles.openfreemap.org/styles/${dark ? 'fiord' : 'positron'}`;
const SINGAPORE = [[103.6, 1.21], [104.05, 1.475]];

let library;
function loadLibrary() {
  library ??= new Promise((resolve, reject) => {
    const css = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: `${LIB}.css` });
    const script = Object.assign(document.createElement('script'), { src: `${LIB}.js` });
    script.onload = () => resolve(window.maplibregl);
    script.onerror = () => {
      library = undefined;
      script.remove();
      reject(new Error('offline'));
    };
    document.head.append(css, script);
  });
  return library;
}

export function createMapView(root, app, { onOpen, onPickHere, onLocate }) {
  root.innerHTML = `
    <div class="map-canvas"></div>
    <p class="map-message" role="status">Loading the map…</p>
    <p class="map-count"></p>
    <button type="button" class="map-locate" aria-label="Show where I am">${icon('locate')}</button>
    <div class="map-bottom">
      <div class="map-card" hidden></div>
      <button type="button" class="button yolk map-pick">${icon('table')}Pick from this area</button>
    </div>`;
  const message = root.querySelector('.map-message');
  const card = root.querySelector('.map-card');
  const pickButton = root.querySelector('.map-pick');
  const count = root.querySelector('.map-count');

  let map;
  let ready = false;
  let spots = [];
  let me;
  let focus = ''; // which location the camera was last moved for
  let starting = false;

  const features = () => ({
    type: 'FeatureCollection',
    features: spots.map((s) => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [s.x, s.y] }, properties: { id: s.id, cat: s.c[0] } })),
  });

  function showCard(spot) {
    card.hidden = false;
    card.innerHTML = placeCard(spot, app.context());
    card.querySelector('.map-card-main').addEventListener('click', () => onOpen(spot));
  }

  function addLayers() {
    if (map.getSource('spots')) return;
    map.addSource('spots', { type: 'geojson', data: features(), cluster: true, clusterRadius: 46, clusterMaxZoom: 15 });
    map.addLayer({
      id: 'clusters', type: 'circle', source: 'spots', filter: ['has', 'point_count'],
      paint: {
        'circle-color': '#0B6254', 'circle-stroke-color': '#FFC53A', 'circle-stroke-width': 2.5,
        'circle-radius': ['step', ['get', 'point_count'], 16, 25, 20, 150, 25, 800, 31],
      },
    });
    map.addLayer({
      id: 'cluster-count', type: 'symbol', source: 'spots', filter: ['has', 'point_count'],
      layout: { 'text-field': '{point_count_abbreviated}', 'text-font': ['Noto Sans Bold'], 'text-size': 13, 'text-allow-overlap': true },
      paint: { 'text-color': '#FFFFFF' },
    });
    map.addLayer({
      id: 'points', type: 'circle', source: 'spots', filter: ['!', ['has', 'point_count']],
      paint: {
        'circle-color': ['match', ['get', 'cat'], ...CATEGORIES.flatMap((c) => [c.id, c.color]), '#7F958E'],
        'circle-radius': ['interpolate', ['linear'], ['zoom'], 11, 5, 17, 11],
        'circle-stroke-color': '#FFFFFF', 'circle-stroke-width': 2,
      },
    });
  }

  function aim(animate) {
    if (!ready) return;
    const { location, radius, filters } = app.context();
    const key = JSON.stringify([location, radius, filters.bounds]);
    if (key === focus) return;
    focus = key;
    me?.remove();
    me = undefined;
    if (location && location.kind !== 'area') {
      const dot = document.createElement('div');
      dot.className = location.kind === 'gps' ? 'map-me' : 'map-station';
      if (location.kind === 'station') dot.textContent = location.name.split(' ').pop();
      // The station label sits above the point so it does not cover the food around it.
      const place = location.kind === 'station' ? { anchor: 'bottom', offset: [0, -22] } : {};
      me = new window.maplibregl.Marker({ element: dot, ...place }).setLngLat([location.lng, location.lat]).addTo(map);
    }
    if (filters.bounds) return;
    if (!location) map.fitBounds(SINGAPORE, { padding: 12, animate });
    else {
      const zoom = location.kind === 'area' ? 13.6 : !radius || radius > 2000 ? 12.8 : radius > 1000 ? 13.6 : radius > 500 ? 14.6 : 15.6;
      map[animate ? 'easeTo' : 'jumpTo']({ center: [location.lng, location.lat], zoom });
    }
  }

  async function start() {
    if (map || starting) return;
    starting = true;
    message.hidden = false;
    message.textContent = 'Loading the map…';
    try {
      const gl = await loadLibrary();
      const dark = matchMedia('(prefers-color-scheme: dark)').matches;
      map = new gl.Map({
        container: root.querySelector('.map-canvas'), style: STYLE(dark), bounds: SINGAPORE,
        attributionControl: false, dragRotate: false, pitchWithRotate: false,
      });
      map.touchZoomRotate.disableRotation();
      map.addControl(new gl.AttributionControl({ compact: true }), 'bottom-left');
      // The base style names a few images it does not ship.
      map.on('styleimagemissing', (e) => map.addImage(e.id, { width: 1, height: 1, data: new Uint8Array(4) }));
      map.on('load', () => {
        ready = true;
        message.hidden = true;
        addLayers();
        aim(false);
      });
      map.on('error', (e) => {
        if (!ready && /style|fetch/i.test(e.error?.message ?? '')) message.textContent = 'The map needs a connection. The other tabs still work.';
      });
      map.on('click', 'clusters', async (e) => {
        const feature = e.features[0];
        const zoom = await map.getSource('spots').getClusterExpansionZoom(feature.properties.cluster_id);
        map.easeTo({ center: feature.geometry.coordinates, zoom: zoom + 0.3 });
      });
      map.on('click', 'points', (e) => showCard(app.data.byId.get(e.features[0].properties.id)));
      map.on('click', (e) => {
        if (!map.getLayer('points') || !map.queryRenderedFeatures(e.point, { layers: ['points', 'clusters'] }).length) card.hidden = true;
      });
    } catch {
      message.textContent = 'The map needs a connection. The other tabs still work.';
    } finally {
      starting = false;
    }
  }

  pickButton.addEventListener('click', () => {
    if (!ready) return toast('The map is still loading.');
    const b = map.getBounds();
    onPickHere([b.getWest(), b.getSouth(), b.getEast(), b.getNorth()]);
  });
  root.querySelector('.map-locate').addEventListener('click', onLocate);

  return {
    show(next) {
      this.update(next);
      start();
      requestAnimationFrame(() => {
        map?.resize();
        aim(true);
      });
    },
    update(next) {
      spots = next;
      count.textContent = plural(spots.length, 'place');
      card.hidden = true;
      if (ready) {
        map.getSource('spots')?.setData(features());
        aim(true);
      }
    },
  };
}
