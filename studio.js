'use strict';
const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const dialog = $('dialog');
const content = $('#content');
const homeTitle = document.title;
const pageNames = {
  intro:homeTitle, home:'Projects', geospatial:'Geospatial', 'art-poetry':'Art & Poetry',
  'simple-folk':'Simple Folk'
};

function navigate() {
  const hash = location.hash.slice(1);
  if (hash === 'the-fix') {
    location.replace('/the-fix/');
    return;
  }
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

dialog.addEventListener('keydown',e=>{
  if (e.key==='ArrowLeft') content.querySelector('.browse button:first-child')?.click();
  if (e.key==='ArrowRight') content.querySelector('.browse button:last-child')?.click();
});
