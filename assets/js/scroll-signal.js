// One translucent field below the content. The page itself always scrolls normally.
(() => {
  const page = document.querySelector('.home-page main');
  const stage = page?.querySelector('.neural-stage');
  if (!stage) return;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  canvas.id = canvas.className = 'scroll-signal';
  canvas.setAttribute('aria-hidden', 'true');
  page.querySelector('.guide-pause').setAttribute('aria-controls',stage.id + ' ' + canvas.id);
  page.prepend(canvas);

  const root = document.documentElement;
  const guide = stage.closest('.guide');
  const gate = document.querySelector('.privacy-notice');
  const reduced = matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)');
  const { max, min, sin, cos, abs, exp, PI } = Math;
  const clamp = n => min(1, max(0, n));
  const mix = (a,b,t) => a + (b-a)*t;
  const ease = t => t*t*(3-2*t);
  const palettes = {
    dark:    ['#214dff', '#28dfff', '#9261ff'],
    light:   ['#034cff', '#00c7f5', '#615cff'],
    morning: ['#ff7842', '#ffbc45', '#d75787'],
    dusk:    ['#fe816d', '#ffd093', '#b48cff']
  };
  const tracks = CSS.supports('animation-timeline: view()') ? [] :
    [...page.querySelectorAll('.profile-photo, .gallery-preview, .blog-art')].map(element => ({element}));

  // Bake two feathered folds once per palette. Only their transforms change during motion.
  function silk(a, b, phase) {
    const sheet = document.createElement('canvas');
    const w = sheet.width = 1024, h = sheet.height = 256;
    const c = sheet.getContext('2d');
    const pixels = c.createImageData(w,h);
    const rgb = color => [1,3,5].map(i => parseInt(color.slice(i,i+2),16));
    const from = rgb(a), to = rgb(b);
    const falloff = d => max(0, 1-d*d) ** 3;
    for (let x=0; x<w; x++) {
      const t = x / w;
      const curve = t * 2 * PI + phase;
      const center = .5 + .13 * sin(curve*1.35) + .052 * sin(curve*2.7 + .6);
      const spread = .086 + .066 * cos(curve*1.8);
      const tint = .5 + .5 * sin(curve - .85);
      const color = from.map((value,i) => mix(value,to[i],tint));
      const weight = .73 + .24 * cos(curve*1.65 + 1);
      for (let y=0; y<h; y++) {
        const d = y/h - center;
        const alpha = .5*falloff(d/.32) + .32*falloff(d/spread) +
          .18*falloff((d + spread*.5)/(.018+spread*.15));
        const i = (y*w+x)*4;
        pixels.data[i] = color[0];
        pixels.data[i+1] = color[1];
        pixels.data[i+2] = color[2];
        pixels.data[i+3] = 255 * alpha * weight;
      }
    }
    c.putImageData(pixels,0,0);
    return sheet;
  }

  let width, height, heroBottom, sourceX, sourceY, ink, folds;
  let frame = 0, lastTime = 0, timer, start, enabled, dirty = true, moving = false;
  let lastScroll = scrollY, level, drift, originX, originY, wind = 0, pointer = 0, breath = 0;
  const duration = 4700;

  function measure() {
    const hero = guide.getBoundingClientRect();
    const art = stage.parentElement.getBoundingClientRect();
    width = max(1, canvas.clientWidth);
    height = max(1, canvas.clientHeight);
    heroBottom = hero.bottom + scrollY;
    sourceX = (art.left + art.width*.5) / width;
    sourceY = art.top + art.width*.31 + scrollY;
    for (const track of tracks) {
      const rect = track.element.getBoundingClientRect();
      track.top = rect.top + scrollY;
      track.height = rect.height;
    }
    // Soft light needs no device-pixel supersampling, even on a high-density phone.
    const scale = min(1, 1080 / max(width,height));
    const w = Math.ceil(width*scale), h = Math.ceil(height*scale);
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
    ctx.setTransform(w/width,0,0,h/height,0,0);
    dirty = false;
  }

  function ripple(x,y,t) {
    // Broad, slightly elliptical light front. Both boundaries fade to transparency.
    const range = Math.hypot(max(x, width-x),max(y,height-y)*1.3);
    const radius = range * (.02 + 1.2*t + .08*sin(PI*t));
    const spread = range * (.14 + t*.21);
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(1,.77);
    const light = ctx.createRadialGradient(0,0,max(0,radius-spread),0,0,radius+spread);
    light.addColorStop(0,ink[2]+'00');
    light.addColorStop(.24,ink[2]+'5a');
    light.addColorStop(.49,ink[0]+'c9');
    light.addColorStop(.65,ink[1]+'85');
    light.addColorStop(1,ink[1]+'00');
    ctx.fillStyle = light;
    ctx.globalAlpha = .17 * sin(PI*t)**2;
    ctx.fillRect(-x,-y/.77,width,height/.77);
    ctx.restore();
  }

  function draw(now) {
    frame = 0;
    if (!enabled || document.hidden || !canvas.isConnected || gate?.open) return;
    const scroll = max(0,scrollY);
    // The slow idle pulse needs only 30 fps. Keep the display rate for live gestures.
    if (!dirty && !moving && scroll === lastScroll && start != null && now-lastTime < 31) {
      return schedule();
    }
    if (dirty) measure();
    const dt = min(54,max(1,now-lastTime));
    lastTime = now;
    const distance = scroll-lastScroll;
    lastScroll = scroll;
    const phase = scroll/height;
    const intro = 1-ease(clamp(scroll/max(height*.65,heroBottom-height*.3)));
    const goalY = mix(.51 + .115*sin(phase*1.8), min(.91,(heroBottom-scroll)/height),intro);
    const goalX = .5 + .26*sin(phase*1.72) + pointer*.13;
    // Time-based damping makes a change of direction continuous on touch and wheel.
    moving = false;
    function follow(value, target, time = 205) {
      if (value == null || abs(target-value) < .0005) return target;
      moving = true;
      return mix(value,target,1-exp(-dt/time));
    }
    level = follow(level,goalY);
    drift = follow(drift,goalX);
    wind = follow(wind,max(-1,min(1,distance*620/(height*dt))),170);
    // Let the pulse catch up with the field even after an instant anchor jump.
    originX = follow(originX,mix(goalX,sourceX,intro));
    originY = follow(originY,mix(goalY,clamp((sourceY-scroll)/height),intro));

    const t = start == null ? 0 : clamp((now-start)/duration);
    const pulse = t < 1 ? sin(PI*t)**2 : 0;
    const energy = abs(wind);
    const center = height*(level + .087*wind);
    const size = min(height*.65, width*.38+124);
    const flow = drift-.5 + wind*.09;
    const offset = sin(2*PI*t)*pulse;
    const gain = (ink === palettes.dark ? .22 : .16) * (1 + energy*.36 + pulse*.41);
    ctx.clearRect(0,0,width,height);
    ctx.globalAlpha = gain;
    ctx.drawImage(folds[0], width*(-.26 + flow*.38 + offset*.052),
      center-size*(.49 + flow*.26), width*1.52,size);
    ctx.globalAlpha = gain*.78;
    ctx.drawImage(folds[1], width*(-.25 - flow*.36 - offset*.07),
      center-size*(.49 - flow*.22 + offset*.085), width*1.5,size);

    if (pulse > 0) ripple(originX*width,originY*height,t);
    const glow = intro * ((t < .5 ? sin(2*PI*t)**2 : 0) + energy*.43);
    if (glow !== breath && !stage.hidden) {
      breath = glow;
      stage.dispatchEvent(new CustomEvent('map:breath',{detail:breath}));
    }
    for (const track of tracks) {
      const progress = clamp((scroll + height - track.top) / (height + track.height));
      if (progress === track.progress) continue;
      track.progress = progress;
      track.element.style.setProperty('--view-delay',-progress+'s');
    }
    if (t === 1) {
      start = null;
      timer = setTimeout(beginPulse,7300);
    }
    if (moving || start != null) schedule();
  }
  function schedule() {
    if (enabled && !frame && !document.hidden) frame = requestAnimationFrame(draw);
  }
  function beginPulse() {
    start = performance.now();
    schedule();
  }
  function invalidate() {
    dirty = true;
    schedule();
  }
  function sync() {
    const active = !reduced.matches && stage.dataset.paused !== 'true' &&
      !document.hidden && !gate?.open && canvas.isConnected;
    if (enabled !== active) {
      enabled = active;
      canvas.hidden = !active;
      page.classList.toggle('has-signal',active);
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      start = null;
      frame = wind = pointer = 0;
      level = drift = originX = originY = undefined;
      lastScroll = scrollY;
      if (active) timer = setTimeout(beginPulse,1200);
    }
    if (!enabled) return;
    const colors = palettes[root.dataset.theme] || palettes.dark;
    if (colors !== ink) {
      ink = colors;
      folds = [silk(ink[0],ink[1],.45),silk(ink[2],ink[0],3.05)];
    }
    invalidate();
  }
  const sizes = new ResizeObserver(invalidate);
  sizes.observe(page);
  sizes.observe(guide);
  sizes.observe(canvas);
  new MutationObserver(sync).observe(root,{attributeFilter:['data-theme']});
  new MutationObserver(sync).observe(stage,{attributeFilter:['data-paused','hidden']});
  if (gate) new MutationObserver(sync).observe(gate,{attributeFilter:['open']});
  window.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',invalidate);
  window.addEventListener('pageshow',sync);
  document.addEventListener('pointermove',e => {
    if (!enabled || e.pointerType !== 'mouse') return;
    pointer = e.clientX / innerWidth * 2 - 1;
    schedule();
  },{passive:true});
  document.addEventListener('pointerleave',() => { pointer=0; schedule(); });
  document.addEventListener('visibilitychange',sync);
  reduced.addEventListener('change',sync);
  sync();
})();
