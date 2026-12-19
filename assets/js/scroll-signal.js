// Native scroll drives the light along the page. Only the visible eye and
// pointer interactions need drawing while the visitor reads.
(() => {
  const { max, min, sin, cos, abs, exp, PI } = Math;
  // The same drawing routine works off the main thread and in older browsers.
  if (typeof document === 'undefined') {
    self.onmessage = ({data:gold}) => {
      const surface = new OffscreenCanvas(920,416);
      paintIris(surface,gold);
      const bitmap = surface.transferToImageBitmap();
      self.postMessage(bitmap,[bitmap]);
    };
    return;
  }
  const scriptURL = document.currentScript?.src;
  const page = document.querySelector('.home-page main');
  const stage = page?.querySelector('.neural-stage');
  if (!stage) return;
  const canvas = document.createElement('canvas');
  const eyeContext = canvas.getContext('2d');
  if (!eyeContext) return;
  canvas.id = canvas.className = 'scroll-signal';
  canvas.setAttribute('aria-hidden', 'true');
  const pause = page.querySelector('.guide-pause');
  const layer = document.createElement('div');
  layer.id = layer.className = 'signal-layer';
  layer.setAttribute('aria-hidden','true');
  pause.setAttribute('aria-controls',stage.id + ' ' + layer.id + ' ' + canvas.id);
  page.prepend(layer);

  const root = document.documentElement;
  const guide = stage.closest('.guide');
  const gate = document.querySelector('.privacy-notice');
  const back = document.querySelector('.back-to-top');
  const reduced = matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)');
  const phone = matchMedia('(max-width: 760px), (max-width: 1100px) and (hover: none) and (pointer: coarse)');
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

  // Sample only the bends when the layout changes. A lookup between two
  // neighbours then locates the wave without measuring an SVG path per frame.
  const path = [];
  function pointAt(distance) {
    let lo = 0, hi = path.length-1;
    while (hi-lo>1) {
      const mid = (lo+hi)>>1;
      if (path[mid].d<distance) lo = mid;
      else hi = mid;
    }
    const a = path[lo], b = path[hi];
    const t = (distance-a.d)/(b.d-a.d);
    return {x:mix(a.x,b.x,t),y:mix(a.y,b.y,t),next:hi};
  }
  function lineTo(x,y) {
    const last = path.at(-1);
    if (last.x===x && last.y===y) return;
    length += Math.hypot(x-last.x,y-last.y);
    path.push({x,y,d:length});
  }
  function bend(cx,cy,x,y) {
    const start = path.at(-1);
    for (let i=1;i<=20;i++) {
      const t = i/20, u = 1-t;
      lineTo(u*u*start.x+2*t*u*cx+t*t*x, u*u*start.y+2*t*u*cy+t*t*y);
    }
  }
  function curve(cx,cy,dx,dy,x,y) {
    const start = path.at(-1);
    for (let i=1;i<=32;i++) {
      const t = i/32, u = 1-t;
      lineTo(u**3*start.x+3*u*t*(u*cx+t*dx)+t**3*x, u**3*start.y+3*u*t*(u*cy+t*dy)+t**3*y);
    }
  }
  const sections = [...page.querySelectorAll(':scope > section')];
  const finale = document.createElement('div');
  finale.className = 'signal-finale';
  finale.setAttribute('aria-hidden','true');
  finale.append(canvas);
  page.append(finale);

  // The quiet line scrolls with the document. Only the narrow ribbons, the
  // moving light and the eye have pixels to repaint. Phones use CSS edges.
  const svgNS = 'http://www.w3.org/2000/svg';
  const base = document.createElementNS(svgNS,'svg');
  const route = document.createElementNS(svgNS,'polyline');
  base.append(route);
  const light = document.createElement('canvas');
  light.className = 'signal-current';
  const lightContext = light.getContext('2d');
  for (const wave of waves) {
    wave.edgeLight = document.createElement('span');
    wave.band = document.createElement('canvas');
    wave.ctx = wave.band.getContext('2d');
  }
  // Keep the progress ring on the compositor with the travelling light.
  const ringHalves = ['start','end'].map(side => {
    const half = document.createElement('span');
    half.className = 'signal-progress signal-progress-' + side;
    half.setAttribute('aria-hidden','true');
    return half;
  });
  const scrollClock = window.ScrollTimeline && CSS.supports('animation-timeline: scroll()')
    ? new ScrollTimeline({source:document.scrollingElement,axis:'block'}) : null;
  let compact, scale, travel, settling, rebuild;
  let fibers, length, left, right, height, width, limit, ink, eye, stops;
  let frame = 0, lastTime = 0, timer, start, enabled, dirty = true, moving = false;
  let reading, cursor, breath = 0, pointer, angle, landed;
  const duration = 4700;

  // Allow a deliberate sweep across each gap, with the whole turn in view.
  // Taller sections get more vertical travel, even when opened after page load.
  function timeline(origin, finish) {
    const view = min(innerHeight, waves.at(-1).y*.32);
    const lead = max(0,origin-view*.9);
    stops = [{scroll:lead, distance:0}];
    waves.forEach((wave,i) => {
      if (!i) {
        stops.push({scroll:max(lead+100,wave.y-min(view*.30,wave.y*.43)), distance:wave.exit});
        return;
      }
      const center = wave.y-view*.51;
      const gap = min(wave.y-waves[i-1].y, (waves[i+1]?.y ?? eye.y)-wave.y);
      const half = min(view*.235,gap*.31,width*.42);
      stops.push({scroll:center-half,distance:wave.entry},{scroll:center+half,distance:wave.exit});
    });
    const last = stops.at(-1).scroll;
    // Compress the full trip proportionally on unusually tall viewports.
    const end = max(limit, last + min(view*.49, (eye.y-waves.at(-1).y)*.58));
    // Keep the approach to the iris in view, including on tablets.
    const clearance = innerHeight + limit - eye.y - max(94,innerHeight*.135);
    const approach = min(view*.37, (end-last)*.53, max(114,clearance*1.12), 280);
    stops.push({scroll:end-approach,distance:finish},
      {scroll:end,distance:length});
    let previous = -1;
    for (const stop of stops) {
      stop.scroll = max(previous+1,stop.scroll);
      previous = stop.scroll;
    }
    const scale = limit / stops.at(-1).scroll;
    for (const stop of stops) stop.scroll *= scale;
    // Harmonic mean slopes keep the interpolant monotone through every bend.
    const slope = (a,b) => (b.distance-a.distance)/(b.scroll-a.scroll);
    stops.forEach((b,i) => {
      // Ease into the first ribbon and the iris.
      if (!i) b.slope = min(1,slope(b,stops[1]));
      else if (!stops[i+1]) b.slope = min(1,slope(stops[i-1],b));
      else {
        const a = slope(stops[i-1],b), c = slope(b,stops[i+1]);
        b.slope = 2*a*c/(a+c);
      }
    });
  }

  function distanceAt(scroll) {
    if (scroll <= stops[0].scroll) return 0;
    for (let i=1; i<stops.length; i++) {
      const a = stops[i-1], b = stops[i];
      if (scroll>b.scroll) continue;
      const span = b.scroll-a.scroll;
      const t = (scroll-a.scroll)/span;
      return mix(a.distance,b.distance,ease(t)) + span*t*(1-t)*((1-t)*a.slope-t*b.slope);
    }
    return length;
  }

  function measure() {
    const scroll = scrollY;
    const zone = finale.getBoundingClientRect();
    width = page.clientWidth;
    height = innerHeight;
    limit = max(1,root.scrollHeight-height);
    scale = min(2,devicePixelRatio || 1,Math.sqrt(2300000/(width*height)));
    eye = {x:width/2,y:zone.top+scroll+zone.height/2,top:zone.top+scroll,height:zone.height,
      scale:min(zone.height/292,width/595)};
    dirty = false;
    for (const track of tracks) {
      const rect = track.element.getBoundingClientRect();
      track.top = rect.top + scroll;
      track.height = rect.height;
    }
    if (compact) {
      const origin = layer.getBoundingClientRect().top;
      const starts = waves.map(wave => wave.after.getBoundingClientRect().top);
      for (let i=0;i<waves.length;i++) {
        const light = waves[i].edgeLight;
        light.style.top = starts[i]-origin+'px';
        light.style.height = (starts[i+1] ?? zone.top)-starts[i]+'px';
      }
      sizeCanvas(eyeContext,0,0,width,zone.height);
      return;
    }
    const art = stage.parentElement.getBoundingClientRect();
    const box = guide.getBoundingClientRect();
    const margin = min(29,box.left/2,(width-box.right)/2);
    left = box.left-margin;
    right = box.right+margin;
    const radius = min(45,(box.left-left)*1.45,(right-box.right)*1.6);
    waves.forEach((wave,i) => {
      const from = wave.before.getBoundingClientRect().bottom;
      const gap = max(0,wave.after.getBoundingClientRect().top - from);
      wave.y = scroll + from + gap * (i ? .5 : .12);
      wave.amplitude = min(35,gap * (i ? .40 : .68));
    });

    const y = waves[0].y;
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
    function stemPath(quad,cubic,d) {
      cubic(x+10,drop+d,x+span*.13,drop+d,x+span*.3,drop+d);
      quad(edge-corner,drop-d,edge-corner*.72,drop);
      quad(edge+d,drop+d,edge+d,drop+corner);
      cubic(edge+d,y-5+d,edge-13,y+d,outlet,y);
    }
    fibers = stage.hidden ? [] : [-1,-.5,.5,1].map(k => {
      const fiber = new Path2D();
      fiber.moveTo(x,stem);
      stemPath(fiber.quadraticCurveTo.bind(fiber),fiber.bezierCurveTo.bind(fiber),k*spread);
      return fiber;
    });
    path.length = 0;
    length = 0;
    path.push(stage.hidden ? {x:right,y,d:0} : {x,y:stem,d:0});
    if (!stage.hidden) stemPath(bend,curve,0);
    waves.forEach((wave,i) => {
      const sign = i%2 ? 1 : -1;
      const from = i%2 ? left : right, to = i%2 ? right : left;
      const y = wave.y;
      if (i) {
        lineTo(from,y-radius);
        wave.entry = length;
        bend(from,y,from+sign*radius,y);
      }
      wave.x0 = left+radius;
      wave.edge = i ? right-radius : stage.hidden ? right : outlet;
      wave.start = length;
      lineTo(to-sign*radius,y);
      wave.finish = length;
      bend(to,y,to,y+radius);
      wave.exit = length;
    });
    const endRadius = min(94,zone.height*.34);
    lineTo(left,eye.y-endRadius);
    const finish = length;
    bend(left,eye.y,left+endRadius,eye.y);
    lineTo(eye.x,eye.y);
    timeline(stage.hidden ? y : stem,finish);
    route.setAttribute('points',path.map(p => p.x+','+p.y).join(' '));
    route.setAttribute('stroke',ink[0]);
    const inset = max(0,Math.floor(left-12));
    waves.forEach((wave,i) => {
      const top = !i && !stage.hidden ? min(stem-8,wave.y-48) : wave.y-48;
      wave.top = top;
      wave.bottom = wave.y+48;
      const painted = wave.band.width > 0;
      sizeCanvas(wave.ctx,inset,top,width-2*inset,i ? 96 : wave.bottom-top);
      // Expanding a section only moves the bands below it. Reuse their pixels.
      const key = [scale,width,ink[0],wave.x0,wave.edge,wave.amplitude].join('/');
      if (!i || !painted || wave.key!==key) {
        wave.key = key;
        prepareRibbon(wave,i);
        ribbon(wave,i,0);
      }
    });
    // Opening the gallery changes its height every frame. Keep the line
    // aligned, but rebuild the travel animation just once at the end.
    clearTimeout(rebuild);
    if (!travel) prepareCurrent();
    else rebuild = setTimeout(prepareCurrent,80);
    sizeCanvas(eyeContext,0,0,width,zone.height);
  }

  function sizeCanvas(ctx,x,y,w,h) {
    const node = ctx.canvas;
    const cols = Math.ceil(w*scale), rows = Math.ceil(h*scale);
    if (node.width !== cols) node.width = cols;
    if (node.height !== rows) node.height = rows;
    node.style.left = x+'px';
    node.style.top = y+'px';
    node.style.width = w+'px';
    node.style.height = h+'px';
    ctx.setTransform(cols/w,0,0,rows/h,-x*cols/w,-y*rows/h);
    ctx.lineCap = ctx.lineJoin = 'round';
  }

  function stroke(ctx,shape,color,size,alpha) {
    ctx.strokeStyle = color;
    ctx.lineWidth = size;
    ctx.globalAlpha = alpha;
    ctx.stroke(shape);
  }

  function glow(ctx,x,y,rx,ry,color,opacity) {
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

  // Geometry, strand phases and tints are constant until a resize or theme change.
  function prepareRibbon(wave,i) {
    const {ctx,x0,edge} = wave;
    const span = edge-x0;
    const reach = min(span*.39,265);
    const rest = mix(x0,edge,i%2 ? .29 : .71);
    const steps = Math.ceil(span/9);
    const colors = ink.slice(0,3).map(color => {
      const tint = ctx.createLinearGradient(x0,0,edge,0);
      tint.addColorStop(0,color+'00');
      tint.addColorStop(.06,color);
      tint.addColorStop(.88,color);
      tint.addColorStop(1,color+'00');
      return tint;
    });
    const samples = Array.from({length:steps+1},(_,j) => {
      const x = x0+span*j/steps;
      const taper = ease(clamp(min(x-x0,edge-x)/min(52,span*.21)));
      return {x,taper,angle:(x-rest)/reach*4.6,a:0,b:0,c:0};
    });
    const count = span<550 ? 9 : 13;
    const strands = Array.from({length:count},(_,n) => {
      const k = n/(count-1)*2-1;
      const outer = abs(k)===1;
      return {k,cosine:cos(k*1.35),sine:sin(k*1.35),color:colors[outer ? 0 : k<0 ? 2 : 1],
        width:n===0 ? 1.3 : .85,opacity:outer ? .74 : .42};
    });
    Object.assign(wave,{reach,rest,samples,strands});
  }

  // Paint each band on layout, then touch it only for idle and pointer motion.
  function ribbon(wave,i,pulse) {
    const {ctx,y,amplitude,top,bottom,reach,rest,samples,strands} = wave;
    ctx.clearRect(0,top,width,bottom-top);
    if (!i) fibers.forEach((fiber,n) => stroke(ctx,fiber,ink[n<2 ? 2 : 1],.85,.30+.12*pulse));
    if (amplitude<1) return;
    const focus = mix(rest,wave.aim ?? rest,wave.pull || 0);
    const phase = i*1.48 + pulse*.36;
    const heightScale = amplitude*(.48+.38*(wave.pull || 0)+.10*pulse);
    // Compute the shared sine and cosine just once per column of the bundle.
    for (const p of samples) {
      const a = (p.x-focus)/reach;
      const envelope = exp(-a*a*.78);
      const amp = heightScale*(.22+.78*envelope)*p.taper;
      const angle = p.angle+phase;
      p.a = .43*amp*sin(angle);
      p.b = .43*amp*cos(angle);
      p.c = .53*amp*cos(angle*.82-phase*.45);
    }
    for (const strand of strands) {
      ctx.beginPath();
      for (const p of samples) {
        ctx.lineTo(p.x,y+p.a*strand.cosine+p.b*strand.sine+p.c*strand.k);
      }
      ctx.strokeStyle = strand.color;
      ctx.lineWidth = strand.width;
      ctx.globalAlpha = .35*strand.opacity;
      ctx.stroke();
    }
  }

  // One small transparent strip carries the pulse. It shortens at bends so
  // neither end sweeps across the text, then unfurls on the straight runs.
  function prepareCurrent() {
    const ctx = lightContext;
    sizeCanvas(ctx,0,0,360,56);
    ctx.clearRect(0,0,360,56);
    glow(ctx,180,28,176,26,ink[1],.095);
    glow(ctx,180,28,142,5,ink[0],.18);
    const tint = ctx.createLinearGradient(0,0,360,0);
    tint.addColorStop(0,ink[1]+'00');
    tint.addColorStop(.38,ink[1]);
    tint.addColorStop(.50,ink[0]);
    tint.addColorStop(.62,ink[1]);
    tint.addColorStop(1,ink[1]+'00');
    const strip = new Path2D();
    strip.moveTo(0,28);
    strip.lineTo(360,28);
    stroke(ctx,strip,tint,10,.055);
    stroke(ctx,strip,tint,4,.17);
    stroke(ctx,strip,tint,1.65,.69);
    for (const k of [-1,-.55,.55,1]) {
      const curve = new Path2D();
      curve.moveTo(0,28);
      curve.bezierCurveTo(93,28,117,28+20*k,180,28+5*k);
      curve.bezierCurveTo(245,28-13*k,274,28,360,28);
      stroke(ctx,curve,tint,.95,.5);
    }

    // Sample the eased route once per layout. Unwrap the angle to avoid a
    // full spin when the strip crosses the leftward direction.
    const frames = [];
    const count = min(1600,Math.ceil(limit/4));
    let rotation = 0;
    for (let i=0; ; ) {
      const distance = distanceAt(limit*i/count);
      const head = pointAt(distance);
      const a = pointAt(max(0,distance-6)), b = pointAt(min(length,distance+6));
      const change = Math.atan2(b.y-a.y,b.x-a.x)-rotation;
      rotation += Math.atan2(sin(change),cos(change));
      const room = min(distance-path[head.next-1].d,path[head.next].d-distance);
      const span = .14+.86*ease(clamp(room/170));
      const thickness = .42+.58*span;
      const x = (head.x-180).toFixed(2), y = (head.y-28).toFixed(2);
      const transform = `translate3d(${x}px,${y}px,0) rotate(${rotation.toFixed(4)}rad) scale(${span.toFixed(3)},${thickness.toFixed(3)})`;
      frames.push({offset:i/count,transform});
      if (i===count) break;
      // Spend the samples on the bends. The browser interpolates long runs.
      i = min(count,i+(room>190 ? 6 : room>72 ? 3 : 1));
    }
    travel?.cancel();
    if (scrollClock) {
      travel = light.animate(frames,{timeline:scrollClock,fill:'both'});
    } else {
      travel = light.animate(frames,{duration:1000,fill:'both'});
      travel.pause();
      travel.currentTime = 1000*clamp(scrollY/limit);
    }
  }

  function onScroll() {
    if (!enabled) return;
    if (!compact) {
      if (!settling) light.classList.add('is-moving');
      clearTimeout(settling);
      settling = setTimeout(() => {
        settling = null;
        light.classList.remove('is-moving');
        schedule();
      },110);
    }
    schedule();
  }

  // Paint the fine nerve mesh and iris once per palette. Only the eyelids,
  // the travelling signal and the light reflected by the pupil move.
  function paintIris(surface,gold) {
    const light = gold ? '#ffe4ac' : '#9afaff';
    const blue = gold ? '#ff8b38' : '#0088ff';
    const violet = gold ? '#ae395f' : '#5841ee';
    const g = surface.getContext('2d');
    g.setTransform(2,0,0,2,460,208);
    let seed = 396;
    function random() {
      seed = seed * 16807 % 2147483647;
      return seed/2147483647;
    }
    function disk(x,y,r,color) {
      g.fillStyle = color;
      g.beginPath();
      g.arc(x,y,r,0,2*PI);
      g.fill();
    }
    function radial(radius,stops) {
      const grad = g.createRadialGradient(0,0,0,0,0,radius);
      for (const [t,color] of stops) grad.addColorStop(t,color);
      disk(0,0,radius,grad);
    }
    function line(a,b,color,size) {
      g.strokeStyle = color;
      g.lineWidth = size;
      g.beginPath();
      g.moveTo(...a);
      g.lineTo(...b);
      g.stroke();
    }
    g.fillStyle = '#010b25';
    g.fillRect(-230,-104,460,208);
    g.save();
    g.scale(2.4,1);
    radial(105,[[0,violet],[.46,blue+'b4'],[.87,'#03163e'],[1,'#010b25']]);
    g.restore();
    // Triangulated synapses between the iris and the two corners.
    for (const sign of [-1,1]) {
      const nodes = [];
      for (let i=0; i<114; i++) {
        const x = 68+random()*139;
        const p = [x*sign,(random()-.5)*(215-x)*1.25];
        for (const q of nodes) {
          const d2 = (p[0]-q[0])**2+(p[1]-q[1])**2;
          if (d2<32**2 && d2>5**2) line(p,q,x>160 ? light+'36' : light+'62',.62);
        }
        nodes.push(p);
        disk(...p,random()*1.7,random()>.25 ? light : blue);
      }
    }
    radial(98,[[0,'#000717'],[.74,'#010822'],[.86,blue],[.88,light],[.9,blue],[1,blue+'00']]);
    radial(85,[[0,'#010317'],[.35,'#081540'],[.45,blue],[.53,light],[.62,blue],
      [.76,violet],[.93,'#061445'],[1,blue]]);
    const ray = (a,r) => [r*cos(a),r*sin(a)];
    const tints = [light,blue,'#ffffff','#010824',violet];
    for (let i=0; i<1250; i++) {
      const a = i*PI*2/1250;
      const r = 30+random()*32;
      const tint = tints[i%5];
      g.globalAlpha = .14+random()*.72;
      line(ray(a,r),ray(a+(random()-.5)*.11,r+random()*(84-r)),tint,.25+random());
    }
    g.globalAlpha = 1;
    for (let i=0; i<80; i++) {
      const a = random()*PI*2;
      const r = 36+random()*49;
      g.beginPath();
      g.arc(0,0,r,a,a+random()*.62);
      g.lineWidth = random()*.82+.32;
      g.strokeStyle = i%3 ? light+'88' : '#ffffffb0';
      g.stroke();
      disk(...ray(a,r),random()*1.22,light);
    }
    radial(41,[[0,'#010519'],[.76,'#010417'],[.82,'#021536'],[.86,light],[1,blue+'00']]);
    disk(-18,-28,7.5,'#ffffffdd');
    disk(-30,-18,3,'#ffffffa8');
    disk(20,23,2,light);
  }

  // Build each colour only once, before the finale enters the viewport.
  const irises = new Map();
  let texture;
  function prepareEye() {
    const gold = ink===palettes.morning || ink===palettes.dusk;
    if (irises.has(gold)) return irises.get(gold);
    const light = gold ? '#ffe4ac' : '#9afaff';
    const branches = [];
    for (let i=0;i<18;i++) {
      const s = i%2 ? -1 : 1;
      const k = (i-8.5)/8.5;
      const branch = new Path2D();
      branch.moveTo(s*195,0);
      branch.bezierCurveTo(s*288,k*15,s*318,68*k,s*414,-12*k);
      branch.quadraticCurveTo(s*475,-42*k,s*590,12*k);
      branches.push(branch);
    }
    const entry = {branches,light,surface:null};
    irises.set(gold,entry);
    let worker;
    function ready(surface) {
      worker?.terminate();
      entry.surface = surface;
      if (texture===entry) schedule();
    }
    function fallback() {
      worker?.terminate();
      function prepare() {
        const surface = document.createElement('canvas');
        surface.width = 920;
        surface.height = 416;
        paintIris(surface,gold);
        ready(surface);
      }
      if (window.requestIdleCallback) requestIdleCallback(prepare,{timeout:1500});
      else setTimeout(prepare,120);
    }
    if (scriptURL && window.Worker && window.OffscreenCanvas?.prototype.transferToImageBitmap) {
      try {
        worker = new Worker(scriptURL);
        worker.onmessage = e => ready(e.data);
        worker.onerror = event => {
          event.preventDefault();
          fallback();
        };
        worker.postMessage(gold);
      } catch {
        fallback();
      }
    } else fallback();
    return entry;
  }

  function drawEye(arrival,pulse,now) {
    if (!texture.surface) return;
    const {x,scale} = eye;
    const ctx = eyeContext;
    ctx.clearRect(0,0,width,eye.height);
    ctx.save();
    ctx.translate(x,eye.height/2);
    ctx.scale(scale,scale);
    const open = ease(clamp((arrival-.12)/.84));
    const flash = sin(PI*open);
    const spread = min(560,x/scale);
    const tint = ctx.createLinearGradient(-spread,0,spread,0);
    tint.addColorStop(0,ink[0]+'00');
    tint.addColorStop(.31,ink[1]);
    tint.addColorStop(.50,ink[0]);
    tint.addColorStop(.69,ink[1]);
    tint.addColorStop(1,ink[0]+'00');
    glow(ctx,0,0,385,146,ink[1],.13+.29*open+.10*pulse);
    if (!compact) texture.branches.forEach((branch,i) => stroke(ctx,branch,tint,i%4 ? .88 : 1.55,.37+.2*open));
    const lid = (h,w) => {
      const shape = new Path2D();
      shape.moveTo(-w,0);
      shape.bezierCurveTo(-w*.36,-h*1.35,w*.36,-h*1.35,w,0);
      shape.bezierCurveTo(w*.37,h*1.23,-w*.37,h*1.23,-w,0);
      shape.closePath();
      return shape;
    };
    for (let n=1;n<=10;n++) {
      const h = (96+n*4.4)*open + n*1.8*(1-open) + 2.8*pulse;
      stroke(ctx,lid(h,205+sin(n*1.17)*n*3),ink[n%3],n%4 ? .8 : 1.5,.51-n*.038);
    }
    const aperture = lid(98*open+1,207);
    ctx.save();
    ctx.clip(aperture);
    ctx.globalAlpha = 1;
    ctx.drawImage(texture.surface,-230,-104,460,208);
    if (landed!=null) {
      const t = clamp((now-landed)/1050);
      const surge = sin(PI*t)**2;
      const ring = new Path2D();
      ring.arc(0,0,14+t*90,0,2*PI);
      stroke(ctx,ring,texture.light,2.1,surge*.68);
      stroke(ctx,ring,texture.light,12,surge*.14);
      glow(ctx,0,0,205,18,texture.light,surge*.48);
      if (t<1) moving = true;
      else landed = undefined;
    }
    ctx.restore();
    stroke(ctx,aperture,ink[1],5,.46);
    stroke(ctx,aperture,ink[0],2.35,.96);
    stroke(ctx,aperture,texture.light,1.08,.94);
    for (const x of [-207,207]) glow(ctx,x,0,45,17,ink[1],.48+.38*flash);
    glow(ctx,0,0,305,7+flash*9,texture.light,.28*(1-open)+.39*flash);
    glow(ctx,0,0,58,58,ink[1],open*(.32+.34*pulse));
    ctx.restore();
  }

  function draw(now) {
    frame = 0;
    if (!enabled || document.hidden || !canvas.isConnected || gate?.open) return;
    // Cap the idle breath at 30 fps. A gesture uses the display's refresh rate.
    if (!dirty && !moving && scrollY===reading && start!=null && now-lastTime<31) return schedule();
    const resized = dirty;
    if (dirty) measure();
    const dt = min(moving ? 50 : 17,max(1,now-lastTime));
    lastTime = now;
    moving = false;
    const scroll = min(limit,max(0,scrollY));
    const progressAngle = Math.round(scroll/limit*360);
    if ((compact || !scrollClock) && angle!==progressAngle) {
      angle = progressAngle;
      back.style.setProperty('--reading-angle',angle+'deg');
    }
    const t = start == null ? 0 : clamp((now-start)/duration);
    const pulse = t < 1 && !settling ? sin(PI*t)**2 : 0;
    function follow(value,target,ms,threshold) {
      if (value==null || abs(value-target)<threshold) return target;
      moving = true;
      return mix(value,target,1-exp(-dt/ms));
    }
    let mapLight = 0;
    if (compact) {
      // Only the small canvas inside the finale is painted on mobile.
      const bottom = scroll+height-eye.top;
      reading = scroll;
      if (bottom>0) {
        const target = clamp(bottom/min(eye.height,height*.65));
        const last = cursor;
        cursor = resized ? target : follow(last,target,68,.002);
        if (cursor<.965) landed = undefined;
        else if (last<1 && cursor===1) landed = now;
        drawEye(cursor,pulse,now);
      } else {
        cursor = 0;
        landed = undefined;
      }
    } else {
      reading = scroll;
      if (!scrollClock) travel.currentTime = 1000*scroll/limit;
      const last = cursor;
      cursor = distanceAt(scroll);
      const intro = clamp(cursor/waves[0].exit);
      const arrival = clamp(1-(length-cursor)/(length-stops.at(-2).distance));
      if (!settling) waves.forEach((wave,i) => {
        if (wave.bottom < scroll || wave.top > scroll+height) return;
        const dy = pointer ? abs(wave.y-reading-pointer.y) : Infinity;
        const weight = ease(clamp(1-dy/(wave.amplitude*2+28)));
        if (!weight && !wave.pull && !pulse && !wave.pulse) return;
        if (weight) wave.aim = follow(wave.aim,pointer.x,80,.12);
        wave.pull = follow(wave.pull,weight,115,.002);
        wave.pulse = pulse;
        ribbon(wave,i,pulse);
      });
      if (arrival<.965) landed = undefined;
      else if (last!=null && last<length-1 && cursor>=length-1) landed = now;
      if (eye.y-reading < height+eye.scale*160) drawEye(arrival,pulse,now);
      mapLight = (1-intro) * (pulse*.76 + (settling ? .26 : 0));
    }
    if (mapLight !== breath && !stage.hidden) {
      breath = mapLight;
      stage.dispatchEvent(new CustomEvent('map:breath',{detail:breath}));
    }
    for (const track of tracks) {
      const progress = clamp((reading + height - track.top) / (height + track.height));
      if (progress === track.progress) continue;
      track.progress = progress;
      track.element.style.setProperty('--view-delay',-progress+'s');
    }
    if (t===1) {
      start = null;
      if (!compact) timer = setTimeout(beginPulse,7300);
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
    finale.hidden = reduced.matches || stage.dataset.paused === 'true';
    const active = !finale.hidden && !document.hidden && !gate?.open && canvas.isConnected;
    const modeChanged = compact !== phone.matches;
    if (modeChanged) {
      compact = phone.matches;
      if (compact) {
        layer.replaceChildren(...waves.map(wave => wave.edgeLight));
        // Release desktop drawing buffers on rotation or a narrow window.
        for (const node of [light,...waves.map(wave => wave.band)]) node.width = 0;
      } else {
        layer.replaceChildren(base,...waves.map(wave => wave.band),light);
      }
      page.classList.toggle('has-edge-light',compact);
    }
    if (enabled !== active || modeChanged) {
      enabled = active;
      canvas.hidden = !active;
      page.classList.toggle('has-signal',active);
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      start = null;
      frame = 0;
      travel?.cancel();
      travel = null;
      clearTimeout(settling);
      clearTimeout(rebuild);
      settling = null;
      light.classList.remove('is-moving');
      const ring = active && !compact && !!scrollClock;
      back.classList.toggle('has-progress',ring);
      if (ring) back.append(...ringHalves);
      else ringHalves.forEach(half => half.remove());
      reading = cursor = pointer = landed = undefined;
      angle = undefined;
      back.style.removeProperty('--reading-angle');
      if (active && !compact) timer = setTimeout(beginPulse,1200);
    }
    if (!enabled) return;
    ink = palettes[root.dataset.theme] || palettes.dark;
    texture = prepareEye();
    invalidate();
  }
  const sizes = new ResizeObserver(invalidate);
  sizes.observe(page);
  sizes.observe(stage);
  sizes.observe(finale);
  for (const section of sections) sizes.observe(section);
  new MutationObserver(sync).observe(root,{attributeFilter:['data-theme']});
  new MutationObserver(sync).observe(stage,{attributeFilter:['data-paused','hidden']});
  if (gate) new MutationObserver(sync).observe(gate,{attributeFilter:['open']});
  window.addEventListener('scroll',onScroll,{passive:true});
  window.addEventListener('resize',invalidate);
  window.addEventListener('pageshow',sync);
  document.addEventListener('pointermove',e => {
    if (!enabled || compact || settling || e.pointerType !== 'mouse') return;
    const near = waves.some(w => abs(w.y-scrollY-e.clientY)<w.amplitude*2+28);
    if (!near && !pointer) return;
    pointer = near ? {x:max(left,min(right,e.clientX)),y:e.clientY} : undefined;
    schedule();
  },{passive:true});
  document.addEventListener('pointerleave',() => { pointer=undefined; schedule(); });
  document.addEventListener('visibilitychange',sync);
  phone.addEventListener('change',sync);
  reduced.addEventListener('change',sync);
  sync();
})();
