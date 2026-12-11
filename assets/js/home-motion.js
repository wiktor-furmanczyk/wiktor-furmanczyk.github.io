(() => {
  const demo = document.querySelector('.work-demo');
  if (!demo) return;
  const cards = [...document.querySelectorAll('.about-strength')];
  const flows = [...demo.querySelectorAll('.demo-flow')];
  const controls = [];
  const descriptions = cards.map(card => card.querySelector('p').textContent);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let selected = 0;
  function show(index, animate) {
    selected = index;
    controls.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
    flows.forEach((flow, i) => { flow.hidden = i !== index; });
    demo.querySelector('.demo-description').textContent = descriptions[index];
    const steps = [...flows[index].children];
    steps.forEach(step => step.getAnimations().forEach(animation => animation.cancel()));
    if (!animate || reduced.matches) return;
    steps.forEach((step, i) => {
      step.animate([{ opacity: .35, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }],
        { duration: 300, delay: i * 320, fill: 'backwards', easing: 'ease-out' });
      step.animate([{ borderColor: 'var(--sage)' }, { borderColor: 'var(--line)' }],
        { duration: 650, delay: i * 320 });
    });
    const result = flows[index].querySelector('.demo-result');
    result.getAnimations().forEach(animation => animation.cancel());
    result.animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0)' }],
      { duration: 460, delay: 640, fill: 'backwards', easing: 'ease-out' });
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
  demo.querySelector('.demo-replay').addEventListener('click', () => show(selected, true));
  show(0, false);

  const art = document.querySelector('.hero-art');
  const signal = document.createElement('span');
  signal.className = 'workstation-signal';
  signal.setAttribute('aria-hidden', 'true');
  art.append(signal);
  const entrance = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('signal-arrived');
      entrance.unobserve(entry.target);
    }
  }, { threshold: .22 });
  entrance.observe(art);
  entrance.observe(document.querySelector('.blog-art'));
  entrance.observe(demo);

  const track = document.querySelector('#experience-track');
  const jobs = [...track.children];
  let frame = 0;
  function updateTimeline() {
    frame = 0;
    const bounds = track.getBoundingClientRect();
    if (bounds.bottom <= 0 || bounds.top >= innerHeight) return;
    const top = Math.max(0, bounds.top);
    const bottom = Math.min(innerHeight, bounds.bottom);
    const marker = top + (bottom - top) * .46;
    const centers = jobs.map(job => {
      const box = job.getBoundingClientRect();
      return box.top + box.height / 2;
    });
    let active = 0;
    for (let i = 1; i < centers.length; i++) {
      if (Math.abs(centers[i] - marker) < Math.abs(centers[active] - marker)) active = i;
    }
    if (track.scrollHeight > track.clientHeight && track.scrollTop + track.clientHeight >= track.scrollHeight - 2) active = jobs.length - 1;
    jobs.forEach((job, i) => {
      job.classList.toggle('job-lit', i === active);
      job.classList.toggle('job-passed', i < active);
    });
  }
  function scheduleTimeline() {
    if (!frame) frame = requestAnimationFrame(updateTimeline);
  }
  track.addEventListener('scroll', scheduleTimeline, { passive: true });
  window.addEventListener('scroll', scheduleTimeline, { passive: true });
  window.addEventListener('resize', scheduleTimeline);
  if ('ResizeObserver' in window) new ResizeObserver(scheduleTimeline).observe(track);
  scheduleTimeline();
})();
