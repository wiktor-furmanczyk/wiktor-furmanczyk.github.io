(() => {
  const demo = document.querySelector('.work-demo');
  if (!demo) return;
  const cards = [...document.querySelectorAll('.about-strength')];
  const flows = [...demo.querySelectorAll('.demo-flow')];
  const examples = flows.map(flow => JSON.parse(flow.dataset.examples));
  const currentExample = flows.map(() => 0);
  const controls = [];
  const descriptions = cards.map(card => card.querySelector('p').textContent);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let selected = 0;
  let timer;
  let started = false;
  const status = demo.querySelector('.demo-status');
  const durations = [1400, 2050, 1550];
  const clock = demo.querySelector('.demo-clock');
  let ticker;

  // Let the browser wrap every candidate at the actual width and font size.
  // Only the active text belongs to the heading, live region or animated step.
  function reserveLines(output, variants) {
    for (const text of variants) {
      const sample = document.createElement('span');
      sample.className = output.className;
      sample.dataset.measure = text;
      sample.inert = true;
      output.parentElement.append(sample);
    }
  }
  const title = demo.querySelector('.demo-title span');
  const description = demo.querySelector('.demo-description span');
  reserveLines(title, flows.map(flow => flow.dataset.title));
  reserveLines(description, descriptions);
  const messages = Array.from(demo.querySelectorAll('[data-working]'), step => step.dataset.working + '…');
  reserveLines(status, [demo.dataset.ready, ...messages]);
  flows.forEach((flow, index) => {
    Array.from(flow.children).forEach((step, i) => {
      reserveLines(step.querySelector('span'), examples[index].map(example => example[i]));
    });
  });

  function displayTime(seconds) {
    clock.textContent = '00:' + String(seconds).padStart(2, '0');
  }
  function show(index, animate) {
    clearTimeout(timer);
    clearInterval(ticker);
    displayTime(0);
    if (selected !== index) {
      for (const step of flows[selected].children) step.removeAttribute('data-state');
    }
    selected = index;
    controls.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
    flows.forEach((flow, i) => { flow.inert = i !== index; });
    description.textContent = descriptions[index];
    title.textContent = flows[index].dataset.title;
    const steps = [...flows[index].children];
    const number = currentExample[index];
    const flow = flows[index];
    steps.forEach((step, i) => { step.querySelector('span').textContent = examples[index][number][i]; });
    demo.querySelector('.demo-count').textContent = (number + 1) + '/' + examples[index].length;
    if (flow.dataset.times) flow.querySelector('.demo-slot').textContent = JSON.parse(flow.dataset.times)[number];
    if (flow.dataset.amounts) {
      const [price, materials, travel] = JSON.parse(flow.dataset.amounts)[number];
      flow.style.setProperty('--balance', Math.max(0, price - materials - travel));
      flow.style.setProperty('--materials', materials);
      flow.style.setProperty('--travel', travel);
    }
    const instant = reduced.matches;
    for (const step of steps) step.dataset.state = instant ? 'done' : 'waiting';
    status.textContent = instant ? demo.dataset.ready : '';
    if (!animate || instant) return;
    started = true;
    const startTime = performance.now();
    const totalSeconds = durations.reduce((sum, duration) => sum + duration, 0) / 1000;
    ticker = setInterval(() => {
      displayTime(Math.min(totalSeconds, Math.floor((performance.now() - startTime) / 1000)));
    }, 1000);
    function advance(i) {
      if (i > 0) steps[i-1].dataset.state = 'done';
      if (i === steps.length) {
        clearInterval(ticker);
        displayTime(totalSeconds);
        status.textContent = demo.dataset.ready;
        return;
      }
      const step = steps[i];
      step.dataset.state = 'working';
      step.style.setProperty('--step-time', durations[i] + 'ms');
      status.textContent = step.dataset.working + '…';
      timer = setTimeout(() => advance(i+1), durations[i]);
    }
    advance(0);
  }
  cards.forEach((card, index) => {
    const heading = card.querySelector('h3');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'demo-choice';
    button.setAttribute('aria-controls', 'work-example');
    button.append(card.querySelector('svg'), document.createTextNode(heading.textContent));
    heading.replaceChildren(button);
    card.querySelector('p').hidden = true;
    controls.push(button);
    button.addEventListener('click', () => show(index, true));
  });
  demo.id = 'work-example';
  demo.hidden = false;
  demo.querySelector('.demo-repeat').addEventListener('click', () => show(selected, true));
  demo.querySelector('.demo-next').addEventListener('click', () => {
    currentExample[selected] = (currentExample[selected] + 1) % examples[selected].length;
    show(selected, true);
  });
  show(0, false);
  reduced.addEventListener('change', () => show(selected, true));
  const entrance = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      if (!started) show(selected, true);
      entrance.unobserve(entry.target);
    }
  }, { threshold: .22 });
  entrance.observe(demo);

  const track = document.querySelector('#experience-track');
  const jobs = [...track.children];
  const main = demo.closest('main');
  const beam = main.querySelector('.reading-beam');
  main.prepend(beam);
  const circuit = beam.querySelector('#reading-circuit');
  const fade = beam.querySelector('#beam-fade');
  const viewport = window.visualViewport;
  let previousOffset = window.scrollY + track.scrollTop;
  let direction = 1;
  // Repeat a 120-unit section past both edges of the 500-unit viewBox.
  const bends = 'v48l12 12v48l-12 12'.repeat(6);
  function updateBeam(marker) {
    if (reduced.matches || !beam.isConnected) return;
    const offset = window.scrollY + track.scrollTop;
    const delta = offset - previousOffset;
    if (delta) direction = Math.sign(delta);
    previousOffset = offset;
    // Slide the bends under a stationary light so it follows the reading line.
    beam.style.top = marker + 'px';
    const phase = (Math.max(0, offset) * .55) % 120;
    circuit.setAttribute('d', 'M4 ' + (-phase) + bends);
    fade.setAttribute('y1', 250 - direction * Math.min(95, 48 + Math.abs(delta)));
    beam.classList.toggle('beam-visible', window.scrollY > 6);
  }
  function glint(heading) {
    if (!reduced.matches) heading.classList.add('section-glint');
  }
  const sectionEntry = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) glint(entry.target);
      else entry.target.classList.remove('section-glint');
    }
  }, {rootMargin:'-70px 0px -64px 0px'});
  main.querySelectorAll('.section-shell h2:first-of-type').forEach(heading => {
    sectionEntry.observe(heading);
    heading.addEventListener('animationend', event => {
      if (event.animationName === 'section-glint') heading.classList.remove('section-glint');
    });
    heading.addEventListener('pointerenter', () => glint(heading));
    heading.closest('.section-shell').addEventListener('pointerenter', () => glint(heading));
  });
  let frame = 0;
  function updateTimeline() {
    frame = 0;
    const marker = (viewport?.offsetTop ?? 0) + (viewport?.height ?? innerHeight) * .46;
    const bounds = track.getBoundingClientRect();
    let active = -1;
    if (marker >= bounds.top && marker < bounds.bottom) {
      // Switch halfway across each gap, even when adjacent cards have different heights.
      const boxes = jobs.map(job => job.getBoundingClientRect());
      active = boxes.findIndex((box, i) => i === boxes.length - 1 || marker < (box.bottom + boxes[i+1].top) / 2);
    }
    updateBeam(marker);
    jobs.forEach((job, i) => {
      job.classList.toggle('job-lit', i === active);
      job.classList.toggle('job-passed', i < active || (marker >= bounds.bottom && i < jobs.length - 1));
    });
  }
  function scheduleTimeline() {
    if (!frame) frame = requestAnimationFrame(updateTimeline);
  }

  // Ease vertical wheel steps. Leave touch gestures, zoom and nested controls native.
  let wheelFrame = 0;
  let targetY = 0;
  let lastY = 0;
  let lastTime = 0;
  function stopWheel() {
    cancelAnimationFrame(wheelFrame);
    wheelFrame = 0;
  }
  function easeWheel(now) {
    wheelFrame = 0;
    if (reduced.matches || Math.abs(window.scrollY - lastY) > 1 || document.querySelector('dialog[open]')) return;
    const elapsed = Math.max(1, now - lastTime);
    lastTime = now;
    const remaining = targetY - lastY;
    const done = Math.abs(remaining) < 1;
    lastY = done ? targetY : targetY - remaining * Math.exp(-elapsed / 125);
    window.scrollTo({ top: lastY, behavior: 'instant' });
    if (!done) wheelFrame = requestAnimationFrame(easeWheel);
  }
  window.addEventListener('wheel', event => {
    if (reduced.matches || event.defaultPrevented || !event.cancelable || event.ctrlKey || event.metaKey ||
        event.shiftKey || event.altKey || Math.abs(event.deltaX) >= Math.abs(event.deltaY) ||
        event.target.closest('dialog, input, textarea, select, [contenteditable]') ||
        document.querySelector('dialog[open]')) return stopWheel();
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1;
    const delta = event.deltaY * unit;
    if (track.contains(event.target) && track.scrollHeight > track.clientHeight &&
        (delta < 0 ? track.scrollTop > 0 : track.scrollTop + track.clientHeight < track.scrollHeight - 1)) return stopWheel();
    event.preventDefault();
    if (!wheelFrame || Math.abs(window.scrollY - lastY) > 1 || (targetY - lastY) * delta < 0) {
      lastY = targetY = window.scrollY;
      lastTime = performance.now();
    }
    const limit = document.documentElement.scrollHeight - innerHeight;
    targetY = Math.max(0, Math.min(limit, targetY + delta * .78));
    if (!wheelFrame) wheelFrame = requestAnimationFrame(easeWheel);
  }, { passive: false });
  for (const type of ['pointerdown', 'touchstart', 'keydown', 'hashchange', 'resize']) {
    window.addEventListener(type, stopWheel, { passive: true });
  }
  track.addEventListener('scroll', scheduleTimeline, { passive: true });
  window.addEventListener('scroll', scheduleTimeline, { passive: true });
  window.addEventListener('resize', scheduleTimeline);
  viewport?.addEventListener('resize', scheduleTimeline);
  viewport?.addEventListener('scroll', scheduleTimeline, { passive: true });
  reduced.addEventListener('change', scheduleTimeline);
  if ('ResizeObserver' in window) new ResizeObserver(scheduleTimeline).observe(main);
  if ('ResizeObserver' in window) new ResizeObserver(scheduleTimeline).observe(track);
  scheduleTimeline();
})();
