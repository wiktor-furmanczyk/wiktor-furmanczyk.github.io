(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const interactive = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
  const trace = addCursorTrail();
  document.querySelectorAll('.hero-art, .blog-art, .work-demo').forEach(art => {
    const cell = parseFloat(getComputedStyle(art).backgroundSize) || 32;
    const project = addLens(art, cell);
    if (!art.matches('.work-demo')) illuminate(art, cell, project);
  });

  function layer(parent, name) {
    const canvas = document.createElement('canvas');
    canvas.className = name;
    canvas.setAttribute('aria-hidden', 'true');
    parent.append(canvas);
    return canvas.getContext('2d');
  }

  function sizeLayer(ctx, width, height) {
    const scale = Math.min(devicePixelRatio || 1, 2);
    ctx.canvas.width = Math.round(width * scale);
    ctx.canvas.height = Math.round(height * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
  }

  function addLens(art, cell) {
    const handle = document.createElement('span');
    handle.className = 'grid-handle';
    handle.setAttribute('aria-hidden', 'true');
    art.append(handle);
    const radius = cell * 3.6;
    let ctx, frame, last, x, y, targetX, targetY;
    let strength = 0, active = false;
    let line, background, ink;

    // The paths and the mesh share a projection so lights stay on the curved lines.
    function project(px, py) {
      if (!strength) return { x: px, y: py };
      const dx = px - x, dy = py - y;
      const falloff = Math.max(0, 1 - (dx*dx + dy*dy) / (radius*radius));
      const lift = strength * falloff * falloff;
      return { x: px + dx * .52 * lift, y: py + (dy * .52 - 12) * lift };
    }

    function draw() {
      const left = Math.floor((x - radius) / cell) * cell + .5;
      const top = Math.floor((y - radius) / cell) * cell + .5;
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = background;
      ctx.fillRect(x-radius, y-radius, radius*2, radius*2);
      ctx.beginPath();
      for (let offset = 0; offset <= radius*2 + cell; offset += cell) {
        for (const vertical of [true, false]) {
          for (let step = 0; step <= radius*2 + cell; step += 4) {
            const p = project(left + (vertical ? offset : step), top + (vertical ? step : offset));
            if (step === 0) ctx.moveTo(p.x, p.y);
            else ctx.lineTo(p.x, p.y);
          }
        }
      }
      ctx.strokeStyle = line;
      ctx.stroke();
      const glow = ctx.createRadialGradient(x-12, y-21, 0, x, y, radius);
      glow.addColorStop(0, 'rgba(' + ink + ',.32)');
      glow.addColorStop(.55, 'rgba(' + ink + ',.12)');
      glow.addColorStop(1, 'rgba(' + ink + ',0)');
      ctx.globalAlpha = strength;
      ctx.strokeStyle = glow;
      ctx.stroke();
      ctx.globalAlpha = strength * .36;
      ctx.fillStyle = glow;
      ctx.fillRect(x-radius, y-radius, radius*2, radius*2);
      ctx.restore();
    }

    function animate(time) {
      frame = 0;
      const ease = 1 - Math.exp(-Math.min(Math.max(time - last, 0), 80) / 65);
      last = time;
      ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
      x += (targetX - x) * ease;
      y += (targetY - y) * ease;
      strength += (Number(active) - strength) * ease;
      if (!active && strength < .01) {
        strength = 0;
        return;
      }
      draw();
      if (Math.abs(Number(active) - strength) > .005 || Math.hypot(targetX-x, targetY-y) > .2) {
        frame = requestAnimationFrame(animate);
      }
    }
    function schedule() {
      if (frame) return;
      last = performance.now() - 8;
      frame = requestAnimationFrame(animate);
    }
    function refresh() {
      if (!ctx) return;
      const style = getComputedStyle(art);
      background = style.backgroundColor;
      line = style.getPropertyValue('--grid-line');
      ink = style.getPropertyValue('--signal-ink');
      if (active) schedule();
    }
    function leave() {
      handle.classList.remove('dragging');
      handle.style.removeProperty('transform');
      if (!active) return;
      active = false;
      schedule();
    }
    function follow(event) {
      if (reduced.matches || !event.isPrimary) return;
      const dragging = handle.hasPointerCapture(event.pointerId);
      if (!dragging && (!interactive.matches || event.pointerType !== 'mouse')) return;
      if (!ctx) {
        ctx = layer(art, 'grid-lens');
        if (!ctx) return;
        new MutationObserver(refresh).observe(document.documentElement, { attributes:true, attributeFilter:['data-theme'] });
      }
      if (!active) {
        sizeLayer(ctx, art.clientWidth, art.clientHeight);
        refresh();
      }
      const rect = art.getBoundingClientRect();
      targetX = event.clientX - rect.left - art.clientLeft;
      targetY = event.clientY - rect.top - art.clientTop;
      if (dragging) {
        targetX = Math.max(22, Math.min(art.clientWidth - 22, targetX));
        targetY = Math.max(22, Math.min(art.clientHeight - 22, targetY));
        const dx = targetX - handle.offsetLeft - handle.offsetWidth / 2;
        const dy = targetY - handle.offsetTop - handle.offsetHeight / 2;
        handle.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
        trace(rect.left + art.clientLeft + targetX, rect.top + art.clientTop + targetY);
      }
      if (!strength) { x = targetX; y = targetY; }
      active = true;
      schedule();
    }
    // The blog artwork is a link. Its drag handle must not activate it.
    handle.addEventListener('click', event => event.preventDefault());
    handle.addEventListener('auxclick', event => event.preventDefault());
    handle.addEventListener('contextmenu', event => event.preventDefault());
    handle.addEventListener('pointerdown', event => {
      if (!event.isPrimary || reduced.matches) return;
      handle.setPointerCapture(event.pointerId);
      handle.classList.add('dragging');
      follow(event);
    });
    handle.addEventListener('lostpointercapture', leave);
    art.addEventListener('pointermove', follow);
    art.addEventListener('pointerleave', leave);
    art.addEventListener('pointercancel', leave);
    interactive.addEventListener('change', leave);
    reduced.addEventListener('change', leave);
    new ResizeObserver(leave).observe(art);
    window.addEventListener('blur', leave);
    return project;
  }

  function addCursorTrail() {
    const radius = 150;
    const lifetime = matchMedia('(pointer: coarse)').matches ? 380 : 185;
    const points = [];
    let ctx, frame, ink;
    function reset() {
      points.length = 0;
      cancelAnimationFrame(frame);
      frame = 0;
      if (ctx) ctx.clearRect(0, 0, radius*2, radius*2);
    }
    function render(time) {
      frame = 0;
      ctx.clearRect(0, 0, radius*2, radius*2);
      while (points.length && time - points[0].time > lifetime) points.shift();
      if (!points.length) return;
      const head = points[points.length-1];
      const left = head.x - radius, top = head.y - radius;
      ctx.canvas.style.transform = 'translate(' + left + 'px,' + top + 'px)';
      ctx.shadowColor = ctx.strokeStyle = 'rgb(' + ink + ')';
      ctx.shadowBlur = 5;
      ctx.lineCap = 'round';
      let distance = 0;
      for (let i = points.length-1; i > 0; i--) {
        const a = points[i], b = points[i-1];
        distance += Math.hypot(a.x-b.x, a.y-b.y);
        if (distance > radius) break;
        const fade = (1 - distance/radius) * (1 - Math.max(0, time-a.time)/lifetime);
        ctx.globalAlpha = .68 * fade;
        ctx.lineWidth = .4 + 1.2 * fade;
        ctx.beginPath();
        ctx.moveTo(a.x-left, a.y-top);
        ctx.lineTo(b.x-left, b.y-top);
        ctx.stroke();
      }
      frame = requestAnimationFrame(render);
    }
    function trace(x, y) {
      if (!ctx) {
        ctx = layer(document.body, 'cursor-trail');
        if (!ctx) return;
        sizeLayer(ctx, radius*2, radius*2);
        ctx.canvas.style.width = ctx.canvas.style.height = radius*2 + 'px';
      }
      if (!frame) ink = getComputedStyle(document.body).getPropertyValue('--signal-ink');
      points.push({ x, y, time:performance.now() });
      if (!frame) frame = requestAnimationFrame(render);
    }
    document.addEventListener('pointermove', event => {
      if (interactive.matches && event.pointerType === 'mouse' && !event.buttons) trace(event.clientX, event.clientY);
    });
    document.documentElement.addEventListener('pointerleave', reset);
    document.addEventListener('pointerdown', reset, true);
    window.addEventListener('blur', reset);
    interactive.addEventListener('change', reset);
    return trace;
  }

  function illuminate(art, cell, project) {
    const ctx = layer(art, 'grid-lights');
    if (!ctx) return;

    const randomInt = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
    let width, height, ink, lights = [];
    let visible = false, frame = 0, last = 0;

    // Give each traveller its own area. Cross the area in long runs, changing
    // lanes at a different junction on every trip.
    function planTrip(light) {
      const {x, y} = light.path[0];
      const horizontal = light.horizontal;
      const start = horizontal ? x : y;
      const lane = horizontal ? y : x;
      const end = light.forward ? light.high : light.low;
      const turn = randomInt(Math.min(start, end), Math.max(start, end));
      const nextLane = randomInt(light.laneLow, light.laneHigh);
      const point = (along, across) => horizontal ? {x:along, y:across} : {x:across, y:along};
      light.stops = [point(turn, lane), point(turn, nextLane), point(end, nextLane)];
      light.forward = !light.forward;
    }
    function nextCell(light) {
      const here = light.path[0];
      while (true) {
        if (!light.stops.length) planTrip(light);
        const stop = light.stops[0];
        if (stop.x !== here.x || stop.y !== here.y) {
          return {x:here.x + Math.sign(stop.x-here.x), y:here.y + Math.sign(stop.y-here.y)};
        }
        light.stops.shift();
      }
    }
    function resize() {
      width = art.clientWidth;
      height = art.clientHeight;
      lights = [];
      const columns = Math.floor((width - 1) / cell);
      const rows = Math.floor((height - 1) / cell);
      if (columns < 4 || rows < 4) return;
      sizeLayer(ctx, width, height);
      const bands = columns >= 13 ? 4 : 3;
      for (let row = 0; row < 2; row++) {
        for (let col = 0; col < bands; col++) {
          const x0 = Math.floor(col * (columns + 1) / bands);
          const x1 = Math.floor((col + 1) * (columns + 1) / bands) - 1;
          const y0 = row ? Math.ceil(rows / 2) : 0;
          const y1 = row ? rows : Math.ceil(rows / 2) - 1;
          const horizontal = (col + row) % 2 === 0 && x1 > x0;
          const low = horizontal ? x0 : y0, high = horizontal ? x1 : y1;
          const forward = Math.random() < .5;
          const x = horizontal ? (forward ? x0 : x1) : randomInt(x0,x1);
          const y = horizontal ? (row ? y1 : y0) : (forward ? low : high);
          const light = {horizontal, low, high, forward, laneLow:horizontal ? y0 : x0,
            laneHigh:horizontal ? y1 : x1, path:[{x,y}], stops:[], progress:Math.random(),
            speed:.65 + Math.random() * .85, tail:2.4 + Math.random()*1.8};
          // Start with an established trail, even on the first visible frame.
          for (let i = 0; i < 4; i++) light.path.unshift(nextCell(light));
          light.next = nextCell(light);
          lights.push(light);
        }
      }
      paint(0);
    }
    function paint(delta) {
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = ctx.shadowColor = 'rgb(' + ink + ')';
      ctx.lineWidth = 1.7;
      ctx.lineCap = 'round';
      for (const light of lights) {
        light.progress += delta * light.speed;
        if (light.progress >= 1) {
          light.progress -= 1;
          light.path.unshift(light.next);
          light.path.length = Math.min(light.path.length, 5);
          light.next = nextCell(light);
        }
        const start = light.path[0];
        const x = .5 + cell * (start.x + (light.next.x-start.x)*light.progress);
        const y = .5 + cell * (start.y + (light.next.y-start.y)*light.progress);
        const head = project(x, y);
        let px = x, py = y, distance = 0;
        const colorAt = d => 'rgba(' + ink + ',' + Math.max(0,.82*(1-d/(cell*light.tail))) + ')';
        for (const point of light.path) {
          const tx = .5 + cell*point.x, ty = .5 + cell*point.y;
          const length = Math.hypot(tx-px,ty-py);
          if (length && distance < cell*light.tail) {
            const from = project(px, py), to = project(tx, ty);
            const gradient = ctx.createLinearGradient(from.x,from.y,to.x,to.y);
            gradient.addColorStop(0,colorAt(distance));
            gradient.addColorStop(1,colorAt(distance+length));
            ctx.strokeStyle = gradient;
            ctx.beginPath();
            ctx.moveTo(from.x,from.y);
            for (let step = 4; step < length; step += 4) {
              const p = project(px+(tx-px)*step/length, py+(ty-py)*step/length);
              ctx.lineTo(p.x,p.y);
            }
            ctx.lineTo(to.x,to.y);
            ctx.stroke();
          }
          distance += length;
          px = tx; py = ty;
        }
        ctx.shadowBlur = 7;
        ctx.beginPath();
        ctx.arc(head.x,head.y,2.4,0,Math.PI*2);
        ctx.fill();
        ctx.shadowBlur = 0;
      }
    }
    function tick(time) {
      if (!last || time-last >= 32) {
        paint(last ? Math.min((time-last)/1000,.1) : 0);
        last = time;
      }
      frame = requestAnimationFrame(tick);
    }
    function sync() {
      cancelAnimationFrame(frame);
      last = 0;
      if (visible && !document.hidden && !reduced.matches) frame = requestAnimationFrame(tick);
    }
    function applyColor() {
      ink = getComputedStyle(art).getPropertyValue('--signal-ink').trim();
      if (lights.length) paint(0);
    }
    new ResizeObserver(resize).observe(art);
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }).observe(art);
    new MutationObserver(applyColor).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
    reduced.addEventListener('change',sync);
    document.addEventListener('visibilitychange',sync);
    applyColor();
    resize();
  }
})();
