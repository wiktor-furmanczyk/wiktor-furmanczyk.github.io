// A lateral view of the brain, drawn in the same 640 × 450 space as the four topic controls.
(() => {
  const canvas = document.querySelector('.neural-scene');
  const ctx = canvas?.getContext('2d');
  if (!ctx) return;
  const stage = canvas.parentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const tau = Math.PI * 2;
  const { sin, cos, sqrt, abs, min, max } = Math;

  // Separate silhouettes keep the brain stem and cerebellum behind the cortex.
  const outlines = [...stage.querySelectorAll('.neural-silhouette > path')].map(path => path.getAttribute('d'));
  const shapes = [
    [outlines[0],
      'M310 342 Q314 339 331 338 M305 321 Q321 320 334 325 M312 299 Q338 315 338 334 Q335 351 354 397'],
    [outlines[1],
      'M356 312 Q410 348 476 335 M354 303 Q415 337 484 322 M373 302 Q440 327 487 309 M394 300 Q443 316 486 296 M376 337 Q414 352 448 348'],
    [outlines[2],
      'M105 174 Q120 162 142 168 T183 146 Q195 129 231 127 M128 137 Q148 126 163 132 Q175 131 180 118 M163 108 Q195 113 209 100 Q223 89 238 96 T275 83 M202 86 Q202 97 195 102 M239 73 L252 81 M178 155 Q177 182 158 189 C140 197 120 178 98 201 M138 188 Q118 201 126 224 Q133 245 105 239 M151 269 Q139 247 157 238 T197 235 M143 222 Q144 207 173 207 C193 205 201 179 221 179 M200 149 Q212 150 232 143 Q254 135 261 153 Q266 165 255 181 M238 93 Q258 97 251 118 Q241 135 257 141 M295 61 Q279 70 284 92 C290 114 262 110 271 133 Q280 155 297 146 M300 84 C321 98 290 116 296 133 M347 60 C328 70 336 87 325 104 Q309 126 313 141 Q320 159 307 177 Q300 199 325 206 M326 109 Q337 99 351 105 M269 189 Q281 183 280 169 M195 275 Q195 251 213 233 C241 198 263 227 290 207 Q320 183 346 192 C375 202 379 168 415 178 M215 227 C221 211 203 211 217 198 Q231 184 251 195 M222 301 Q206 268 234 252 Q256 237 277 239 Q293 238 306 218 M240 282 Q248 263 278 264 C307 267 322 229 349 238 Q382 246 388 219 M263 316 Q255 292 289 285 Q310 282 329 265 M346 190 Q344 211 332 216 M396 71 Q373 70 362 92 C347 118 322 129 344 158 Q351 171 345 178 M370 145 Q381 141 379 124 Q376 110 398 94 T434 93 M385 126 Q411 115 423 129 Q437 147 420 157 Q397 170 376 164 M406 176 Q425 189 414 211 Q406 224 422 239 M440 99 Q435 130 459 132 Q474 134 482 121 M447 150 C458 143 487 160 473 178 Q456 189 462 206 M489 146 Q491 164 518 158 M432 184 Q450 206 440 225 T450 257 Q462 271 480 262 M538 199 Q509 212 492 184 M502 195 Q491 201 490 220 T466 235 M539 238 Q521 224 504 236 Q488 247 501 264 Q512 271 510 285 M333 298 Q349 270 372 275 Q404 284 412 247 M371 275 Q377 255 390 251 M424 291 Q446 278 431 259']
  ];

  const palettes = {
    dark: ['#135aff','#01adff','#68efff','#defdff','#9084ff'],
    light: ['#169aff','#48dcff','#acf7ff','#ffffff','#a0a9ff'],
    morning: ['#f69d43','#ffb954','#ffda7c','#fffde8','#f295c9'],
    dusk: ['#e076a2','#ff965c','#ffda91','#fff9de','#c89afa']
  };
  let seed = 63;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  // A small distance field gives each fold a rounded cross section and a shaded edge.
  function relief(outline, grooves) {
    const grid = document.createElement('canvas');
    grid.width = 640;
    grid.height = 450;
    const c = grid.getContext('2d');
    c.fillStyle = '#fff';
    c.fill(outline);
    c.strokeStyle = '#000';
    c.lineWidth = 2;
    c.stroke(grooves);
    const pixels = c.getImageData(0, 0, 640, 450).data;
    const d = new Float32Array(640 * 450);
    for (let i = 641; i < d.length - 641; i++) {
      if (pixels[i * 4] > 128) d[i] = min(d[i-1]+1, d[i-640]+1, d[i-641]+1.414, d[i-639]+1.414);
    }
    for (let i = d.length - 642; i >= 641; i--) {
      d[i] = min(d[i], d[i+1]+1, d[i+640]+1, d[i+641]+1.414, d[i+639]+1.414);
    }
    return { d, pixels };
  }

  function build() {
    return shapes.map(([path, lines], part) => {
      const outline = new Path2D(path);
      const grooves = new Path2D(lines);
      const {d, pixels} = relief(outline, grooves);
      const points = [];
      const stride = part === 2 ? 2.45 : 2;
      for (let row = 48; row < 416; row += stride) {
        for (let col = 80; col < 555; col += stride) {
          const x = col + 4 * sin(.064*row + .042*col) + random() * .85;
          const y = row + 4 * cos(.04*col - .064*row) + random() * .85;
          const index = Math.floor(y) * 640 + Math.floor(x);
          if (!pixels[index * 4 + 3]) continue;
          const r = d[index];
          const depth = sqrt(max(0, 1 - ((x-316)/235)**2 - ((y-192)/147)**2));
          const ridge = 1 - Math.exp(-r * .14);
          const z = part === 2 ? (depth * .8 + ridge * .23) : .22 + ridge * .15;
          const slope = (d[index+1281] - d[index-1281]) / 4;
          const light = (.48 + slope * .38) * ridge + .38 * (1 - depth);
          const violet = sin(x * .016 + y * .025) > .71;
          const tone = random() < .045 ? 3 : violet && random() < .7 ? 4 : light + random()*.44 > .85 ? 2 : light > .24 ? 1 : 0;
          points.push({x, y, z, tone, size: .26 + z*.13 + light * .84 + (random() ** 10) * .87, alpha: min(.97, (.1 + light) * (.44 + random() * .98))});
        }
      }
      return {outline, points};
    });
  }
  const sites = [[207,144],[403,125],[232,266],[455,239]];
  const channels = [
    [0, 266,119, 310,175, 340,169, 1],
    [1, 455,166, 386,185, 425,226, 3],
    [2, 286,243, 277,207, 372,196, 1],
    [3, 406,260, 347,245, 314,268, 2],
    [2, 171,244, 211,218, 164,172, 0],
    [0, 249,192, 328,219, 395,246, 3]
  ];
  const surfaces = {
    light: ['#247aff','#0038dc','#041c96','#008df0'],
    morning: ['#f69434','#c84626','#94253e','#d76323']
  };
  let colors, texture, anatomy;
  let frame = 0, visible = false, previous = 0, clock = 0;
  let x = 0, y = 0, aimX = 0, aimY = 0, pulse = 0;
  const gate = document.querySelector('.privacy-notice');
  const links = [];
  const nodes = [];
  const sparks = [];
  const sweepPoints = [];
  let sweep = 0;
  function network() {
    // Cache the distance of each sample from the brain stem once.
    for (const {points} of anatomy) {
      for (let i=0; i<points.length; i+=6) {
        const {x,y,z} = points[i];
        sweepPoints.push([x,y,z,Math.hypot((350-x)*.82,405-y)]);
      }
    }
    for (const [a, u, v, r, s, w, h, b] of channels) {
      const route = [sites[a], [u,v], [r,s], [w,h], sites[b]];
      links.push({route, a, b});
      nodes.push(...route.slice(1,-1));
    }
    const mesh = anatomy[2].points;
    for (let i=0; i<128; i++) {
      const p = mesh[Math.floor(random()*mesh.length)];
      const neighbors = nodes.map(other => ({other,d: Math.hypot(p.x-other[0],p.y-other[1])}))
        .sort((a,b) => a.d-b.d);
      const here = [p.x,p.y];
      sparks.push(p);
      for (const {d,other} of neighbors.slice(0,3)) {
        if (d < 84 && d > 14) links.push({route:[here,other]});
      }
      nodes.push(here);
    }
  }

  function glow(c, x, y, radius, color, alpha) {
    const g = c.createRadialGradient(x, y, 0, x, y, radius);
    g.addColorStop(0, color);
    g.addColorStop(.26, color + '64');
    g.addColorStop(1, color + '00');
    c.globalAlpha = alpha;
    c.fillStyle = g;
    c.fillRect(x-radius, y-radius, radius*2, radius*2);
  }
  function dot(c, x, y, r, color, opacity) {
    c.globalAlpha = opacity;
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, r, 0, tau);
    c.fill();
  }
  function drawTexture() {
    const mode = document.documentElement.dataset.theme;
    colors = palettes[mode] || palettes.dark;
    texture = document.createElement('canvas');
    texture.width = 1280;
    texture.height = 900;
    const c = texture.getContext('2d');
    c.scale(2, 2);
    const surface = surfaces[mode];
    const gradient = c.createLinearGradient(235,50,365,362);
    if (surface) [0, .42, .86, 1].forEach((stop, i) => gradient.addColorStop(stop, surface[i]));
    for (const {outline, points} of anatomy) {
      c.fillStyle = surface ? gradient : colors[0];
      c.globalAlpha = surface ? .98 : .16;
      c.shadowColor = colors[0];
      c.shadowBlur = 44;
      c.fill(outline);
      c.strokeStyle = colors[2];
      c.lineWidth = 1.2;
      c.globalAlpha = .5;
      c.stroke(outline);
      c.shadowBlur = 0;
      for (const p of points) dot(c, p.x, p.y, p.size, colors[p.tone], p.alpha);
    }
    for (const {route} of links) {
      c.strokeStyle = colors[2];
      c.globalAlpha = route.length > 2 ? .78 : .4;
      c.lineWidth = route.length > 2 ? 1.05 : .56;
      c.beginPath();
      for (const [x,y] of route) c.lineTo(x,y);
      c.stroke();
    }
    nodes.forEach(([x,y],i) => {
      if (i%3 === 0) glow(c,x,y,12,colors[2],.55);
      dot(c,x,y, i%3 === 0 ? 2 : 1, colors[3], i%3 === 0 ? 1 : .7);
    });
  }

  function render(now) {
    frame = 0;
    if (!visible || document.hidden || gate?.open || !canvas.isConnected || ctx.isContextLost?.()) return;
    if (!anatomy) {
      anatomy = build();
      network();
    }
    if (!texture) drawTexture();
    const still = reduced.matches || stage.dataset.paused === 'true';
    // At rest the pulse is slow. Avoid compositing at the monitor's full refresh rate.
    const moving = pulse > 0 || abs(aimX-x)+abs(aimY-y) > .02;
    if (!still && now-previous < (moving ? 15 : 32)) return schedule();
    const dt = min(66,now-previous);
    previous = now;
    if (!still) clock += dt * .001;
    const k = 1 - Math.exp(-dt/130);
    x = still ? 0 : x + (aimX-x)*k;
    y = still ? 0 : y + (aimY-y)*k;
    const t = still ? 0 : clock;
    const target = Number(canvas.dataset.target)-1;
    const active = canvas.dataset.state === 'listening';
    ctx.setTransform(canvas.width/640,0,0,canvas.height/450,0,0);
    ctx.clearRect(0,0,640,450);
    ctx.save();
    ctx.translate(x*4,y*4 + sin(t*.94)*2.5);
    ctx.drawImage(texture,0,0,640,450);
    ctx.globalCompositeOperation = 'lighter';
    // Bring successive folds into the light, with parallax based on surface depth.
    for (const p of sparks) {
      const phase = sin(t*2.15 - p.x*.027 + p.y*.009 + p.z*4);
      if (phase < .5) continue;
      const rise = (phase-.5)*2;
      const sx = p.x + x*p.z*9, sy = p.y + y*p.z*9;
      dot(ctx, sx, sy, .7 + p.z*1.35, colors[2], rise*.9);
    }
    if (!still && sweep > 0 && sweep < 1) {
      const radius = (1-sweep)*390;
      const brightness = min(1,sweep*7,(1-sweep)*8);
      for (const [px,py,depth,distance] of sweepPoints) {
        const light = 1 - abs(distance-radius)/32;
        if (light > 0) dot(ctx,px,py,.55 + light*(.95+depth*.75),colors[2], light*brightness);
      }
      for (const [nx,ny] of nodes) {
        const heat = 1 - abs(Math.hypot((350-nx)*.82,405-ny)-radius)/24;
        if (heat > 0) glow(ctx,nx,ny,20,colors[2],heat*brightness*.82);
      }
      glow(ctx,350,399,38,colors[2],sweep**5 * brightness);
    }
    ctx.translate(x*3, y*3);
    for (let i=0; i<channels.length; i++) {
      const {route, a, b} = links[i];
      const hot = target === a || target === b;
      const progress = (t*.42 + i*.27)%1 * (route.length-1);
      const j = Math.floor(progress);
      const fraction = progress-j;
      const u = route[j][0]*(1-fraction)+route[j+1][0]*fraction;
      const v = route[j][1]*(1-fraction)+route[j+1][1]*fraction;
      if (hot || active) {
        ctx.globalAlpha = hot ? .85 : .44;
        ctx.strokeStyle = colors[2];
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(route[j][0],route[j][1]);
        ctx.lineTo(u,v);
        ctx.stroke();
      }
      glow(ctx,u,v,hot ? 32 : 14, colors[2], hot ? .91 : .62);
      dot(ctx,u,v, hot ? 2.8 : 1.6, colors[3],.95);
    }
    if (target>=0 || active || pulse>0 || abs(x)+abs(y)>.05) {
      const [u,v] = sites[target] || [320+178*x,192+98*y];
      glow(ctx,u,v,96, colors[1],.55);
      glow(ctx,u,v,31, colors[2],.68);
      if (pulse>0 && !still) {
        ctx.globalAlpha = pulse;
        ctx.strokeStyle = colors[3];
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(u, v, 8 + (1-pulse)*100, 0, tau);
        ctx.stroke();
        pulse = max(0,pulse - dt/700);
      }
    }
    ctx.restore();
    if (!canvas.hasAttribute('data-ready')) canvas.setAttribute('data-ready','');
    if (!still) schedule();
  }
  function schedule() {
    if (!frame && visible && !document.hidden && !gate?.open) frame = requestAnimationFrame(render);
  }
  function resize() {
    const width = Math.min(1440,Math.round(canvas.clientWidth * min(devicePixelRatio || 1, 2.5)));
    if (width && canvas.width !== width) {
      canvas.removeAttribute('data-ready');
      canvas.width = width;
      canvas.height = Math.round(width * 450/640);
    }
    schedule();
  }
  function aim(e) {
    if (reduced.matches || stage.dataset.paused === 'true' || !e.isPrimary) return;
    const rect = canvas.getBoundingClientRect();
    aimX = (e.clientX-rect.left)/rect.width*2-1;
    aimY = (e.clientY-rect.top)/rect.height*2-1;
  }
  stage.addEventListener('map:sweep', e => { sweep = e.detail; });
  stage.addEventListener('pointermove',aim);
  stage.addEventListener('pointerdown',aim);
  stage.addEventListener('pointerleave',()=> {aimX=aimY=0;});
  canvas.addEventListener('contextlost', () => canvas.removeAttribute('data-ready'));
  canvas.addEventListener('contextrestored', () => { texture = null; schedule(); });
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(entries=>{
    visible=entries[0].isIntersecting;
    schedule();
  }).observe(canvas);
  new MutationObserver(()=>{texture=null;schedule();}).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  new MutationObserver(()=>{pulse=1;schedule();}).observe(canvas,{attributes:true,attributeFilter:['data-state','data-target']});
  new MutationObserver(schedule).observe(stage,{attributes:true,attributeFilter:['data-paused']});
  reduced.addEventListener('change',schedule);
  gate?.addEventListener('close',schedule);
  document.addEventListener('visibilitychange',schedule);
  window.addEventListener('pageshow',schedule);
})();
