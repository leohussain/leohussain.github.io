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
  const page = Object.hasOwn(pageNames, hash) ? hash : 'intro';
  if (dialog.open) dialog.close();
  document.body.dataset.page = page;
  document.title = page === 'intro' ? homeTitle : pageNames[page] + ' — Leo Hussain';
  for (const section of all('main > section')) section.hidden = section.id !== page;
  starfield.setActive(page === 'intro');
  const heading = $('main > section:not([hidden]) h1');
  heading.tabIndex = -1;
  heading.focus({preventScroll:true});
  window.scrollTo(0,0);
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

// Sample neighbourhoods only. No venues or recommendations are implied.
const samples=[
  ['Notting Hill',51.511,-.199],['Camden Town',51.539,-.142],
  ['Soho',51.515,-.139],['Covent Garden',51.511,-.121],
  ['Shoreditch',51.526,-.078],['London Bridge',51.505,-.087],
  ['South Kensington',51.495,-.174],['Bermondsey',51.498,-.067]
];
let london;
function initLondon(){
  if(location.hash!=='#the-fix')return;
  if(london){london.invalidateSize();return}
  const district=$('#district');
  london=L.map('london',{fadeAnimation:false,minZoom:9,maxZoom:19,maxBounds:[[51.23,-.57],[51.78,.34]],zoomSnap:.25});
  const markers=L.featureGroup().addTo(london);
  const icon=L.divIcon({className:'coffee-pin',iconSize:[36,36],iconAnchor:[18,41],popupAnchor:[0,-42],
    html:'<svg viewBox="0 0 32 32" aria-hidden="true"><use href="#cup"/></svg>'});
  const pins=samples.map(([name,lat,lon],i)=>{
    district.add(new Option(name,String(i)));
    const marker=L.marker([lat,lon],{icon,title:name+' · Sample pin',riseOnHover:true})
      .bindPopup('<strong>'+name+'</strong><br>Placeholder pin · London<br><a href="'+$('#highlight').href+'" target="_blank" rel="noopener">See the Instagram highlight ↗</a>')
      .addTo(markers);
    marker.on('popupopen',()=>district.value=String(i));
    marker.on('popupclose',()=>{if(district.value===String(i))district.value=''});
    return marker;
  });
  function reset(){
    london.closePopup();
    district.value='';
    london.fitBounds(markers.getBounds(),{paddingTopLeft:[42,85],paddingBottomRight:[42,50],maxZoom:13,animate:false});
  }
  reset();
  $('#reset-map').onclick=reset;
  district.onchange=()=>{
    if(!district.value)return reset();
    const pin=pins[Number(district.value)];
    london.setView(pin.getLatLng(),Math.min(15,london.getMaxZoom()),{animate:false});
    pin.openPopup();
  };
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

const works=all('.folio button');
works.forEach((work,index)=>work.onclick=()=>{
  show('<div id="spread-view"></div><h2 id="dialog-title" dir="auto" aria-live="polite"></h2><div class="browse"><button aria-label="Previous artwork">←</button><span></span><button aria-label="Next artwork">→</button></div>', 'exhibit');
  function turn(step){
    index=(index+step+works.length)%works.length;
    const active=works[index];
    $('#spread-view').replaceChildren(active.querySelector('.spread').cloneNode(true));
    $('#dialog-title').textContent=active.querySelector('b').textContent;
    $('.exhibit .browse span').textContent=(index+1)+' / '+works.length;
  }
  $('.exhibit .browse button:first-child').onclick=()=>turn(-1);
  $('.exhibit .browse button:last-child').onclick=()=>turn(1);
  const view=$('#spread-view');
  let start;
  view.ontouchstart=e=>start=e.touches.length===1?e.touches[0]:null;
  view.ontouchend=e=>{
    if(!start || window.visualViewport?.scale>1)return;
    const end=e.changedTouches[0], dx=end.clientX-start.clientX;
    if(Math.abs(dx)>Math.max(45,Math.abs(end.clientY-start.clientY)))turn(dx<0?1:-1);
    start=null;
  };
  index=works.indexOf(work);
  turn(0);
});
