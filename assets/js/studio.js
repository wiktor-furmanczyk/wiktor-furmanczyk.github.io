(() => {
  const section = document.querySelector('.hero');
  if (!section) return;

  const nav = document.querySelector('.sections-nav');
  const menu = nav.querySelector('button');
  const languages = document.querySelector('.languages-menu');
  const links = [...nav.querySelectorAll('a')];
  const sections = links.map(link => document.getElementById(link.hash.slice(1)));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const narrow = matchMedia('(max-width: 900px)');

  function closeMenu() {
    menu.setAttribute('aria-expanded', 'false');
  }
  menu.addEventListener('click', () => {
    menu.setAttribute('aria-expanded', String(menu.getAttribute('aria-expanded') !== 'true'));
  });
  narrow.addEventListener('change', closeMenu);
  for (const event of ['click', 'focusin']) {
    document.addEventListener(event, e => {
      if (!nav.contains(e.target) || (event === 'click' && e.target.closest('a'))) closeMenu();
      if (!languages.contains(e.target)) languages.open = false;
    });
  }
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (languages.open) {
      languages.open = false;
      languages.querySelector('summary').focus();
    }
    if (menu.getAttribute('aria-expanded') === 'true') {
      closeMenu();
      menu.focus();
    }
  });

  // Keep the active marker tied to the section crossing the reading line.
  let highlighted = -1;
  let pending = false;
  function highlight() {
    pending = false;
    const current = sections.findIndex(el => {
      const rect = el.getBoundingClientRect();
      return rect.top <= innerHeight * .42 && rect.bottom >= innerHeight * .42;
    });
    if (current === highlighted) return;
    highlighted = current;
    links.forEach((link, i) => {
      if (i === current) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
  function scheduleHighlight() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(highlight);
  }
  window.addEventListener('scroll', scheduleHighlight, {passive:true});
  window.addEventListener('resize', scheduleHighlight);
  highlight();
  if ('IntersectionObserver' in window) {
    const reveal = new IntersectionObserver(entries => {
      for (const {target, isIntersecting} of entries) {
        if (!isIntersecting) continue;
        reveal.unobserve(target);
        if (!reduced.matches) target.classList.add('studio-in');
      }
    });
    document.querySelectorAll('.profile-section, .expertise-strip, .blog-section').forEach(el => reveal.observe(el));
  }

  const toggle = section.querySelector('.desk-toggle');
  const label = toggle.querySelector('span');
  const initial = label.textContent;
  const preview = section.querySelector('#desk-preview');
  const title = preview.querySelector('h2');
  const scene = section.querySelector('.desk-scene');
  const hint = scene.querySelector('.desk-hint span');
  const prompt = hint.textContent;
  const pins = [...scene.querySelectorAll('.desk-pin')];
  const example = preview.querySelector('.desk-example');
  const notes = [...preview.querySelectorAll('.desk-note')];
  const more = example.querySelector('a');
  const next = example.querySelector('button');
  const steps = [...example.querySelectorAll('.desk-step')];
  const flows = document.querySelectorAll('.demo-flow');
  let opener = toggle;
  let topic;
  let number;
  let items;

  // Reuse only public simulation copy. The invitation gallery stays independent.
  function draw() {
    const values = items[number];
    const headings = flows[topic].querySelectorAll('li > strong');
    steps.forEach((step, i) => {
      const column = i === 0 ? 0 : 2;
      step.querySelector('small').textContent = i && topic === 3 ? values[1] : headings[column].textContent;
      step.querySelector('p').textContent = values[column];
    });
    example.querySelector('.desk-number').textContent = (number + 1) + ' / ' + items.length;
    more.hash = 'demo-' + (topic + 1) + '-' + (number + 1);
    const result = example.querySelector('.desk-result');
    if (!reduced.matches && result.animate) {
      result.getAnimations().forEach(animation => animation.cancel());
      result.animate([{opacity:0,transform:'translateY(7px)'},{opacity:1,transform:'none'}],
        {duration:350,delay:260,fill:'backwards',easing:'ease-out'});
    }
  }

  function show(index, button) {
    opener = button;
    const spot = button.getBoundingClientRect();
    const art = scene.getBoundingClientRect();
    const origin = button === toggle ? '14% 65%' :
      ((spot.left + spot.width / 2 - art.left) / art.width * 100) + '% ' +
      ((spot.top + spot.height / 2 - art.top) / art.height * 100) + '%';
    preview.style.setProperty('--desk-origin', origin);
    scene.hidden = true;
    preview.hidden = false;
    example.hidden = index > 1;
    notes.forEach((el, i) => el.hidden = index !== i + 2);
    title.textContent = pins[index].getAttribute('aria-label');
    label.textContent = toggle.dataset.back;
    toggle.setAttribute('aria-expanded', 'true');
    if (!example.hidden) {
      topic = index === 0 ? 2 : 3;
      items = JSON.parse(flows[topic].dataset.examples);
      number = 0;
      draw();
    }
    title.focus({preventScroll:true});
    if (preview.getBoundingClientRect().bottom > innerHeight) {
      preview.scrollIntoView({block:'nearest',behavior:reduced.matches ? 'instant' : 'smooth'});
    }
  }
  function hide() {
    preview.hidden = true;
    scene.hidden = false;
    label.textContent = initial;
    hint.textContent = prompt;
    toggle.setAttribute('aria-expanded', 'false');
    opener.focus({preventScroll:true});
    if (opener.getBoundingClientRect().top < 0) opener.scrollIntoView({block:'nearest'});
  }
  pins.forEach((pin, index) => {
    const name = pin.getAttribute('aria-label');
    pin.addEventListener('click', () => show(index, pin));
    for (const event of ['focus','pointerenter']) pin.addEventListener(event, () => { hint.textContent = name; });
    for (const event of ['blur','pointerleave']) pin.addEventListener(event, () => { hint.textContent = prompt; });
  });
  toggle.addEventListener('click', () => preview.hidden ? show(1, toggle) : hide());
  preview.querySelector('.desk-close').addEventListener('click', hide);
  section.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !preview.hidden) hide();
  });
  more.addEventListener('click', e => {
    if (!e.ctrlKey && !e.metaKey && !e.shiftKey && more.hash === location.hash) {
      e.preventDefault();
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    }
  });
  next.addEventListener('click', () => {
    number = (number + 1) % items.length;
    draw();
  });
})();
