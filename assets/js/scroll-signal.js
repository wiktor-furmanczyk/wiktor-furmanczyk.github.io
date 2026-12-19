// A single impulse runs from the brain stem into the margin. The page scrolls natively.
(() => {
  const page = document.querySelector('.home-page main');
  const stage = page?.querySelector('.neural-stage');
  if (!stage) return;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  canvas.id = canvas.className = 'scroll-signal';
  canvas.setAttribute('aria-hidden', 'true');
  const pause = page.querySelector('.guide-pause');
  pause.setAttribute('aria-controls',stage.id + ' ' + canvas.id);
  page.prepend(canvas);

  const root = document.documentElement;
  const guide = stage.closest('.guide');
  const gate = document.querySelector('.privacy-notice');
  const back = document.querySelector('.back-to-top');
  const reduced = matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)');
  const { max, min, sin, cos, abs, exp, PI } = Math;
  const clamp = n => min(1, max(0, n));
  const mix = (a,b,t) => a + (b-a)*t;
  const ease = t => t*t*(3-2*t);
  const palettes = {
    dark:    ['#72faff', '#217aff', '#b48cff', '#f0ffff'],
    light:   ['#004ae4', '#00acff', '#6437da', '#ffffff'],
    morning: ['#aa3d25', '#ff9123', '#d03c73', '#fff9e8'],
    dusk:    ['#ffe2a0', '#ff8569', '#d999ff', '#fffdf5']
  };
  const tracks = CSS.supports('animation-timeline: view()') ? [] :
    [...page.querySelectorAll('.profile-photo, .gallery-preview, .blog-art')].map(element => ({element}));
  const waves = [
    ['.guide', '#demo'],
    ['#demo', '.invited-gallery'],
    ['.expertise-strip', '.profile-section'],
    ['.profile-section', '.experience-section'],
    ['.experience-section', '.blog-section']
  ].map(([before,after]) => ({before:page.querySelector(before), after:page.querySelector(after)}));

  // Canvas draws the same curve that SVG measures, including both rounded turns.
  const path = document.createElementNS('http://www.w3.org/2000/svg','path');
  let route, fibers, length, bend, lead, join, limit, left, right, radius, height, width, ink;
  let frame = 0, lastTime = 0, timer, start, enabled, dirty = true, moving = false;
  let reading, target, cursor, speed = 0, breath = 0, pointer, angle;
  const duration = 4700;

  function measure() {
    const scroll = scrollY;
    const art = stage.parentElement.getBoundingClientRect();
    const button = back.getBoundingClientRect();
    left = button.left + button.width / 2;
    right = guide.getBoundingClientRect().right;
    radius = min(22, left * .78);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    limit = max(1,root.scrollHeight - innerHeight);
    for (const track of tracks) {
      const rect = track.element.getBoundingClientRect();
      track.top = rect.top + scroll;
      track.height = rect.height;
    }
    waves.forEach((wave,i) => {
      const from = wave.before.getBoundingClientRect().bottom;
      const gap = max(0,wave.after.getBoundingClientRect().top - from);
      wave.y = scroll + from + gap * (i ? .5 : .12);
      wave.amplitude = min(35,gap * (i ? .40 : .68));
      if (i) {
        wave.fork = new Path2D();
        wave.fork.moveTo(left,wave.y-radius);
        wave.fork.quadraticCurveTo(left,wave.y,left+radius,wave.y);
      }
    });

    const y = waves[0].y;
    const turn = y + radius;
    const end = min(waves.at(-1).after.getBoundingClientRect().bottom + scroll, limit + height*.76);
    const mapTop = art.top + scroll + stage.offsetTop;
    const stem = mapTop + stage.offsetHeight * .90;
    const x = art.left + art.width * .55;
    // Measure the topic without the scale of the map's entrance animation.
    const node = stage.querySelector('[data-point="4"]');
    const bottom = mapTop + node.offsetTop + node.offsetHeight;
    const control = pause.getBoundingClientRect();
    const edge = min(width-6,max(art.right-5,control.right+8));
    const gap = control.top + scroll - bottom;
    const drop = max(stem+11, bottom+min(11,gap/2));
    const span = edge-x;
    const outlet = edge - span*.42;
    const corner = min((edge-control.right)*1.35,span*.48,(y-drop)*.44);
    const spread = min(5, gap*.17, (edge-control.right)*.36);
    const stemPath = d => `M${x} ${stem}
      C${x+10} ${drop+d} ${x+span*.13} ${drop+d} ${x+span*.3} ${drop+d}
      Q${edge-corner} ${drop-d} ${edge-corner*.72} ${drop}
      Q${edge+d} ${drop+d} ${edge+d} ${drop+corner}
      C${edge+d} ${y-5+d} ${edge-13} ${y+d} ${outlet} ${y}`;
    fibers = stage.hidden ? [] : [-1,-.5,.5,1].map(k => new Path2D(stemPath(k*spread)));
    const source = stage.hidden ? `M${right} ${y}` : stemPath(0);
    const line = `${source} H${left+radius} Q${left} ${y} ${left} ${turn} V${end}`;
    path.setAttribute('d',line);
    route = new Path2D(line);
    length = path.getTotalLength();
    bend = length - (end-turn);
    lead = max(0, (stage.hidden ? y : stem) - height*.78);
    join = max(lead+100, turn - min(height*.42,y*.47));
    waves[0].edge = stage.hidden ? right : outlet;
    // Cap the backing store on high-density screens.
    const scale = min(2,devicePixelRatio || 1,Math.sqrt(2200000/(width*height)));
    const w = Math.ceil(width*scale), h = Math.ceil(height*scale);
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
    ctx.setTransform(w/width,0,0,h/height,0,0);
    ctx.lineCap = ctx.lineJoin = 'round';
    dirty = false;
  }

  function stroke(shape, color, size, alpha) {
    ctx.strokeStyle = color;
    ctx.lineWidth = size;
    ctx.globalAlpha = alpha;
    ctx.stroke(shape);
  }

  function glow(x,y,rx,ry,color,opacity) {
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(rx,ry);
    const tint = ctx.createRadialGradient(0,0,0,0,0,1);
    tint.addColorStop(0,color);
    tint.addColorStop(.38,color+'64');
    tint.addColorStop(1,color+'00');
    ctx.fillStyle = tint;
    ctx.globalAlpha = opacity;
    ctx.fillRect(-1,-1,2,2);
    ctx.restore();
  }

  // Light branches into the gap above a section as the impulse crosses it.
  // The strands merge into the rail instead of leaving a row of fixed markers.
  function ribbon(wave,i,head,scroll,energy,pulse) {
    const {y,amplitude,edge=right} = wave;
    const screenY = y-scroll;
    if (screenY < -amplitude-28 || screenY > height+amplitude+28 || amplitude < 1) return;
    const x0 = left+radius;
    const span = edge-x0;
    const progress = i ? clamp((head.y-y)/(height*.48)) : clamp(cursor/bend);
    const near = 1-ease(clamp(abs(y-head.y)/95));
    const front = i ? mix(x0,edge,ease(progress)) : min(edge,max(x0,head.x));
    const power = i ? max(near,sin(PI*progress)) : .68+.32*pulse;
    const strength = .42 + .37*power + .16*energy;
    if (i) {
      stroke(wave.fork,ink[0],1.2,.35+.45*near);
      if (near) glow(x0,y,2*radius,radius,ink[1],near*.38);
    }
    const reach = min(span*.39,265);
    const center = mix(front, wave.aim ?? front, wave.pull);
    const phase = progress*PI*2 + i*1.48 + pulse*.65;
    const heightScale = amplitude*(.72+.16*energy+.12*power);
    const strands = span < 550 ? 9 : 13;
    const steps = Math.ceil(span/5);
    const samples = [];
    for (let j=0; j<=steps; j++) {
      const x = x0+span*j/steps;
      const d = (x-center)/reach;
      const envelope = exp(-d*d*.78);
      const taper = ease(clamp(min(x-x0,edge-x)/min(52,span*.21)));
      samples.push([x, heightScale*(.22+.78*envelope)*taper, d*4.6+phase]);
    }
    // Let the individual strands dissolve as they converge at the ends.
    const strandsInk = ink.slice(0,3).map(color => {
      const tint = ctx.createLinearGradient(x0,0,edge,0);
      tint.addColorStop(0,color+'00');
      tint.addColorStop(.06,color);
      tint.addColorStop(.88,color);
      tint.addColorStop(1,color+'00');
      return tint;
    });
    if (i) {
      const base = ctx.createLinearGradient(x0,0,edge,0);
      base.addColorStop(0,ink[0]);
      base.addColorStop(.65,ink[1]+'60');
      base.addColorStop(1,ink[0]+'00');
      ctx.fillStyle = base;
      ctx.globalAlpha = .35+.45*near;
      ctx.fillRect(x0,y-.6,span,1.2);
    }
    for (let n=0; n<strands; n++) {
      const k = n/(strands-1)*2-1;
      const thread = new Path2D();
      for (const [x,amp,angle] of samples) {
        const offset = .43*sin(angle+k*1.35) + .53*k*cos(angle*.82-phase*.45);
        thread.lineTo(x,y+amp*offset);
      }
      const outer = abs(k)===1;
      stroke(thread,strandsInk[outer ? 0 : k<0 ? 2 : 1],n===0 ? 1.3 : .85,
        strength * (outer ? .74 : .42));
    }
    const light = i ? sin(PI*progress) : pulse;
    if (light > .001) {
      glow(center,y,reach*.88,amplitude+9,ink[1],light*.29);
      glow(center,y,reach*.48,5,ink[0],light*.56);
    }
  }

  function drawBeam(head, energy, pulse) {
    // The wake shares the path with its tip, even on a reversal in the bend.
    const tail = max(0,min(length,cursor - speed*(width<550 ? 105 : 164)));
    if (abs(tail-cursor)>1) {
      const from = path.getPointAtLength(tail);
      const trail = ctx.createLinearGradient(from.x,from.y,head.x,head.y);
      trail.addColorStop(0,ink[1]+'00');
      trail.addColorStop(.68,ink[1]);
      trail.addColorStop(1,ink[0]);
      ctx.setLineDash([abs(tail-cursor),length+1]);
      ctx.lineDashOffset = -min(cursor,tail);
      stroke(route,trail,11,energy*.13);
      stroke(route,trail,5,energy*.42);
      stroke(route,trail,2.1,energy);
      ctx.setLineDash([]);
    }
    const {x,y} = head;
    const r = 2.9 + energy*1.05 + pulse*.42;
    glow(x,y,r*6,r*6,ink[1],.86);
    glow(x,y,r*3.1,r*3.1,ink[0],.96);
    glow(x,y,r*1.38,r*1.38,ink[3],1);
  }

  function draw(now) {
    frame = 0;
    if (!enabled || document.hidden || !canvas.isConnected || gate?.open) return;
    // Cap the idle breath at 30 fps. A gesture uses the display's refresh rate.
    if (!dirty && !moving && scrollY===reading && start!=null && now-lastTime<31) return schedule();
    if (dirty) measure();
    const dt = min(moving ? 50 : 17,max(1,now-lastTime));
    lastTime = now;
    const scroll = min(limit,max(0,scrollY));
    const progressAngle = Math.round(scroll/limit*360);
    if (angle!==progressAngle) {
      angle = progressAngle;
      back.style.setProperty('--reading-angle',angle+'deg');
    }
    const t = start == null ? 0 : clamp((now-start)/duration);
    const pulse = t < 1 ? sin(PI*t)**2 : 0;
    moving = false;
    function follow(value,target,ms,threshold) {
      if (value==null || abs(value-target)<threshold) return target;
      moving = true;
      return mix(value,target,1-exp(-dt/ms));
    }
    // Smooth only the light, never the wheel or touch gesture. Anchor jumps
    // start close to the destination rather than racing through unseen sections.
    const last = reading ?? scroll;
    const nearby = value => min(scroll+height*.38,max(scroll-height*.38,value));
    target = nearby(follow(target,scroll,42,.06));
    reading = nearby(follow(reading,target,53,.08));
    const intro = clamp((reading-lead)/(join-lead));
    const progress = clamp((reading-join)/max(1,limit-join));
    // Once on the vertical rail, compensate for the moving page. A wheel step
    // should advance the tip smoothly without first pulling it backwards.
    const compensate = (scroll-reading)*ease(clamp((reading-join)/85));
    cursor = reading<join ? bend*mix(intro,ease(intro),.52) :
      min(length,max(bend,mix(bend,length,progress)+compensate));
    speed = follow(speed,Math.tanh((reading-last)/dt*(2.5-intro)),55,.002);
    const energy = abs(speed);
    const head = path.getPointAtLength(cursor);

    ctx.clearRect(0,0,width,height);
    ctx.save();
    ctx.translate(0,-scroll);
    const ramp = ctx.createLinearGradient(0,head.y-250,0,head.y+190);
    ramp.addColorStop(0,ink[1]+'85');
    ramp.addColorStop(.57,ink[0]+'c9');
    ramp.addColorStop(1,ink[0]+'3c');
    if (waves[0].y+10 > scroll) {
      fibers.forEach((fiber,i) => stroke(fiber,ink[i<2 ? 2 : 1],.85,.30+.12*(pulse+energy)));
    }
    stroke(route,ramp,1.3,1);
    waves.forEach((wave,i) => {
      const dy = pointer ? abs(wave.y-scroll-pointer.y) : Infinity;
      const weight = ease(clamp(1-dy/(wave.amplitude*2+28)));
      if (weight) wave.aim = follow(wave.aim,pointer.x,80,.12);
      wave.pull = follow(wave.pull,weight,115,.002);
      ribbon(wave,i,head,scroll,energy,pulse);
    });
    drawBeam(head,energy,pulse);
    ctx.restore();

    const glow = (1-intro) * (pulse + energy*.56);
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
    if (t===1) {
      start = null;
      timer = setTimeout(beginPulse,7300);
    }
    if (moving || start!=null) schedule();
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
      frame = speed = 0;
      reading = target = pointer = undefined;
      angle = undefined;
      back.style.removeProperty('--reading-angle');
      if (active) timer = setTimeout(beginPulse,1200);
    }
    if (!enabled) return;
    ink = palettes[root.dataset.theme] || palettes.dark;
    invalidate();
  }
  const sizes = new ResizeObserver(invalidate);
  sizes.observe(page);
  sizes.observe(stage);
  sizes.observe(canvas);
  for (const section of page.querySelectorAll(':scope > section')) sizes.observe(section);
  new MutationObserver(sync).observe(root,{attributeFilter:['data-theme']});
  new MutationObserver(sync).observe(stage,{attributeFilter:['data-paused','hidden']});
  if (gate) new MutationObserver(sync).observe(gate,{attributeFilter:['open']});
  window.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',invalidate);
  window.addEventListener('pageshow',sync);
  document.addEventListener('pointermove',e => {
    if (!enabled || e.pointerType !== 'mouse') return;
    const near = waves.some(w => abs(w.y-scrollY-e.clientY)<w.amplitude*2+28);
    if (!near && !pointer) return;
    pointer = near ? {x:max(left,min(right,e.clientX)),y:e.clientY} : undefined;
    schedule();
  },{passive:true});
  document.addEventListener('pointerleave',() => { pointer=undefined; schedule(); });
  document.addEventListener('visibilitychange',sync);
  reduced.addEventListener('change',sync);
  sync();
})();
