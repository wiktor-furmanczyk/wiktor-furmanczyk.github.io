// A single scroll-controlled impulse connects the brain, the sections and the iris.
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

  // Geometry is in document coordinates. SVG measures the exact curves that the
  // canvas paints, so a change of direction never shortcuts a corner.
  const path = document.createElementNS('http://www.w3.org/2000/svg','path');
  const sections = [...page.querySelectorAll(':scope > section')];
  const finale = document.createElement('div');
  finale.className = 'signal-finale';
  finale.setAttribute('aria-hidden','true');
  page.append(finale);
  let route, fibers, length, left, right, height, width, limit, ink, eye, stops;
  let frame = 0, lastTime = 0, timer, start, enabled, dirty = true, moving = false;
  let reading, cursor, speed = 0, breath = 0, pointer, angle, landed;
  let travelDistance, travelScroll, travelInput, inputLimit, swipe, pending = 0;
  const crossings = [];
  const swipeScale = .42;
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
      // A nonzero end slope keeps the first and last wheel steps short.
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

  // Along the margins one input pixel moves the light one pixel. Wide
  // crossings take fewer turns of the wheel, with a gentler boost on phones.
  function crossing(start,end) {
    const span = end-start;
    if (span<=0) return;
    const boost = min(3.6,max(1.6,span/280));
    crossings.push({start,end,ramp:min(156,span*.25),saving:1-1/boost});
  }

  // Integrate the change of pace through both bends. Mapping an absolute
  // position rather than scaling each wheel event makes every step reversible.
  function rampArea(x,ramp) {
    if (x<=0) return 0;
    return x<ramp ? x*x/(2*ramp) : x-ramp/2;
  }
  function inputAt(distance) {
    let input = distance;
    for (const {start,end,ramp,saving} of crossings) {
      if (distance<=start) break;
      const d = min(distance,end);
      input -= saving*(rampArea(d-start,ramp)-rampArea(d-end+ramp,ramp));
    }
    return input;
  }

  function invert(curve,value,low,high) {
    if (value<=curve(low)) return low;
    if (value>=curve(high)) return high;
    while (high-low>.0001) {
      const mid = (low+high)/2;
      if (curve(mid)<value) low = mid;
      else high = mid;
    }
    return (low+high)/2;
  }

  function advance(amount) {
    const scroll = min(limit,max(0,scrollY));
    const lead = stops[0].scroll;
    if (travelScroll!==scroll) {
      // A short viewport may have to scroll to the brain before the path starts.
      travelInput = scroll<lead ? scroll-lead : inputAt(distanceAt(scroll));
    }
    travelInput = min(inputLimit,max(-lead,travelInput+amount));
    travelDistance = travelInput<=0 ? 0 : invert(inputAt,travelInput,0,length);
    const y = travelInput<=0 ? lead+travelInput : invert(distanceAt,travelDistance,lead,limit);
    // Avoid losing a pixel on the return trip in browsers that floor scrollTo.
    const top = abs(y-Math.round(y))<.001 ? Math.round(y) : y;
    window.scrollTo({top,behavior:'instant'});
    travelScroll = scrollY;
    if (travelInput===inputLimit || travelInput===-lead) pending = 0;
  }

  canvas.addEventListener('signal:advance', ({detail}) => {
    if (!enabled || !detail || gate?.open) return;
    if (dirty) measure();
    cancelInput();
    advance(detail);
    schedule();
  });

  function cancelInput() {
    swipe = undefined;
    pending = 0;
  }
  function beginSwipe(event) {
    if (event.touches.length!==1) return cancelInput();
    if (!enabled) return;
    cancelInput();
    if (event.defaultPrevented || window.visualViewport?.scale>1.01 ||
        document.querySelector('dialog[open]') || window.getSelection()?.isCollapsed===false ||
        event.target.closest('input:focus, input[type=range], textarea, select, [contenteditable], .grid-handle, .theme-options')) return;
    const finger = event.touches[0];
    swipe = {x:finger.clientX, y:finger.clientY, vertical:false};
  }
  function moveSwipe(event) {
    if (!swipe) return;
    if (!event.cancelable || event.defaultPrevented || event.touches.length!==1 ||
        window.visualViewport?.scale>1.01) return cancelInput();
    const finger = event.touches[0];
    const dy = swipe.y-finger.clientY;
    if (!swipe.vertical) {
      const dx = abs(swipe.x-finger.clientX);
      if (max(dx,abs(dy))<4) return;
      if (dx>=abs(dy)) return cancelInput();
      swipe.vertical = true;
    }
    event.preventDefault();
    swipe.y = finger.clientY;
    if (pending*dy<0) pending = 0;
    pending += dy*swipeScale;
    schedule();
  }

  function moveSwipeFrame(dt) {
    if (!pending) return false;
    const step = abs(pending)<.08 ? pending :
      Math.sign(pending)*min(abs(pending)*(1-exp(-dt/52)),dt*.68);
    pending -= step;
    advance(step);
    return !!pending;
  }

  function measure() {
    travelScroll = undefined;
    const scroll = scrollY;
    const art = stage.parentElement.getBoundingClientRect();
    const box = guide.getBoundingClientRect();
    const zone = finale.getBoundingClientRect();
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    limit = max(1,root.scrollHeight - innerHeight);
    const margin = min(29,box.left/2,(width-box.right)/2);
    left = box.left-margin;
    right = box.right+margin;
    const radius = min(45,(box.left-left)*1.45,(right-box.right)*1.6);
    eye = {x:width/2,y:zone.top+scrollY+zone.height/2,scale:min(zone.height/292,width/595)};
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
    const stemPath = d => `M${x} ${stem}
      C${x+10} ${drop+d} ${x+span*.13} ${drop+d} ${x+span*.3} ${drop+d}
      Q${edge-corner} ${drop-d} ${edge-corner*.72} ${drop}
      Q${edge+d} ${drop+d} ${edge+d} ${drop+corner}
      C${edge+d} ${y-5+d} ${edge-13} ${y+d} ${outlet} ${y}`;
    fibers = stage.hidden ? [] : [-1,-.5,.5,1].map(k => new Path2D(stemPath(k*spread)));
    let line = stage.hidden ? `M${right} ${y}` : stemPath(0);
    function distance() {
      path.setAttribute('d',line);
      return path.getTotalLength();
    }
    waves.forEach((wave,i) => {
      const sign = i%2 ? 1 : -1;
      const from = i%2 ? left : right, to = i%2 ? right : left;
      const y = wave.y;
      if (i) {
        line += ` V${y-radius}`;
        wave.entry = distance();
        line += ` Q${from} ${y} ${from+sign*radius} ${y}`;
      }
      wave.x0 = left+radius;
      wave.edge = i ? right-radius : stage.hidden ? right : outlet;
      wave.start = distance();
      line += ` H${to-sign*radius}`;
      wave.finish = distance();
      line += ` Q${to} ${y} ${to} ${y+radius}`;
      wave.exit = distance();
    });
    const endRadius = min(94,zone.height*.34);
    line += ` V${eye.y-endRadius}`;
    const finish = distance();
    line += ` Q${left} ${eye.y} ${left+endRadius} ${eye.y} H${eye.x}`;
    length = distance();
    route = new Path2D(line);
    timeline(stage.hidden ? y : stem,finish);
    crossings.length = 0;
    if (!stage.hidden) crossing(0,span);
    waves[0].entry = stage.hidden ? 0 : max(span,waves[0].start-span*.35);
    for (const wave of waves) crossing(wave.entry,wave.exit);
    crossing(finish,length);
    inputLimit = inputAt(length);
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

  // Each bundle opens around the actual tip. At rest an unoccupied
  // bundle can also respond to a nearby mouse.
  function ribbon(wave,i,head,scroll,energy,pulse) {
    const {y,amplitude,x0,edge} = wave;
    const screenY = y-scroll;
    if (screenY < -amplitude-28 || screenY > height+amplitude+28 || amplitude < 1) return;
    const span = edge-x0;
    const progress = clamp((cursor-wave.start)/(wave.finish-wave.start));
    const near = 1-ease(clamp(abs(y-head.y)/86));
    const front = mix(x0,edge,i%2 ? progress : 1-progress);
    const power = sin(PI*progress);
    const strength = .30 + .24*near + .07*energy;
    const reach = min(span*.39,265);
    const rest = mix(x0,edge,i%2 ? .29 : .71);
    const focus = mix(rest,wave.aim ?? rest,wave.pull);
    const phase = progress*PI*.72 + i*1.48 + pulse*.36;
    const heightScale = amplitude*(.41+.30*near+.08*energy+.13*wave.pull);
    const strands = span < 550 ? 9 : 13;
    const steps = Math.ceil(span/5);
    const samples = [];
    for (let j=0; j<=steps; j++) {
      const x = x0+span*j/steps;
      // Crossfade the two crests without dragging the entire wave back
      // to its idle position when the light turns into the margin.
      const a = (x-focus)/reach, b = (x-front)/reach;
      const envelope = mix(exp(-a*a*.78),exp(-b*b*.78),near);
      const taper = ease(clamp(min(x-x0,edge-x)/min(52,span*.21)));
      samples.push([x, heightScale*(.22+.78*envelope)*taper, (x-rest)/reach*4.6+phase]);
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
    if (power > .001) {
      glow(front,y,reach*.78,amplitude+6,ink[1],power*.14);
      glow(front,y,reach*.36,4,ink[0],power*.28);
    }
  }

  // Split and reconnect the wake along each straight side. The filaments
  // shrink before a turn and stay inside the page margins.
  function sideFibers(x,y,energy) {
    const side = waves.findIndex((w,i) => cursor>=w.exit &&
      cursor<=(waves[i+1]?.entry ?? stops.at(-2).distance));
    if (side<0) return;
    const a = waves[side].exit, b = waves[side+1]?.entry ?? stops.at(-2).distance;
    const reach = min(142, speed>0 ? cursor-a : b-cursor);
    if (reach<2) return;
    const extent = sin(PI*(cursor-a)/(b-a));
    energy *= ease(clamp(min(cursor-a,b-cursor)/75));
    const spread = min(12,x*.7,(width-x)*.7) * energy * (.3+.7*extent);
    const dy = -Math.sign(speed)*reach;
    glow(x,y+dy*.2,spread+4,reach*.66,ink[1],energy*.19);
    for (const k of [-1,-.56,.56,1]) {
      const strand = new Path2D();
      const d = spread*k;
      strand.moveTo(x,y);
      strand.bezierCurveTo(x+d*2,y+dy*.18,x-d*.46,y+dy*.58,x,y+dy);
      stroke(strand,ink[abs(k)===1 ? 2 : 0],.95,energy*.54);
    }
  }

  function drawBeam(head, energy, pulse, arrival) {
    // The wake shares the path with its tip, even on a reversal in the bend.
    const tail = max(0,min(length,cursor - speed*(width<550 ? 82 : 140)));
    const {x,y} = head;
    if (abs(tail-cursor)>1) {
      sideFibers(x,y,energy);
      const from = path.getPointAtLength(tail);
      const trail = ctx.createLinearGradient(from.x,from.y,x,y);
      trail.addColorStop(0,ink[1]+'00');
      trail.addColorStop(.68,ink[1]);
      trail.addColorStop(1,ink[0]);
      ctx.setLineDash([abs(tail-cursor),length+1]);
      ctx.lineDashOffset = -min(cursor,tail);
      stroke(route,trail,10,energy*.09);
      stroke(route,trail,4.5,energy*.29);
      stroke(route,trail,1.9,energy*.78);
      ctx.setLineDash([]);
      ctx.lineDashOffset = 0;
    }
    const cross = waves.reduce((v,w) => max(v,1-clamp(abs(w.y-y)/80)),0);
    const flare = cross*energy;
    const r = 3.15 + energy*.68 + pulse*.34 + flare*.35 + arrival*1.4;
    glow(x,y,r*5.7,r*5.7,ink[1],.52);
    glow(x,y,r*2.7,r*2.7,ink[0],.82);
    if (flare) glow(x,y,r*(1+5*flare),r,ink[3],flare*.38);
    glow(x,y,r*1.2,r*1.2,ink[3],.94);
  }

  // Paint the fine nerve mesh and iris once per palette. Only the eyelids,
  // the travelling signal and the light reflected by the pupil move.
  let texture;
  function eyeTexture() {
    const gold = ink===palettes.morning || ink===palettes.dusk;
    const light = gold ? '#ffe4ac' : '#9afaff';
    const blue = gold ? '#ff8b38' : '#0088ff';
    const violet = gold ? '#ae395f' : '#5841ee';
    const surface = document.createElement('canvas');
    surface.width = 920;
    surface.height = 416;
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
          const d = Math.hypot(p[0]-q[0],p[1]-q[1]);
          if (d<32 && d>5) line(p,q,x>160 ? light+'36' : light+'62',.62);
        }
        nodes.push(p);
        disk(...p,random()*1.7,random()>.25 ? light : blue);
      }
    }
    radial(98,[[0,'#000717'],[.74,'#010822'],[.86,blue],[.88,light],[.9,blue],[1,blue+'00']]);
    radial(85,[[0,'#010317'],[.35,'#081540'],[.45,blue],[.53,light],[.62,blue],
      [.76,violet],[.93,'#061445'],[1,blue]]);
    const ray = (a,r) => [r*cos(a),r*sin(a)];
    for (let i=0; i<1250; i++) {
      const a = i*PI*2/1250;
      const r = 30+random()*32;
      const tint = [light,blue,'#ffffff','#010824',violet][i%5];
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
    return {surface,branches,ink,light};
  }

  function drawEye(arrival,pulse,now) {
    if (texture?.ink!==ink) texture = eyeTexture();
    const {x,y,scale} = eye;
    ctx.save();
    ctx.translate(x,y);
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
    glow(0,0,385,146,ink[1],.13+.29*open+.10*pulse);
    texture.branches.forEach((branch,i) => stroke(branch,tint,i%4 ? .88 : 1.55,.37+.2*open));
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
      stroke(lid(h,205+sin(n*1.17)*n*3),ink[n%3],n%4 ? .8 : 1.5,.51-n*.038);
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
      stroke(ring,texture.light,2.1,surge*.68);
      stroke(ring,texture.light,12,surge*.14);
      glow(0,0,205,18,texture.light,surge*.48);
      if (t<1) moving = true;
      else landed = undefined;
    }
    ctx.restore();
    stroke(aperture,ink[1],5,.46);
    stroke(aperture,ink[0],2.35,.96);
    stroke(aperture,texture.light,1.08,.94);
    for (const x of [-207,207]) glow(x,0,45,17,ink[1],.48+.38*flash);
    glow(0,0,305,7+flash*9,texture.light,.28*(1-open)+.39*flash);
    glow(0,0,58,58,ink[1],open*(.32+.34*pulse));
    ctx.restore();
  }

  function draw(now) {
    frame = 0;
    if (!enabled || document.hidden || !canvas.isConnected || gate?.open) return;
    // Cap the idle breath at 30 fps. A gesture uses the display's refresh rate.
    if (!dirty && !moving && !pending && scrollY===reading && start!=null && now-lastTime<31) return schedule();
    if (dirty) measure();
    const dt = min(moving ? 50 : 17,max(1,now-lastTime));
    lastTime = now;
    moving = moveSwipeFrame(dt);
    const scroll = min(limit,max(0,scrollY));
    const controlled = travelScroll===scroll;
    if (!controlled) travelScroll = undefined;
    const progressAngle = Math.round(scroll/limit*360);
    if (angle!==progressAngle) {
      angle = progressAngle;
      back.style.setProperty('--reading-angle',angle+'deg');
    }
    const t = start == null ? 0 : clamp((now-start)/duration);
    const pulse = t < 1 ? sin(PI*t)**2 : 0;
    function follow(value,target,ms,threshold) {
      if (value==null || abs(value-target)<threshold) return target;
      moving = true;
      return mix(value,target,1-exp(-dt/ms));
    }
    const previous = reading ?? scroll;
    const jumped = abs(scroll-previous)>height*.48;
    reading = scroll;
    const last = cursor;
    cursor = controlled ? max(0,travelDistance) : distanceAt(reading);
    const delta = last==null ? 0 : cursor-last;
    if (speed*delta<0 || jumped) speed = 0;
    // Keep the wake legible at low speed without moving the tip.
    const gain = controlled ? 1.85 : 1.05;
    if (!jumped) speed = follow(speed,Math.tanh(delta/dt*gain),60,.003);
    const energy = abs(speed);
    const head = path.getPointAtLength(cursor);
    const intro = clamp(cursor/waves[0].exit);
    const arrival = clamp(1-(length-cursor)/(length-stops.at(-2).distance));

    ctx.clearRect(0,0,width,height);
    ctx.save();
    ctx.translate(0,-reading);
    if (waves[0].y+10 > reading) {
      fibers.forEach((fiber,i) => stroke(fiber,ink[i<2 ? 2 : 1],.85,.30+.12*(pulse+energy)));
    }
    stroke(route,ink[0],1.1,.20);
    if (cursor>0) {
      ctx.setLineDash([cursor,length+1]);
      stroke(route,ink[1],1.35,.46);
      ctx.setLineDash([]);
    }
    waves.forEach((wave,i) => {
      const dy = pointer ? abs(wave.y-reading-pointer.y) : Infinity;
      const weight = ease(clamp(1-dy/(wave.amplitude*2+28)));
      if (weight) wave.aim = follow(wave.aim,pointer.x,80,.12);
      wave.pull = follow(wave.pull,weight,115,.002);
      ribbon(wave,i,head,reading,energy,pulse);
    });
    if (arrival<.965) landed = undefined;
    else if (last!=null && last<length-1 && cursor>=length-1) landed = now;
    if (eye.y-reading < height+eye.scale*160) drawEye(arrival,pulse,now);
    drawBeam(head,energy,pulse,arrival);
    ctx.restore();

    const mapLight = (1-intro) * (pulse*.76 + energy*.38);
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
    finale.hidden = reduced.matches || stage.dataset.paused === 'true';
    const active = !finale.hidden && !document.hidden && !gate?.open && canvas.isConnected;
    if (enabled !== active) {
      enabled = active;
      canvas.hidden = !active;
      if (active) window.addEventListener('touchmove',moveSwipe,{passive:false});
      else window.removeEventListener('touchmove',moveSwipe);
      page.classList.toggle('has-signal',active);
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      start = null;
      frame = speed = 0;
      reading = cursor = pointer = landed = undefined;
      cancelInput();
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
  sizes.observe(finale);
  for (const section of sections) sizes.observe(section);
  new MutationObserver(sync).observe(root,{attributeFilter:['data-theme']});
  new MutationObserver(sync).observe(stage,{attributeFilter:['data-paused','hidden']});
  if (gate) new MutationObserver(sync).observe(gate,{attributeFilter:['open']});
  window.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',invalidate);
  window.addEventListener('touchstart',beginSwipe,{passive:true});
  window.addEventListener('touchend',() => { swipe = undefined; },{passive:true});
  window.addEventListener('touchcancel',cancelInput,{passive:true});
  window.addEventListener('pointerdown',cancelInput,true);
  for (const type of ['keydown','hashchange','blur','resize','pagehide']) {
    window.addEventListener(type,cancelInput);
  }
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
