'use strict';

const caféFeed = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vQW0DFW6_1-P8M1UJKmLsjZyWORsA4zZBR7l-ux4AFQ6Cgjb1DwH5APhcNnQU9JDT3BGG3vozt-1BAd/pub?gid=2381094&single=true&output=csv';

function parseCaféCSV(text) {
  const rows = [];
  let row = [], cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '"') {
      if (quoted && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else {
        quoted = !quoted;
      }
    } else if (!quoted && ch === ',') {
      row.push(cell);
      cell = '';
    } else if (!quoted && (ch === '\r' || ch === '\n')) {
      rows.push([...row, cell]);
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  if (quoted) throw new Error('Incomplete café CSV');
  if (row.length || cell) rows.push([...row, cell]);
  return rows;
}

function readCafés(text) {
  const [header, ...rows] = parseCaféCSV(text.replace(/^\uFEFF/, ''));
  const expected = ['Name', 'Neighbourhood', 'Address', 'Location', 'Order', 'Notes', 'Instagram URL'];
  if (header?.length !== expected.length || !expected.every((key, i) => key === header[i])) {
    throw new Error('Unexpected café feed columns');
  }
  return rows.flatMap(row => {
    if (row.length !== expected.length) return [];
    const [name, neighbourhood, address, location, order, notes, instagram] = row.map(cell => cell.trim());
    const parts = location.split(',').map(part => part.trim());
    if (!name || parts.length !== 2 || parts.some(part => !part)) return [];
    const [lat, lon] = parts.map(Number);
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return [];
    return [{name, neighbourhood, address, lat, lon, order, notes, instagram}];
  });
}

const byId = id => document.getElementById(id);
const centre = [-0.115, 51.513];
const defaultZoom = 11.8;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const list = byId('cafe-list');
const status = byId('feed-status');
const detail = byId('cafe-detail');
const mobileGuide = matchMedia('(max-width: 700px)');
const sheetToggle = document.querySelector('.sheet-toggle');
const indexPanel = sheetToggle.closest('.index');
const sheetBody = byId('cafe-sheet-body');
const reset = byId('map-reset');
const items = [];
let map;
let fallbackMap;
let fallbackBounds;
let label;
let active;

function showMapFallback() {
  if (fallbackMap) return;
  if (map) map.remove();
  map = undefined;
  label = undefined;
  try {
    fallbackBounds = L.latLngBounds([[51.39920565, -0.3515625], [51.61801655, 0.087890625]]);
    fallbackMap = L.map('map', {
      zoomControl: false, minZoom: 10, maxZoom: 14, zoomSnap: 0.25,
      scrollWheelZoom: false, maxBounds: fallbackBounds.pad(0.2), maxBoundsViscosity: 1
    }).setView([centre[1], centre[0]], defaultZoom);
    const image = L.imageOverlay('./london-fallback.webp', fallbackBounds, {
      attribution: '<a href="https://openfreemap.org/">OpenFreeMap</a> · © <a href="https://openmaptiles.org/">OpenMapTiles</a> · © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
    }).addTo(fallbackMap);
    image.on('error', () => {
      byId('map-fallback').hidden = false;
      reset.disabled = true;
    });
    L.control.zoom({position: 'topright'}).addTo(fallbackMap);
    for (const item of items) installMarker(item);
    reset.disabled = !items.length;
    if (active) showCafé(active, 'restore');
    else showOverview(true);
  } catch {
    byId('map-fallback').hidden = false;
    reset.disabled = true;
  }
}

try {
  map = new maplibregl.Map({
    container: 'map', style: './london-style.json', center: centre, zoom: defaultZoom,
    minZoom: 9, maxZoom: 17.5, maxBounds: [[-0.575, 51.245], [0.34, 51.76]],
    dragRotate: false, pitchWithRotate: false, touchPitch: false,
    cooperativeGestures: !mobileGuide.matches, attributionControl: false
  });
  map.touchZoomRotate.disableRotation();
  map.addControl(new maplibregl.NavigationControl({showCompass: false}), 'top-right');
  map.addControl(new maplibregl.AttributionControl({compact: true}), 'bottom-right');
  const mapTimer = setTimeout(() => {
    if (map && !map.isStyleLoaded()) showMapFallback();
  }, 14000);
  map.once('load', () => clearTimeout(mapTimer));
} catch {
  showMapFallback();
}

function safeInstagram(input) {
  try {
    const url = new URL(input);
    if (url.protocol === 'https:' && ['instagram.com', 'www.instagram.com'].includes(url.hostname)
      && !url.username && !url.password) return url.href;
  } catch {
    // Empty or malformed links are simply omitted.
  }
  return '';
}

function showField(id, value) {
  const el = byId(id);
  el.textContent = value;
  el.hidden = !value;
}

function showCafé(item, source) {
  if (active) {
    active.fallbackPin?.closeTooltip();
    active.markerButton?.setAttribute('aria-pressed', 'false');
    active.listButton.setAttribute('aria-pressed', 'false');
  }
  active = item;
  const {café} = item;
  item.markerButton?.setAttribute('aria-pressed', 'true');
  item.listButton.setAttribute('aria-pressed', 'true');

  showField('cafe-title', café.name);
  showField('cafe-neighbourhood', café.neighbourhood);
  showField('cafe-address', café.address);
  showField('cafe-notes', café.notes);
  const orders = café.order.split(';').map(order => order.trim()).filter(Boolean);
  const orderList = byId('cafe-order-items');
  orderList.replaceChildren(...orders.map(order => {
    const entry = document.createElement('li');
    entry.textContent = order;
    return entry;
  }));
  byId('cafe-order').hidden = !orders.length;
  byId('directions').href = 'https://www.google.com/maps/dir/?api=1&destination='
    + encodeURIComponent(café.lat + ',' + café.lon);
  const instagram = byId('cafe-instagram');
  const instagramURL = safeInstagram(café.instagram);
  instagram.hidden = !instagramURL;
  if (instagramURL) instagram.href = instagramURL;
  else instagram.removeAttribute('href');
  detail.hidden = false;
  if (mobileGuide.matches) {
    setSheetOpen(true);
    sheetBody.scrollTop = 0;
  }

  if (map) {
    const position = [café.lon, café.lat];
    label?.remove();
    const caption = document.createElement('span');
    caption.className = 'cafe-marker-label';
    caption.textContent = café.name;
    label = new maplibregl.Marker({element: caption, anchor: 'bottom', offset: [0, -22]})
      .setLngLat(position).addTo(map);
    if (source !== 'map' || mobileGuide.matches) {
      const view = {center: position, zoom: Math.max(map.getZoom(), source === 'map' ? map.getZoom() : source === 'restore' ? 12.4 : 13.5)};
      if (source === 'restore' || reducedMotion.matches) map.jumpTo(view);
      else map.easeTo({...view, duration: 420});
    }
  }
  if (fallbackMap && item.fallbackPin) {
    const caption = document.createElement('span');
    caption.textContent = café.name;
    item.fallbackPin.unbindTooltip().bindTooltip(caption, {
      permanent: true, direction: 'top', offset: [0, -9], className: 'fix-leaflet-label'
    }).openTooltip();
    if (source !== 'map' || mobileGuide.matches) {
      fallbackMap.setView([café.lat, café.lon], source === 'map' ? fallbackMap.getZoom() : source === 'restore' ? 12.25 : 13.25, {animate: false});
    }
  }
}

function addCafé(café) {
  const row = document.createElement('li');
  const listButton = document.createElement('button');
  listButton.type = 'button';
  listButton.textContent = café.name;
  listButton.setAttribute('aria-pressed', 'false');
  row.append(listButton);
  list.append(row);
  const item = {café, row, listButton, markerButton: null, marker: null};
  listButton.addEventListener('click', () => showCafé(item, 'list'));

  installMarker(item);
  items.push(item);
}

function installMarker(item) {
  const {café} = item;
  if (!map && !fallbackMap) return;
  if (fallbackMap && !fallbackBounds.contains([café.lat, café.lon])) return;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'cafe-marker';
  button.setAttribute('aria-label', café.name);
  button.setAttribute('aria-pressed', String(active === item));
  button.append(document.createElement('span'));
  button.addEventListener('click', event => {
    event.stopPropagation();
    showCafé(item, 'map');
  });
  item.markerButton = button;
  if (map) {
    item.marker = new maplibregl.Marker({element: button}).setLngLat([café.lon, café.lat]).addTo(map);
  } else {
    const icon = L.divIcon({html: button, className: 'fix-leaflet-marker', iconSize: [44, 44], iconAnchor: [22, 22]});
    item.fallbackPin = L.marker([café.lat, café.lon], {icon, keyboard: false}).addTo(fallbackMap);
  }
}

function showOverview(immediate = false) {
  if (fallbackMap) {
    const locations = items.filter(item => item.fallbackPin).map(({café}) => [café.lat, café.lon]);
    if (locations.length > 1) fallbackMap.fitBounds(locations, {padding: [48,48], maxZoom: 13.5, animate: !immediate && !reducedMotion.matches});
    else fallbackMap.setView(locations[0] || [centre[1], centre[0]], defaultZoom);
    return;
  }
  if (!map) return;
  if (items.length < 2) {
    const café = items[0]?.café;
    map.jumpTo({center: café ? [café.lon, café.lat] : centre, zoom: defaultZoom});
    return;
  }
  const bounds = new maplibregl.LngLatBounds();
  for (const {café} of items) bounds.extend([café.lon, café.lat]);
  map.fitBounds(bounds, {padding: 65, maxZoom: 13.5, duration: immediate || reducedMotion.matches ? 0 : 450});
}
reset.addEventListener('click', () => {
  if (active) {
    active.fallbackPin?.unbindTooltip();
    active.markerButton?.setAttribute('aria-pressed', 'false');
    active.listButton.setAttribute('aria-pressed', 'false');
    active = undefined;
  }
  label?.remove();
  label = undefined;
  detail.hidden = true;
  if (mobileGuide.matches) setSheetOpen(false);
  showOverview();
});

byId('cafe-search').addEventListener('input', event => {
  const query = event.target.value.trim().toLocaleLowerCase('en-GB');
  let matches = 0;
  for (const {café, row} of items) {
    row.hidden = ![café.name, café.neighbourhood].join(' ').toLocaleLowerCase('en-GB').includes(query);
    if (!row.hidden) matches++;
  }
  status.textContent = matches ? '' : 'No cafés match that search.';
});

async function loadFeed() {
  try {
    const response = await fetch(caféFeed, {credentials: 'omit', cache: 'no-cache', signal: AbortSignal.timeout(12000)});
    if (!response.ok) throw new Error('Café feed unavailable');
    const cafés = readCafés(await response.text());
    if (!cafés.length) {
      status.textContent = 'No cafés are published yet.';
      return;
    }
    cafés.sort((a, b) => a.name.localeCompare(b.name, 'en-GB'));
    for (const café of cafés) addCafé(café);
    byId('cafe-count').textContent = cafés.length === 1 ? '1 café' : cafés.length + ' cafés';
    byId('sheet-count').textContent = byId('cafe-count').textContent;
    byId('cafe-search-box').hidden = cafés.length < 5;
    reset.disabled = !map && !fallbackMap;
    status.textContent = '';
    showOverview(true);
  } catch {
    status.textContent = 'The café list is temporarily unavailable. Refresh to try again, or view The Fix on Instagram.';
  }
}

function resizeMap() {
  map?.resize();
  fallbackMap?.invalidateSize({pan: false, debounceMoveend: true});
}

function setSheetOpen(open) {
  if (indexPanel.dataset.sheetOpen === String(open)) return;
  if (!open && sheetBody.contains(document.activeElement)) sheetToggle.focus();
  indexPanel.dataset.sheetOpen = String(open);
  sheetToggle.setAttribute('aria-expanded', String(open));
  resizeMap();
}

let swipeStart;
let ignoreClickUntil = 0;
sheetToggle.addEventListener('pointerdown', event => {
  if (event.pointerType !== 'touch' || !event.isPrimary) return;
  swipeStart = {id: event.pointerId, x: event.clientX, y: event.clientY};
  sheetToggle.setPointerCapture(event.pointerId);
});
sheetToggle.addEventListener('pointerup', event => {
  if (swipeStart?.id !== event.pointerId) return;
  const dx = event.clientX - swipeStart.x;
  const dy = event.clientY - swipeStart.y;
  swipeStart = undefined;
  if (Math.abs(dy) < 28 || Math.abs(dy) <= Math.abs(dx)) return;
  ignoreClickUntil = performance.now() + 350;
  setSheetOpen(dy < 0);
});
sheetToggle.addEventListener('pointercancel', () => { swipeStart = undefined; });
sheetToggle.addEventListener('click', event => {
  if (event.detail && performance.now() < ignoreClickUntil) return;
  setSheetOpen(indexPanel.dataset.sheetOpen !== 'true');
});
indexPanel.addEventListener('keydown', event => {
  if (event.key === 'Escape' && mobileGuide.matches && indexPanel.dataset.sheetOpen === 'true') {
    setSheetOpen(false);
    sheetToggle.focus();
  }
});
new ResizeObserver(resizeMap).observe(byId('map'));

loadFeed();

const headerTime = document.querySelector('.site-header time');
const londonTime = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/London', hour: '2-digit', minute: '2-digit'
});
function updateHeaderClock() {
  const time = londonTime.format(new Date());
  const [hours, minutes] = time.split(':').map(Number);
  headerTime.textContent = time;
  headerTime.parentElement.style.setProperty('--hr', (hours * 30 + minutes / 2 + 180) + 'deg');
  headerTime.parentElement.style.setProperty('--min', (minutes * 6 + 180) + 'deg');
}
updateHeaderClock();
setInterval(updateHeaderClock, 15000);

for (const trigger of document.querySelectorAll('.site-header [data-open]')) {
  const dialog = byId(trigger.dataset.open + '-panel');
  trigger.addEventListener('click', () => dialog.showModal());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
}
