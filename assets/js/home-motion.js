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
  const tail = beam.querySelector('.beam-tail');
  const tip = beam.querySelector('.beam-tip');
  const viewport = window.visualViewport;
  const mobileBeam = matchMedia('(max-width: 760px), (pointer: coarse)');
  const footer = document.querySelector('.site-footer');
  let beamViewport = innerHeight;
  let beamWidth;
  function sizeBeam() {
    // On phones the top toolbar changes the viewport height while scrolling.
    // Keep the same bottom anchor, track length and scroll scale until rotation.
    if (!mobileBeam.matches || beamWidth !== innerWidth) beamViewport = innerHeight;
    beamWidth = innerWidth;
    if (!mobileBeam.matches) {
      beam.style.removeProperty('--beam-bottom');
      beam.style.removeProperty('--beam-height');
      return;
    }
    const bottom = Math.max(beamViewport * .18, footer.offsetHeight + 20);
    const height = Math.min(beamViewport * .66, beamViewport - bottom - 80);
    beam.style.setProperty('--beam-bottom', bottom + 'px');
    beam.style.setProperty('--beam-height', Math.max(0, height) + 'px');
  }
  sizeBeam();
  window.addEventListener('resize', sizeBeam);
  mobileBeam.addEventListener('change', sizeBeam);
  if ('ResizeObserver' in window) new ResizeObserver(sizeBeam).observe(footer);
  let previousPosition;
  function updateBeam(bounds) {
    if (reduced.matches || !beam.isConnected) return;
    const extent = Math.max(1, document.documentElement.scrollHeight - beamViewport);
    let progress = window.scrollY / extent;
    // Count the mobile list as extra travel. Ease in its saved offset on
    // entry and count any skipped rows as the list leaves the viewport.
    const range = track.scrollHeight - track.clientHeight;
    if (range > 0 && bounds.height > 0) {
      const entered = Math.max(0, Math.min(1, 1 - bounds.top / beamViewport));
      const exited = Math.max(0, Math.min(1, -bounds.top / bounds.height));
      const offset = Math.max(0, Math.min(range, track.scrollTop));
      progress = (window.scrollY + entered * offset + exited * (range - offset)) / (extent + range);
    }
    progress = Math.max(0, Math.min(1, progress));
    const position = Math.round(progress * 994);
    if (position === previousPosition) return;
    const delta = position - (previousPosition ?? 0);
    previousPosition = position;
    const length = Math.min(110, 30 + Math.abs(delta) * 3);
    const start = delta > 0 ? Math.max(0, position - length) : position;
    const end = delta > 0 ? position : Math.min(1000, position + length);
    tail.setAttribute('stroke-dasharray', (end - start) + ' 2000');
    tail.setAttribute('stroke-dashoffset', -start);
    tip.setAttribute('stroke-dashoffset', -position);
    beam.classList.toggle('beam-visible', position > 0);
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
  let boundaries;
  let centers;
  let lastActive;
  function updateTimeline() {
    frame = 0;
    const marker = (viewport?.offsetTop ?? 0) + (viewport?.height ?? innerHeight) * .46;
    const bounds = track.getBoundingClientRect();
    let active = marker < bounds.top ? -1 : jobs.length;
    if (marker >= bounds.top && marker < bounds.bottom) {
      // Card positions relative to the list only change when its layout changes.
      if (!boundaries) {
        centers = jobs.map(job => job.offsetTop + job.offsetHeight / 2);
        boundaries = jobs.slice(1).map((next, i) =>
          (jobs[i].offsetTop + jobs[i].offsetHeight + next.offsetTop) / 2);
      }
      const localY = marker - bounds.top + track.scrollTop;
      active = 0;
      while (active < boundaries.length && localY >= boundaries[active]) active++;
    }
    updateBeam(bounds);
    if (active === lastActive) return;
    lastActive = active;
    if (jobs[active]) track.style.setProperty('--job-center', centers[active] + 'px');
    jobs.forEach((job, i) => {
      job.classList.toggle('job-lit', i === active);
      job.classList.toggle('job-passed', i < active && i < jobs.length - 1);
    });
  }
  function scheduleTimeline() {
    if (!frame) frame = requestAnimationFrame(updateTimeline);
  }

  function invalidateTimeline() {
    boundaries = null;
    lastActive = undefined;
    scheduleTimeline();
  }
  track.addEventListener('scroll', scheduleTimeline, { passive: true });
  window.addEventListener('scroll', scheduleTimeline, { passive: true });
  window.addEventListener('resize', invalidateTimeline);
  viewport?.addEventListener('resize', scheduleTimeline);
  viewport?.addEventListener('scroll', scheduleTimeline, { passive: true });
  reduced.addEventListener('change', scheduleTimeline);
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(invalidateTimeline);
    for (const element of [main, track, ...jobs]) observer.observe(element);
  }
  scheduleTimeline();
})();
