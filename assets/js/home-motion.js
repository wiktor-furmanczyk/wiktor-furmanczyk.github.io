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
  const setTools = setupDemoTools();

  function setupDemoTools() {
    const expand = demo.querySelector('.demo-try');
    const panel = demo.querySelector('.demo-live');
    const booking = panel.querySelector('.demo-booking');
    const calculator = panel.querySelector('.demo-calculator');
    const copy = demo.querySelector('.demo-copy');
    const ownTitle = demo.querySelector('.demo-own-title');
    const reset = demo.querySelector('.demo-reset');
    const presetReset = reset.textContent;
    const feedback = demo.querySelector('.demo-copied');
    const fallback = demo.querySelector('.demo-copy-fallback');
    let responseTimer;
    let setup;

    copy.addEventListener('click', async () => {
      // Share a preset only. Leave custom values, query strings and other fragments behind.
      const link = location.origin + location.pathname + '#demo-' + demo.dataset.topic + '-' + demo.dataset.example;
      clearTimeout(responseTimer);
      fallback.hidden = true;
      try {
        await navigator.clipboard.writeText(link);
        feedback.textContent = copy.dataset.copied;
        responseTimer = setTimeout(() => { feedback.textContent = ''; }, 2500);
      } catch {
        fallback.hidden = false;
        const field = fallback.querySelector('input');
        field.value = link;
        field.select();
      }
    });

    function openTools(open) {
      panel.hidden = !open;
      expand.setAttribute('aria-expanded', String(open));
      expand.querySelector('span').textContent = open ? expand.dataset.close :
        selected === 0 ? expand.dataset.booking : expand.dataset.calculator;
    }
    expand.addEventListener('click', () => {
      if (!ownTitle.hidden) {
        show(selected, true);
        controls[selected].focus({preventScroll: true});
        cards[selected].scrollIntoView({block:'start', behavior: reduced.matches ? 'instant' : 'smooth'});
        return;
      }
      if (!panel.hidden) return openTools(false);
      setup();
      openTools(true);
      if (panel.getBoundingClientRect().bottom > innerHeight) {
        expand.parentElement.scrollIntoView({ block: 'start', behavior: reduced.matches ? 'instant' : 'smooth' });
      }
    });

    const days = JSON.parse(booking.dataset.days);
    const times = booking.querySelector('.demo-times');
    const confirm = booking.querySelector('.demo-confirm');
    const again = booking.querySelector('.demo-again');
    const booked = booking.querySelector('.demo-booked');
    const day = booking.querySelector('.demo-day strong');
    function setBooking(confirmed) {
      const chosen = times.querySelector('[aria-pressed="true"]');
      booking.classList.toggle('is-confirmed', confirmed);
      confirm.hidden = confirmed;
      again.hidden = !confirmed;
      confirm.disabled = !chosen;
      booked.textContent = confirmed ? booked.dataset.confirmed + ' · ' + day.textContent + ' ' + chosen.textContent : '';
      for (const button of times.children) button.disabled = confirmed;
    }
    function setupBooking(slots, number) {
      day.textContent = days[number];
      times.replaceChildren();
      for (const time of slots) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'demo-time';
        button.textContent = time;
        button.setAttribute('aria-pressed', 'false');
        button.addEventListener('click', () => {
          for (const other of times.children) other.setAttribute('aria-pressed', String(other === button));
          confirm.disabled = false;
        });
        times.append(button);
      }
      setBooking(false);
    }
    confirm.addEventListener('click', () => {
      setBooking(true);
      again.focus({ preventScroll: true });
    });
    again.addEventListener('click', () => {
      setBooking(false);
      times.querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
    });

    const fields = [...calculator.querySelectorAll('input')];
    const rings = calculator.querySelectorAll('circle');
    const language = document.documentElement.lang;
    const money = new Intl.NumberFormat(language, { style: 'currency', currency: 'PLN', minimumFractionDigits: 0, maximumFractionDigits: 2 });
    const duration = new Intl.NumberFormat(language, { style: 'unit', unit: 'hour' });
    function calculate() {
      const values = fields.map(field => field.valueAsNumber);
      fields.forEach((field, i) => {
        const formatted = (i === 3 ? duration : money).format(values[i]);
        field.previousElementSibling.textContent = formatted;
        field.setAttribute('aria-valuetext', formatted);
        field.style.setProperty('--level', (values[i] - field.min) * 100 / (field.max - field.min) + '%');
      });
      const [price, materials, travel, hours] = values;
      const balance = price - materials - travel;
      calculator.classList.toggle('is-loss', balance < 0);
      calculator.querySelector('.demo-balance strong').textContent = money.format(balance);
      calculator.querySelector('.demo-rate strong').textContent = money.format(balance / hours);
      // Each arc represents a positive part of the price, or of expenses when they exceed it.
      const total = Math.max(1, price, materials + travel);
      let offset = 0;
      [Math.max(0, balance), materials, travel].forEach((amount, i) => {
        const size = amount * 100 / total;
        rings[i].style.strokeDasharray = size + ' 100';
        rings[i].style.strokeDashoffset = -offset;
        offset += size;
      });
    }
    calculator.addEventListener('input', calculate);
    reset.addEventListener('click', () => setup());

    function setAmounts(amounts) {
      fields.forEach((field, i) => { field.value = amounts[i]; });
      calculate();
    }

    // The visitor's numbers stay in this document, separate from shareable presets.
    demo.addEventListener('guide:estimate', event => {
      const {price, hours} = event.detail;
      const amounts = [price, 0, 0, hours];
      if (!fields.every((field, i) => Number.isFinite(amounts[i]) &&
          amounts[i] >= Number(field.min) && amounts[i] <= Number(field.max))) return;
      event.preventDefault();
      started = true;
      show(2, false);
      setup = () => setAmounts(amounts);
      setup();
      copy.hidden = true;
      ownTitle.hidden = false;
      reset.textContent = reset.dataset.own;
      demo.classList.add('is-estimate');
      openTools(true);
      fields[0].focus({preventScroll: true});
      demo.scrollIntoView({block:'start', behavior: reduced.matches ? 'instant' : 'smooth'});
    });

    return (flow, number) => {
      demo.classList.remove('is-estimate');
      ownTitle.hidden = true;
      reset.textContent = presetReset;
      copy.hidden = false;
      demo.dataset.topic = flow.dataset.scene;
      demo.dataset.example = number + 1;
      fallback.hidden = true;
      feedback.textContent = '';
      openTools(false);
      booking.hidden = !flow.dataset.times;
      calculator.hidden = !flow.dataset.amounts;
      expand.hidden = booking.hidden && calculator.hidden;
      if (!booking.hidden) {
        const slots = JSON.parse(flow.dataset.times)[number];
        flow.querySelector('.demo-slot').textContent = slots.join(' · ');
        setup = () => setupBooking(slots, number);
      } else if (!calculator.hidden) {
        const amounts = JSON.parse(flow.dataset.amounts)[number];
        const [price, materials, travel] = amounts;
        flow.style.setProperty('--balance', Math.max(0, price - materials - travel));
        flow.style.setProperty('--materials', materials);
        flow.style.setProperty('--travel', travel);
        setup = () => setAmounts(amounts);
      }
    };
  }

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
    setTools(flow, number);
    const instant = reduced.matches;
    for (const step of steps) step.dataset.state = instant ? 'done' : 'waiting';
    status.textContent = instant ? demo.dataset.ready : '';
    if (animate) started = true;
    if (!animate || instant) return;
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
  function followExampleLink() {
    const match = /^#demo-([1-4])-([1-4])(-try)?$/.exec(location.hash);
    if (!match || !demo.isConnected || document.querySelector('.privacy-notice[open]')) return;
    const index = Number(match[1]) - 1;
    currentExample[index] = Number(match[2]) - 1;
    show(index, true);
    const expand = demo.querySelector('.demo-try');
    if (match[3] && !expand.hidden) {
      expand.focus({ preventScroll: true });
      expand.click();
      expand.parentElement.scrollIntoView({
        block: 'start', behavior: reduced.matches ? 'instant' : 'smooth'
      });
      return;
    }
    controls[index].focus({ preventScroll: true });
    demo.parentElement.querySelector('.about-strengths').scrollIntoView({
      block: 'start', behavior: reduced.matches ? 'instant' : 'smooth'
    });
  }
  window.addEventListener('hashchange', followExampleLink);
  const gate = document.querySelector('.privacy-notice[open]');
  if (gate) gate.addEventListener('close', followExampleLink, { once: true });
  else followExampleLink();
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
  function updateBeam() {
    if (reduced.matches || !beam.isConnected) return;
    const extent = Math.max(1, document.documentElement.scrollHeight - beamViewport);
    const progress = Math.max(0, Math.min(1, window.scrollY / extent));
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
  // Accent each key heading once, with a quiet interval during fast scrolling.
  let nextGlintAt = 0;
  const sectionEntry = new IntersectionObserver((entries, observer) => {
    for (const entry of entries) {
      if (reduced.matches || entry.intersectionRatio < .75 || entry.time < nextGlintAt) continue;
      observer.unobserve(entry.target);
      nextGlintAt = entry.time + 4000;
      entry.target.classList.add('section-glint');
    }
  }, { rootMargin: '-70px 0px -64px 0px', threshold: .75 });
  main.querySelectorAll('#gallery-title, #experience-title').forEach(heading => {
    sectionEntry.observe(heading);
    heading.addEventListener('animationend', event => {
      if (event.animationName === 'section-glint') heading.classList.remove('section-glint');
    });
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
        boundaries = jobs.filter(job => !job.hidden).slice(1).map((next, i) =>
          (jobs[i].offsetTop + jobs[i].offsetHeight + next.offsetTop) / 2);
      }
      const localY = marker - bounds.top;
      active = 0;
      while (active < boundaries.length && localY >= boundaries[active]) active++;
    }
    updateBeam();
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
