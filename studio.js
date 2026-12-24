'use strict';
const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const dialog = $('dialog');
const content = $('#content');
const homeTitle = document.title;
const pageNames = {
  intro:homeTitle, home:'Projects', geospatial:'Geospatial', 'art-poetry':'Art & Poetry',
  'simple-folk':'Simple Folk', 'the-fix':'The Fix'
};

function navigate() {
  const hash = location.hash.slice(1);
  const bookLink = hash === 'read-beside-my-grave';
  const page = bookLink ? 'art-poetry' : Object.hasOwn(pageNames, hash) ? hash : 'intro';
  if (dialog.open) dialog.close();
  document.body.dataset.page = page;
  document.title = page === 'intro' ? homeTitle : pageNames[page] + ' — Leo Hussain';
  for (const section of all('main > section')) section.hidden = section.id !== page;
  starfield.setActive(page === 'intro');
  const heading = bookLink ? $('#read-beside-my-grave') : $('main > section:not([hidden]) h1');
  heading.tabIndex = -1;
  heading.focus({preventScroll:true});
  if (bookLink) {
    heading.scrollIntoView({block: 'start'});
  } else {
    window.scrollTo(0,0);
  }
}
window.addEventListener('hashchange',navigate);
navigate();

const londonTime = new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',hour:'2-digit',minute:'2-digit'});
function clock() {
  const now = new Date();
  const t = londonTime.format(now);
  $('time').textContent = t;
  const [h,m] = t.split(':').map(Number);
  $('.clock').style.setProperty('--hr',(h*30 + m/2 + 180)+'deg');
  $('.clock').style.setProperty('--min',(m*6 + 180)+'deg');
  $('#year').textContent = now.getFullYear();
}
clock();
setInterval(clock,15000);

function show(markup,style='') {
  dialog.className = style;
  content.innerHTML = markup;
  dialog.showModal();
  dialog.scrollTop=0;
}
dialog.addEventListener('click',e=>{
  if (e.target === dialog) dialog.close();
});
$('[data-open=about]').onclick = () => show(`<article><small>London, UK</small>
<h2 id="dialog-title">About Leo</h2><p>I’m Leo Hussain. I started out in graphic design before studying Geography at King’s College London and GIS at UCL. These days I design and build mapping applications.</p><br>
<p>Away from the map, I’m usually drawing, writing poetry or working on <em>Simple Folk</em>, my illustrated Western. The coffee is a constant.</p></article>`);
$('[data-open=contact]').onclick = () => show(`<article><small>Get in touch</small><h2 id="dialog-title">Contact</h2><p>For geospatial work, find me on LinkedIn. For art, books or a good London coffee tip, send me a message on Instagram.</p><a href="https://www.linkedin.com/in/leohussain/">LinkedIn ↗</a><a href="https://www.instagram.com/leo.hszn/">@leo.hszn ↗</a></article>`);

for (const button of all('.zoom')) {
  const img=button.querySelector('img');
  button.setAttribute('aria-label','Enlarge '+img.alt);
  button.onclick=()=> {
    show('<small id="dialog-title"></small>', 'lightbox');
    content.prepend(img.cloneNode());
    $('#dialog-title').textContent=img.alt;
    if (button.closest('.stills,.volumes')) {
      const group=button.closest('.stills') ? all('.stills img') : all('.volumes img');
      let current=group.indexOf(img);
      const pager=document.createElement('div');
      pager.className='browse';
      pager.innerHTML='<button aria-label="Previous image">←</button><span aria-live="polite"></span><button aria-label="Next image">→</button>';
      content.append(pager);
      function change(step) {
        current=(current+step+group.length)%group.length;
        const active=group[current];
        content.querySelector('img').replaceWith(active.cloneNode());
        $('#dialog-title').textContent=active.alt;
        pager.querySelector('span').textContent=(current+1)+' / '+group.length;
      }
      pager.firstElementChild.onclick=()=>change(-1);
      pager.lastElementChild.onclick=()=>change(1);
      change(0);
    }
  };
}
const tabs=all('#geospatial .filters button');
tabs.forEach((button,i)=>button.onclick=()=>{
  tabs.forEach(tab=>tab.setAttribute('aria-pressed',tab===button));
  $('#geospatial .pending').textContent=button.textContent+' under construction';
});
if (ebook) {
  const link=document.createElement('a');
  link.href=ebook;
  link.download='';
  link.textContent='Download the free ebook ↓';
  link.className='cta';
  $('#edition').replaceChildren(link);
}

$('#enter').onclick=()=>{
  $('.story').focus({preventScroll:true});
  $('.story').scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
};
cast.forEach(person=>{
  const button=document.createElement('button');
  const photo='<img src="media/'+person.id+'.webp" alt="">';
  button.innerHTML=photo+'<strong>'+person.name+'</strong>';
  button.onclick=()=>show(photo+'<article><small>'+person.role+'</small><h2 id="dialog-title">'+person.name+'</h2><p>'+person.bio+'</p></article>','profile');
  $('#portraits').append(button);
});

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

function caféPopup(café) {
  const popup = document.createElement('div');
  const title = document.createElement('strong');
  title.textContent = café.name;
  popup.append(title);

  for (const value of [[café.address, café.neighbourhood].filter(Boolean).join(' · '),
    café.order && 'My order: ' + café.order, café.notes]) {
    if (!value) continue;
    const paragraph = document.createElement('p');
    paragraph.textContent = value;
    popup.append(paragraph);
  }

  if (café.instagram) {
    try {
      const url = new URL(café.instagram);
      if (url.protocol === 'https:' &&
          ['instagram.com', 'www.instagram.com'].includes(url.hostname) &&
          !url.username && !url.password) {
        const link = document.createElement('a');
        link.href = url.href;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.textContent = 'View on Instagram ↗';
        popup.append(link);
      }
    } catch {
      // The other café details are still usable when the Instagram URL is invalid.
    }
  }
  return popup;
}

let london;
function initLondon(){
  if(location.hash!=='#the-fix')return;
  if(london){london.invalidateSize();return}
  const district=$('#district');
  const feedStatus=$('#cafe-status');
  const resetButton=$('#reset-map');
  const londonCentre=[51.5074,-.1278];
  london=L.map('london',{fadeAnimation:false,minZoom:9,maxZoom:19,maxBounds:[[51.23,-.57],[51.78,.34]],zoomSnap:.25});
  const markers=L.featureGroup().addTo(london);
  const icon=L.divIcon({className:'coffee-pin',iconSize:[36,36],iconAnchor:[18,41],popupAnchor:[0,-42],
    html:'<svg viewBox="0 0 32 32" aria-hidden="true"><use href="#cup"/></svg>'});
  const pins=[];
  function reset(){
    london.closePopup();
    district.value='';
    if (!pins.length) {
      london.setView(londonCentre,11,{animate:false});
      return;
    }
    london.fitBounds(markers.getBounds(),{paddingTopLeft:[42,85],paddingBottomRight:[42,50],maxZoom:13,animate:false});
  }
  reset();
  resetButton.onclick=reset;
  district.onchange=()=>{
    if(!district.value)return reset();
    const pin=pins[Number(district.value)];
    if(!pin)return;
    london.setView(pin.getLatLng(),Math.min(15,london.getMaxZoom()),{animate:false});
    pin.openPopup();
  };

  async function loadCafés(){
    try {
      const response=await fetch(caféFeed,{credentials:'omit',cache:'no-cache',signal:AbortSignal.timeout(12000)});
      if(!response.ok)throw new Error('Café feed unavailable');
      for(const café of readCafés(await response.text())){
        const {name,lat,lon}=café;
        const index=String(pins.length);
        district.add(new Option(name,index));
        const marker=L.marker([lat,lon],{icon,alt:name,title:name,riseOnHover:true})
          .bindPopup(caféPopup(café))
          .addTo(markers);
        marker.on('popupopen',()=>district.value=index);
        marker.on('popupclose',()=>{if(district.value===index)district.value=''});
        pins.push(marker);
      }
      if(!pins.length){
        feedStatus.textContent='No cafés are published yet.';
        return;
      }
      district.disabled=false;
      resetButton.disabled=false;
      feedStatus.textContent='';
      reset();
    } catch {
      feedStatus.textContent='The café list is temporarily unavailable. Refresh to try again, or see The Fix on Instagram.';
    }
  }
  loadCafés();
  new ResizeObserver(()=>{if(!$('#the-fix').hidden)london.invalidateSize()}).observe($('#london'));
  const tiles=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
    attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>',maxZoom:19
  });
  // Keep the locally bundled vector geography usable offline.
  let loaded=false;
  const status=document.querySelector("#tile-status");
  const delay=setTimeout(()=>{status.textContent="Loading London streets…";status.hidden=false},1200);
  tiles.once("tileload",()=>{loaded=true;clearTimeout(delay);status.hidden=true});
  tiles.once('load',()=>{
    if(loaded)return;
    queueMicrotask(()=>london.removeLayer(tiles));
    clearTimeout(delay);status.textContent="Street map unavailable. Showing boroughs.";status.hidden=false;
    const coord=(x,y)=>[51.70-y/1605,x/1000-.52];
    for(const [name,x,y,path] of boroughs){
      const ring=path.slice(1,-1).split(' ').map(p=>coord(...p.split(',')));
      L.polygon(ring,{weight:1,color:'#a99983',fillColor:'#f9f4e9',fillOpacity:1,interactive:false}).addTo(london);
      L.marker(coord(x,y),{icon:L.divIcon({className:'area-name',html:name,iconSize:[100,18]}),interactive:false,keyboard:false,zIndexOffset:-2000}).addTo(london);
    }
    london.attributionControl.addAttribution('<a href="https://github.com/microsoft/fabric-samples/blob/main/docs-samples/real-time-intelligence/london-boroughs.geojson">Boroughs © Microsoft</a>');
    london.setMaxZoom(15);
  });
  tiles.addTo(london);
}
window.addEventListener('hashchange',initLondon);
initLondon();

dialog.addEventListener('keydown',e=>{
  if (e.key==='ArrowLeft') content.querySelector('.browse button:first-child')?.click();
  if (e.key==='ArrowRight') content.querySelector('.browse button:last-child')?.click();
});
