// Connect the neural map to each chapter without intercepting scrolling or moving the text.
(() => {
  const page = document.querySelector('.home-page main');
  const stage = page?.querySelector('.neural-stage');
  if (!stage || !document.createElement('canvas').getContext('2d')) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)');
  const gate = document.querySelector('.privacy-notice');
  const returnLink = document.querySelector('.back-to-top');
  const pause = page.querySelector('.guide-pause');
  const root = document.documentElement;
  const { min, max, abs, sin, cos, exp, PI } = Math;
  const clamp = n => min(1, max(0, n));
  const palettes = {
    dark:    ['#72faff', '#217aff', '#b48cff', '#e4ffff'],
    light:   ['#004ae4', '#00acff', '#6437da', '#ffffff'],
    morning: ['#9f3322', '#ff9123', '#d03c73', '#fff9e8'],
    dusk:    ['#ffe2a0', '#ff8569', '#d999ff', '#fffdf5']
  };
  const host = document.createElement('div');
  host.className = 'scroll-signal';
  host.setAttribute('aria-hidden', 'true');
  function layer(className) {
    const canvas = document.createElement('canvas');
    canvas.className = className;
    host.append(canvas);
    return canvas.getContext('2d');
  }
  const spine = layer('signal-spine');
  const manualTimelines = CSS.supports('animation-timeline: view()') ? [] :
    [...page.querySelectorAll('.profile-photo, .gallery-preview, .blog-art')].map(element => ({element}));
  const segments = [
    ['.guide', '#demo'],
    ['#demo', '.invited-gallery'],
    ['.expertise-strip', '.profile-section'],
    ['.profile-section', '.experience-section'],
    ['.experience-section', '.blog-section']
  ].map(([before, after], i) => ({
    before: page.querySelector(before), after: page.querySelector(after),
    ctx: layer('signal-wave'), first: i === 0, index: i
  }));
  page.prepend(host);
  let frame = 0, previousTime = 0, previousScroll = scrollY;
  let left, width, end, viewportHeight, ink, night, enabled;
  let dirty = true, velocity = 0, pointer, lastSweep;

  function place(ctx, x, y, w, h) {
    const scale = min(2, devicePixelRatio || 1);
    const canvas = ctx.canvas;
    const px = Math.ceil(w * scale), py = Math.ceil(h * scale);
    if (canvas.width !== px) canvas.width = px;
    if (canvas.height !== py) canvas.height = py;
    canvas.style.cssText = 'left:' + x + 'px;top:' + y + 'px;width:' + w + 'px;height:' + h + 'px';
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
  }

  function measure() {
    // All coordinates belong to the document. An expanded gallery changes the route below it.
    const hostRect = page.getBoundingClientRect();
    const boxes = segments.map(s => [s.before.getBoundingClientRect(), s.after.getBoundingClientRect()]);
    const hero = boxes[0][0];
    // Measure the artwork's frame, not the map's animated scale on entry.
    const art = stage.parentElement.getBoundingClientRect();
    const source = stage.hidden ? null : {
      x: art.left + art.width * .55,
      y: art.top + stage.offsetTop + stage.offsetHeight * .90,
      edge: max(art.right - 6, pause.getBoundingClientRect().right + 4)
    };
    const y = window.scrollY;
    const button = returnLink.getBoundingClientRect();
    for (const track of manualTimelines) {
      const bounds = track.element.getBoundingClientRect();
      track.top = bounds.top + y;
      track.height = bounds.height;
    }
    left = button.left + button.width / 2;
    width = hero.right - left;
    end = boxes.at(-1)[1].bottom + y;
    viewportHeight = innerHeight;
    place(spine, left - 21, 0, 42, viewportHeight);
    segments.forEach((s, i) => {
      const [a, b] = boxes[i];
      const gap = max(0, b.top - a.bottom);
      s.y = a.bottom + y + gap * (s.first ? .12 : .50);
      s.amplitude = min(36, gap * (s.first ? .66 : .39));
      s.source = s.first && source ? {
        x: source.x - left, y: source.y + y - s.y, edge: source.edge - left
      } : null;
      // Leave space for the halo even when the bright point reaches the end of the line.
      s.headroom = Math.ceil(max(s.amplitude + 28, s.source ? 28 - s.source.y : 0));
      s.height = s.headroom + s.amplitude + 28;
      place(s.ctx, left - hostRect.left - 28, s.y - y - hostRect.top - s.headroom, width + 56, s.height);
    });
    dirty = false;
  }

  function glow(ctx, x, y, size, color, strength) {
    const tint = ctx.createRadialGradient(x, y, 0, x, y, size);
    tint.addColorStop(0, color);
    tint.addColorStop(.38, color + '64');
    tint.addColorStop(1, color + '00');
    ctx.fillStyle = tint;
    ctx.globalAlpha = strength;
    ctx.fillRect(x-size, y-size, size*2, size*2);
  }

  function star(ctx, x, y, radius, brightness) {
    glow(ctx, x, y, radius*5.5, ink[1], brightness * .76);
    glow(ctx, x, y, radius*2.7, ink[0], brightness * .82);
    ctx.globalAlpha = brightness;
    ctx.fillStyle = ink[3];
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, PI*2);
    ctx.fill();
  }

  // The paths bow around the view controls, originating at the end of the brain stem.
  function drawSource(ctx, point, progress, activity) {
    const {x, y, edge} = point;
    const reach = edge - x;
    const focus = edge - reach * .41;
    const power = .58 + activity * .38;
    for (let i = -3; i <= 3; i++) {
      const bend = i * 2.4;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.bezierCurveTo(x + reach * .18, y + 18 + bend, edge + bend, y + 6 + bend, edge - 4 + bend, y * .50);
      ctx.bezierCurveTo(edge - 5 + bend, y * .12, edge - 18, bend, focus, 0);
      ctx.lineWidth = i ? .8 : 1.45;
      ctx.strokeStyle = i < 0 ? ink[2] : i > 0 ? ink[1] : ink[0];
      ctx.globalAlpha = power * (i ? .35 : .86);
      ctx.stroke();
    }
    const route = clamp((progress - .24) / .24);
    const t = route < .5 ? route*2 : route*2-1;
    const u = 1-t;
    const cubic = (a,b,c,d) => u*u*u*a + 3*u*u*t*b + 3*u*t*t*c + t*t*t*d;
    const px = route < .5 ? cubic(x, x+reach*.18, edge, edge-4) : cubic(edge-4,edge-5,edge-18,focus);
    const py = route < .5 ? cubic(y,y+18,y+6,y*.50) : cubic(y*.50,y*.12,0,0);
    if (route < 1) star(ctx,px,py,2.8,power);
    return focus;
  }

  function drawWave(s, screenY, activity) {
    const ctx = s.ctx;
    const step = clamp((viewportHeight*.94 - screenY) / (viewportHeight*.83));
    const progress = s.first ? clamp((s.y - screenY) / max(200, s.y - viewportHeight*.2)) : step;
    ctx.save();
    ctx.translate(28, s.headroom);
    ctx.clearRect(-28, -s.headroom, width+56, s.height);
    if (night) ctx.globalCompositeOperation = 'lighter';
    const origin = s.source ? drawSource(ctx, s.source, progress, activity) : width * .88;
    let center = s.first ? origin * (1-clamp((progress-.48)/.52)) : width * step;
    center = max(5, min(width-5, center));
    if (pointer) {
      const dy = abs(pointer.y - screenY);
      const attraction = clamp(1 - dy / (s.amplitude*2 + 22));
      center += (pointer.x - left - center) * attraction;
      activity = max(activity, attraction);
    }
    const w = min(width * .32, 262);
    const amp = s.amplitude * (.84 + .19 * activity);
    const phase = progress * PI*2 + s.index * 1.48;
    const strength = (.70 + .29 * activity) * (s.first ? 1 : .88);
    const strands = width < 550 ? 9 : 13;
    const samples = Math.ceil(width / (width < 550 ? 4 : 6));
    const points = [];
    // Sample the envelope once. Opposing offsets form the two sides of the twisting ribbon.
    for (let j = 0; j <= samples; j++) {
      const x = width * j / samples;
      const d = (x - center) / w;
      const envelope = exp(-d*d*.70);
      const edge = clamp(min(x,width-x) / 46);
      const a = amp * (.17 + .83 * envelope) * edge;
      points.push([x, a, d*4.6 + phase, envelope]);
    }
    const waveY = ([, a, angle], k) => a * (.43 * sin(angle + k*1.35) + .53 * k * cos(angle*.82 - phase*.45));
    for (let i = 0; i < strands; i++) {
      const k = i/(strands-1)*2 - 1;
      ctx.strokeStyle = i === 0 || i === strands-1 ? ink[0] : k < 0 ? ink[2] : ink[1];
      ctx.lineWidth = i === 0 ? 1.2 : .8;
      ctx.globalAlpha = strength * (abs(k) === 1 ? .80 : .41);
      ctx.beginPath();
      for (const point of points) ctx.lineTo(point[0], waveY(point,k));
      ctx.stroke();
    }
    for (let j=0; j<points.length; j+=2) {
      const point = points[j];
      const y = waveY(point, sin(j*3.1)) + cos(j * 13.7) * point[1] * .46;
      ctx.fillStyle = j%6 === 0 ? ink[2] : ink[0];
      ctx.globalAlpha = strength * (.18+.82 * point[3]);
      ctx.fillRect(point[0],y,1.8,1.8);
    }
    const peak = waveY(points[Math.round(center/width*samples)], 0);
    ctx.save();
    ctx.translate(center,peak);
    ctx.scale(1,.32);
    glow(ctx,0,0,min(w*.28,center+27,width-center+27),ink[1],strength*.31);
    ctx.restore();
    star(ctx, center, peak, 3.1+activity*1.5, strength);
    ctx.restore();
  }

  function drawSpine(scroll, activity) {
    const start = segments[0].y - scroll;
    const finish = end - scroll;
    spine.clearRect(0, 0, 42, viewportHeight);
    if (start > viewportHeight || finish < 0) return;
    const marker = max(start, min(finish, viewportHeight * .46));
    const x = 21;
    const y1 = max(-20, start), y2 = min(viewportHeight+20, finish);
    const ramp = spine.createLinearGradient(0,y1,0,y2);
    const split = clamp((marker - y1) / max(1, y2 - y1));
    ramp.addColorStop(0, ink[1] + '55');
    ramp.addColorStop(split, ink[0] + 'cc');
    ramp.addColorStop(min(1,split+.07), ink[0] + '38');
    ramp.addColorStop(1, ink[0] + '23');
    spine.globalAlpha = 1;
    spine.fillStyle = ramp;
    spine.fillRect(x-.65, y1, 1.3, y2-y1);
    // A faster gesture leaves a longer wake. Reversing immediately reverses its direction.
    if (activity > .01) {
      const wake = max(y1, min(y2, marker - Math.sign(velocity) * (22 + activity*120)));
      if (abs(wake-marker) > 2) {
        const trail = spine.createLinearGradient(0,marker,0,wake);
        trail.addColorStop(0,ink[0]);
        trail.addColorStop(1,ink[1]+'00');
        spine.fillStyle = trail;
        spine.globalAlpha = activity;
        spine.fillRect(x-1.6, marker, 3.2, wake-marker);
      }
    }
    for (const s of segments) {
      const y = s.y - scroll;
      if (y < -20 || y > viewportHeight+20) continue;
      const lit = clamp(1 - abs(y-marker)/105);
      spine.globalAlpha = .52 + lit*.48;
      spine.strokeStyle = ink[0];
      spine.lineWidth = 1.25;
      spine.beginPath();
      spine.arc(x,y,4.6+lit*3,0,PI*2);
      spine.stroke();
      star(spine,x,y,1.9+lit*1.3,.75);
    }
    if (marker > start + 7) star(spine,x,marker,2.7+activity*1.2,.98);
  }

  function draw(now) {
    frame = 0;
    if (!enabled || document.hidden || !host.isConnected || gate?.open) return;
    const scroll = max(0, scrollY);
    const dt = min(90, max(8, now-previousTime));
    const delta = scroll - previousScroll;
    previousScroll = scroll;
    previousTime = now;
    if (dirty) measure();
    // A long anchor jump settles as quickly as a fast swipe. Always finish on the
    // same still frame for a given scroll position, independent of the refresh rate.
    velocity = delta ? max(-2, min(2, delta/dt)) : velocity * exp(-dt/105);
    if (abs(velocity) < .013) velocity = 0;
    const activity = clamp(abs(velocity)*.66);
    for (const track of manualTimelines) {
      const progress = clamp((scroll + viewportHeight - track.top) / (viewportHeight + track.height));
      if (progress === track.progress) continue;
      track.progress = progress;
      track.element.style.setProperty('--view-delay', -progress + 's');
    }
    drawSpine(scroll,activity);
    if (!stage.hidden) {
      const progress = clamp(scroll / max(200, segments[0].y - viewportHeight*.2) / .26);
      if (progress !== lastSweep) {
        lastSweep = progress;
        stage.dispatchEvent(new CustomEvent('map:sweep', { detail: progress }));
      }
    }
    for (const s of segments) {
      const screenY = s.y - scroll;
      if (screenY < -s.amplitude-32 || screenY > viewportHeight+s.headroom+16) continue;
      drawWave(s,screenY,activity);
    }
    if (activity) schedule();
  }
  function schedule() {
    if (enabled && !frame && !document.hidden) frame = requestAnimationFrame(draw);
  }
  function invalidate() {
    dirty = true;
    pointer = null;
    schedule();
  }
  function onPointer(e) {
    if (!enabled || e.pointerType !== 'mouse') return;
    const near = segments.some(s => abs(s.y - scrollY - e.clientY) < s.amplitude*2 + 22);
    if (!near && !pointer) return;
    pointer = near ? { x: max(left+4,min(left+width-4,e.clientX)), y: e.clientY } : null;
    schedule();
  }
  function release() {
    if (!pointer) return;
    pointer = null;
    schedule();
  }
  function sync() {
    ink = palettes[root.dataset.theme] || palettes.dark;
    night = root.dataset.theme === 'dark' || root.dataset.theme === 'dusk';
    enabled = !reduced.matches && stage.dataset.paused !== 'true';
    host.hidden = !enabled;
    page.classList.toggle('has-signal',enabled);
    previousScroll = scrollY;
    velocity = 0;
    invalidate();
  }
  const sizes = new ResizeObserver(invalidate);
  sizes.observe(page);
  sizes.observe(stage);
  for (const section of page.querySelectorAll(':scope > section')) sizes.observe(section);
  new MutationObserver(sync).observe(root,{attributeFilter:['data-theme']});
  new MutationObserver(sync).observe(stage,{attributeFilter:['data-paused','hidden']});
  window.addEventListener('scroll', () => { pointer = null; schedule(); }, {passive:true});
  window.addEventListener('resize', invalidate);
  window.addEventListener('pageshow', sync);
  document.addEventListener('pointermove',onPointer,{passive:true});
  document.addEventListener('pointerleave',release);
  document.addEventListener('visibilitychange',sync);
  gate?.addEventListener('close',sync);
  reduced.addEventListener('change',sync);
  sync();
})();
