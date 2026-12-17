// Adapted from the original splash in js/index.js. Coordinates are CSS pixels.
const starfield = (() => {
  const canvas = document.querySelector('#stars');
  const ctx = canvas.getContext('2d');
  const toggle = document.querySelector('#motion');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const stars = [];
  const velocity = {x:0, y:0, tx:0, ty:0, z:.0005};
  const edge = 50;
  let width, height, pointer, frame, previous;
  let active = false, paused = false;
  const depth = () => .2 + Math.random() * .8;

  function resize() {
    if (!active || !ctx) return;
    const ratio = Math.min(2, devicePixelRatio || 1);
    width = innerWidth;
    height = innerHeight;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    ctx.setTransform(ratio,0,0,ratio,0,0);
    ctx.lineCap = 'round';
    stars.length = 0;
    for (let i=0; i<(width+height)/8; i++) {
      stars.push({x:Math.random()*width, y:Math.random()*height, z:depth(),
        colour:Math.random()<.35 ? '#f65725' : '#211e19'});
    }
    render();
  }

  function recycle(star) {
    const vx = Math.abs(velocity.x), vy = Math.abs(velocity.y);
    star.z = depth();
    star.x = Math.random()*width;
    star.y = Math.random()*height;
    if (Math.max(vx,vy)<=1) star.z = .1;
    else if (Math.random()<vx/(vx+vy)) star.x = velocity.x>0 ? -edge : width+edge;
    else star.y = velocity.y>0 ? -edge : height+edge;
  }

  function render() {
    ctx.clearRect(0,0,width,height);
    const tail = value => Math.abs(value*2)<.1 ? .5 : value*2;
    for (const star of stars) {
      ctx.beginPath();
      ctx.lineWidth = 3*star.z;
      ctx.strokeStyle = star.colour;
      ctx.globalAlpha = .24 + .36*Math.random();
      ctx.moveTo(star.x,star.y);
      ctx.lineTo(star.x+tail(velocity.x),star.y+tail(velocity.y));
      ctx.stroke();
    }
  }

  function step(now) {
    // Match the original 60 Hz drift and inertia across different refresh rates.
    const dt = previous ? Math.min(3,(now-previous)/16.667) : 1;
    previous = now;
    velocity.tx *= .96**dt;
    velocity.ty *= .96**dt;
    velocity.x += (velocity.tx-velocity.x)*(1-.2**dt);
    velocity.y += (velocity.ty-velocity.y)*(1-.2**dt);
    for (const star of stars) {
      star.x += (velocity.x + (star.x-width/2)*velocity.z)*star.z*dt;
      star.y += (velocity.y + (star.y-height/2)*velocity.z)*star.z*dt;
      star.z += velocity.z*dt;
      if (star.x < -edge || star.x > width+edge || star.y < -edge || star.y > height+edge) recycle(star);
    }
    render();
    frame = requestAnimationFrame(step);
  }

  function running() {
    return active && ctx && !document.hidden && !paused && !reduced.matches;
  }
  function sync() {
    cancelAnimationFrame(frame);
    previous = pointer = null;
    velocity.x = velocity.y = velocity.tx = velocity.ty = 0;
    toggle.hidden = !ctx || reduced.matches;
    if (!active || !ctx) return;
    render();
    if (running()) frame = requestAnimationFrame(step);
  }
  toggle.onclick = () => {
    paused = !paused;
    toggle.title = paused ? 'Play stars' : 'Pause stars';
    toggle.setAttribute('aria-label',toggle.title);
    toggle.querySelector('path').setAttribute('d',paused ? 'M6 4l13 8-13 8Z' : 'M7 5v14M17 5v14');
    sync();
  };
  window.addEventListener('pointermove', e => {
    if (!running() || !e.isPrimary) return;
    if (pointer && pointer.id === e.pointerId) {
      const factor = e.pointerType === 'touch' ? 1/8 : -1/8;
      velocity.tx += (e.clientX-pointer.x)*factor;
      velocity.ty += (e.clientY-pointer.y)*factor;
    }
    pointer = {x:e.clientX,y:e.clientY,id:e.pointerId};
  }, {passive:true});
  document.addEventListener('pointerleave', () => pointer=null);
  window.addEventListener('pointercancel', () => pointer=null);
  window.addEventListener('pointerup', e => {if (e.pointerType==='touch') pointer=null});
  window.addEventListener('resize',resize);
  document.addEventListener('visibilitychange',sync);
  reduced.addEventListener('change',sync);
  return {setActive(enabled) {
    active = enabled;
    if (enabled) resize();
    sync();
  }};
})();
