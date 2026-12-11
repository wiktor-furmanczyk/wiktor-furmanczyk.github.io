(() => {
  const art = document.querySelector('.hero-art');
  const demo = document.querySelector('.work-demo');
  if (!art || !demo) return;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  canvas.className = 'grid-lights';
  canvas.setAttribute('aria-hidden', 'true');
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'grid-lights-toggle';
  toggle.setAttribute('aria-label', demo.dataset.lights);
  toggle.title = demo.dataset.lights;
  art.append(canvas, toggle);

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const cell = parseFloat(getComputedStyle(art).backgroundSize) || 32;
  let width, height, columns, rows, lights = [];
  let visible = false, paused = false, frame = 0, last = 0;
  function chooseNext(light) {
    const here = light.path[0];
    const options = [[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy]) => ({x:here.x+dx,y:here.y+dy}))
      .filter(p => p.x >= 0 && p.y >= 0 && p.x <= columns && p.y <= rows &&
        !(p.x === light.path[1]?.x && p.y === light.path[1]?.y));
    light.next = options[Math.floor(Math.random() * options.length)];
  }
  function resize() {
    width = art.clientWidth; height = art.clientHeight;
    if (width < cell || height < cell) return;
    const scale = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * scale); canvas.height = Math.round(height * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    columns = Math.floor((width - 1) / cell); rows = Math.floor((height - 1) / cell);
    const count = width < 400 ? 4 : 7;
    lights = Array.from({length: count}, (_, i) => {
      const light = {path:[{x:Math.round(columns*(i+.5)/count), y:i%2 ? 1 : rows-1}],
        progress:Math.random(), speed:.65 + Math.random()*.55};
      chooseNext(light);
      return light;
    });
    draw(0);
  }
  function draw(delta) {
    ctx.clearRect(0,0,width,height);
    const rgb = getComputedStyle(art).getPropertyValue('--signal-ink').trim();
    ctx.fillStyle = ctx.shadowColor = 'rgb(' + rgb + ')';
    ctx.lineWidth = 2; ctx.lineCap = 'round';
    for (const light of lights) {
      light.progress += delta * light.speed;
      if (light.progress >= 1) {
        light.progress -= 1;
        light.path.unshift(light.next);
        light.path.length = Math.min(light.path.length, 5);
        chooseNext(light);
      }
      const start = light.path[0], t = light.progress;
      const x = .5 + cell*(start.x + (light.next.x-start.x)*t);
      const y = .5 + cell*(start.y + (light.next.y-start.y)*t);
      let px=x, py=y, distance=0;
      for (const p of light.path) {
        const tx=.5+cell*p.x, ty=.5+cell*p.y, length=Math.hypot(tx-px,ty-py);
        if (length > 0) {
          const ink = ctx.createLinearGradient(px,py,tx,ty);
          const opacity = d => Math.max(0, .85 * (1 - d / (cell * 4)));
          ink.addColorStop(0, 'rgba(' + rgb + ',' + opacity(distance) + ')');
          ink.addColorStop(1, 'rgba(' + rgb + ',' + opacity(distance + length) + ')');
          ctx.strokeStyle=ink; ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(tx,ty);ctx.stroke();
        }
        distance+=length;px=tx;py=ty;
      }
      ctx.globalAlpha=.95;ctx.shadowBlur=8;ctx.beginPath();ctx.arc(x,y,2.7,0,Math.PI*2);ctx.fill();
      ctx.shadowBlur=0;ctx.globalAlpha=1;
    }
  }
  function tick(time) {
    if (!last || time-last >= 32) {
      draw(last ? Math.min((time-last)/1000,.1) : 0);
      last=time;
    }
    frame=requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(frame);last=0;
    toggle.hidden=reduced.matches;
    toggle.setAttribute('aria-pressed',String(!paused));
    toggle.textContent=paused ? '▷' : 'Ⅱ';
    if (visible && !document.hidden && !paused && !reduced.matches) frame=requestAnimationFrame(tick);
  }
  toggle.addEventListener('click',()=>{paused=!paused;sync()});
  new ResizeObserver(resize).observe(art);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()}).observe(art);
  new MutationObserver(()=>draw(0)).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  reduced.addEventListener('change',sync);
  document.addEventListener('visibilitychange',sync);
  resize();sync();
})();
