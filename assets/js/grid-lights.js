(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  document.querySelectorAll('.hero-art, .blog-art').forEach(illuminate);

  function illuminate(art) {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    canvas.className = 'grid-lights';
    canvas.setAttribute('aria-hidden', 'true');
    art.append(canvas);

    const cell = parseFloat(getComputedStyle(art).backgroundSize) || 32;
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
      const scale = Math.min(devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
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
        let px = x, py = y, distance = 0;
        const colorAt = d => 'rgba(' + ink + ',' + Math.max(0,.82*(1-d/(cell*light.tail))) + ')';
        for (const point of light.path) {
          const tx = .5 + cell*point.x, ty = .5 + cell*point.y;
          const length = Math.hypot(tx-px,ty-py);
          if (length && distance < cell*light.tail) {
            const gradient = ctx.createLinearGradient(px,py,tx,ty);
            gradient.addColorStop(0,colorAt(distance));
            gradient.addColorStop(1,colorAt(distance+length));
            ctx.strokeStyle = gradient;
            ctx.beginPath();
            ctx.moveTo(px,py);
            ctx.lineTo(tx,ty);
            ctx.stroke();
          }
          distance += length;
          px = tx; py = ty;
        }
        ctx.shadowBlur = 7;
        ctx.beginPath();
        ctx.arc(x,y,2.4,0,Math.PI*2);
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
