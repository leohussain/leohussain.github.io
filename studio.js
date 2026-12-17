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
    if (button.closest('.maps')) {
      const original = document.createElement('a');
      original.href='https://www.leohussain.com/images/'+img.getAttribute('src').split('/').pop().replace('.webp','.png');
      original.textContent='Full resolution ↗';
      original.target='_blank';
      original.rel='noopener';
      $('#dialog-title').append(' · ',original);
    }
  };
}
const tabs=all('#geospatial .filters button');
tabs.forEach((button,i)=>button.onclick=()=>{
  tabs.forEach(tab=>tab.setAttribute('aria-pressed',tab===button));
  all('#geospatial .gallery,#geospatial .feature').forEach((view,index)=>view.hidden=index!==i);
});
$('#layer').onchange = e => $('.sample img').src='media/'+e.target.value+'.webp';
$('.sample input').oninput = e => $('.sample img').style.opacity=e.target.value/100;
$('#locate').onsubmit = e => {
  e.preventDefault();
  const point = all('#locate input').map(i=>i.valueAsNumber).join(',');
  window.open('https://www.google.com/maps/@?api=1&map_action=pano&viewpoint='+encodeURIComponent(point),'_blank','noopener');
};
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

// Local vector map. The borough selector provides the keyboard equivalent of the SVG.
const map=$('#london'), district=$('#district'), results=$('#results');
const NS='http://www.w3.org/2000/svg';
function svg(tag,attrs) {
  const node=document.createElementNS(NS,tag);
  for (const [key,value] of Object.entries(attrs)) node.setAttribute(key,value);
  map.append(node);
  return node;
}
let box=[0,0,860,660], category='', dragged=false, start;
function setView(x,y,w,h) {
  const clamp=(n,lo,hi)=>Math.min(Math.max(n,lo),hi);
  box=[clamp(x,-w/3,860-w*2/3),clamp(y,-h/3,660-h*2/3),w,h];
  map.setAttribute('viewBox',box.join(' '));
}
function zoom(factor) {
  const [x,y,w,h]=box;
  const width=Math.max(32,Math.min(w*factor,860));
  const height=width*660/860;
  setView(x+(w-width)/2,y+(h-height)/2,width,height);
}
function point(e) {
  return new DOMPoint(e.clientX,e.clientY).matrixTransform(start.matrix);
}
map.onpointerdown=e=>{
  dragged=false;
  start={box, matrix:map.getScreenCTM().inverse()};
  start.p=point(e);
  e.target.setPointerCapture(e.pointerId);
};
map.onpointermove=e=>{
  if (!start) return;
  const p=point(e), dx=p.x-start.p.x, dy=p.y-start.p.y;
  if (Math.hypot(dx,dy)>start.box[2]*.008) dragged=true;
  if (dragged) setView(start.box[0]-dx,start.box[1]-dy,start.box[2],start.box[3]);
};
map.onpointerup=map.onpointercancel=()=>start=null;
const controls=all('.tools button');
controls[0].onclick=()=>zoom(.65);
controls[1].onclick=()=>zoom(1/.65);
controls[2].onclick=()=>{district.value='';category='';selectDistrict()};
const areas=boroughs.map(([name,x,y,d])=>{
  district.add(new Option(name,name));
  const path=svg('path',{d});
  path.onclick=()=>{if(!dragged){district.value=name;selectDistrict()}};
  return {name,x,y,path};
});
for(const {name,x,y} of areas) {
  const label=svg('text',{x,y});
  const short={'Hammersmith and Fulham':'H&F','Kensington and Chelsea':'K&C','City of London':'City'};
  const lines=(short[name]||name).replace(' and ',' & ').split(/ (?=[A-Z])/);
  lines.forEach((line,i)=>{
    const node=document.createElementNS(NS,'tspan');
    node.setAttribute('x',x);
    node.setAttribute('dy',i?11:(1-lines.length)*5+3);
    node.textContent=line;
    label.append(node);
  });
}
function selectDistrict(){
  for(const {name,x,y,path} of areas) {
    const active=name===district.value;
    path.classList.toggle('selected',active);
    if(active) setView(x-155,y-119,310,238);
  }
  if(!district.value)setView(0,0,860,660);
  renderPlaces();
}
district.onchange=selectDistrict;
function openPlace(place) {
  show('<article><small></small><h2 id="dialog-title"></h2><p></p></article>');
  const article=$('#content article');
  $('#dialog-title').textContent=place.name;
  $('#content small').textContent=place.category+' / '+place.borough;
  $('#content p').textContent=place.note||'';
  if(place.storyImage) {
    const img=new Image();
    img.alt=place.name+' — The Fix story';
    img.src=place.storyImage;
    article.append(img);
  }
  const link=$('#highlight').cloneNode();
  link.removeAttribute('id');
  link.removeAttribute('class');
  if(place.storyURL){
    link.href=place.storyURL;
    link.textContent='View the story ↗';
  }
  const directions=document.createElement('a');
  directions.href='https://www.google.com/maps/search/?api=1&query='+place.lat+','+place.lon;
  directions.textContent='Open in Maps ↗';
  article.append(link,directions);
}
function renderPlaces(){
  all('#london circle').forEach(node=>node.remove());
  results.replaceChildren();
  all('#categories button').forEach(b=>b.setAttribute('aria-pressed',b.value===category));
  const visible=places.filter(p=>(!district.value||p.borough===district.value)&&(!category||p.category===category));
  if (!visible.length) results.textContent=places.length?'No matches here yet.':'I’m mapping the archive, one café at a time. For now, the full collection is on Instagram.';
  for(const place of visible) {
    const pin=svg('circle',{cx:(place.lon+.52)*1000,cy:(51.7-place.lat)*1605,r:district.value?4:7});
    pin.onclick=()=>{if(!dragged)openPlace(place)};
    const b=document.createElement('button');
    b.textContent=place.name+' · '+place.borough+' ↗';
    b.onclick=()=>openPlace(place);
    results.append(b);
  }
}
const categories=new Set(places.map(p=>p.category));
if(categories.size>1) for(const key of ['',...categories]) {
  const b=document.createElement('button');
  b.value=key;
  b.textContent=key||'All';
  b.onclick=()=>{category=key;renderPlaces()};
  $('#categories').append(b);
}
renderPlaces();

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
