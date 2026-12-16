(() => {
  const key = 'veltoweb.theme';
  const root = document.documentElement;
  const chromeColor = document.querySelector('meta[name="theme-color"]');
  const colors = { morning: '#fff8f1', light: '#ffffff', dusk: '#324056', dark: '#0b142b' };
  const schedule = [[6, 'morning'], [11, 'light'], [17, 'dusk'], [21, 'dark']];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let choice = readChoice();
  let timer;
  let updatePicker;

  function readChoice() {
    try {
      const saved = localStorage.getItem(key);
      if (Object.hasOwn(colors, saved)) return saved;
    } catch { /* Automatic mode also works without storage. */ }
    return 'auto';
  }

  function localTheme(scheduleUpdate = true) {
    const now = new Date();
    const nextIndex = schedule.findIndex(([hour]) => hour > now.getHours());
    const next = new Date(now);
    // Let the local clock handle midnight and daylight saving changes.
    if (nextIndex === -1) next.setDate(next.getDate() + 1);
    const boundary = Math.max(0, nextIndex);
    next.setHours(schedule[boundary][0], 0, 0, 0);
    if (scheduleUpdate) timer = setTimeout(sync, next - now);
    return schedule.at(boundary - 1)[1];
  }

  function sync() {
    clearTimeout(timer);
    const theme = choice === 'auto' ? localTheme() : choice;
    const apply = () => {
      if (root.dataset.theme !== theme) root.dataset.theme = theme;
      chromeColor.content = colors[theme];
      updatePicker?.(theme);
    };
    // First paint and the privacy dialog must never wait for an animation.
    if (theme === root.dataset.theme || !updatePicker || reduced.matches ||
        document.hidden || document.querySelector('dialog[open]') || !document.startViewTransition) {
      apply();
      return;
    }
    const change = document.startViewTransition(apply);
    change.ready.catch(() => {}); // A second selection can skip the first animation.
  }

  sync();
  window.addEventListener('storage', event => {
    if (event.key === key || event.key === null) {
      choice = readChoice();
      sync();
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && choice === 'auto') sync();
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted) sync();
  });

  function createLandscape(panel, names) {
    const sky = panel.querySelector('.sky-window');
    const label = panel.querySelector('.sky-phase');
    const phases = schedule.map(([, mode]) => mode);
    const sun = sky.querySelector('.sky-sun');
    const moon = sky.querySelector('.sky-moon');
    const stars = sky.querySelector('.sky-stars');
    const clouds = sky.querySelector('.sky-clouds');
    const birds = sky.querySelector('.sky-birds');
    const reflection = sky.querySelector('.sky-reflection');
    const layers = [...sky.querySelectorAll('[data-palette]')].map(element => ({
      element,
      attribute: element.localName === 'stop' ? 'stop-color' : 'fill',
      colors: element.dataset.palette.split(' ').map(hex =>
        hex.match(/../g).map(channel => parseInt(channel, 16)))
    }));
    const wrap = value => (value + phases.length) % phases.length;
    const ease = t => t * t * (3 - 2 * t);
    let frame;
    let position = 0;

    // One unit is the distance between two consecutive times of day.
    function draw(value) {
      position = wrap(value);
      const start = Math.floor(position);
      const end = wrap(start + 1);
      const mix = ease(position - start);
      for (const { element, attribute, colors } of layers) {
        const rgb = colors[start].map((c, i) => Math.round(c + (colors[end][i] - c) * mix));
        element.setAttribute(attribute, 'rgb(' + rgb.join(',') + ')');
      }
      const mode = phases[wrap(Math.round(position))];
      if (sky.dataset.preview !== mode) {
        sky.dataset.preview = mode;
        label.textContent = names[mode];
      }

      // Each body crosses the horizon behind the mountains, then resets out of view.
      const day = position - 1 - (position > 3 ? 4 : 0);
      const night = position - 3 + (position < 1 ? 4 : 0);
      const darkness = ease(Math.max(0, 1 - Math.abs(night)));
      const sunX = 120 + 77 * day;
      const moonX = 120 + 93 * night;
      sun.setAttribute('transform', 'translate(' + sunX + ' ' + (17 + 27 * day * day) + ')');
      moon.setAttribute('transform', 'translate(' + moonX + ' ' + (19 + 65 * night * night) + ')');
      moon.style.opacity = stars.style.opacity = darkness;
      clouds.style.opacity = .66 * (1 - darkness);
      clouds.setAttribute('transform', 'translate(' + (day * 13) + ' 0)');
      birds.style.opacity = 1 - darkness;
      birds.setAttribute('transform', 'translate(' + (day * 18) + ' ' + (5 * day * day) + ')');
      reflection.style.opacity = Math.abs(1 - darkness * 2) * .85;
      reflection.setAttribute('transform', 'translate(' + (darkness > .5 ? moonX : sunX) + ' 0)');
    }

    function stop() {
      cancelAnimationFrame(frame);
    }
    function animate(duration, step, done) {
      stop();
      const start = performance.now();
      function tick(now) {
        const t = Math.min(1, Math.max(0, (now - start) / duration));
        draw(step(t));
        if (t < 1) frame = requestAnimationFrame(tick);
        else done?.();
      }
      frame = requestAnimationFrame(tick);
    }
    function preview(mode, forward = false) {
      const target = phases.indexOf(mode === 'auto' ? localTheme(false) : mode);
      const from = position;
      let distance = wrap(target - from);
      if (!forward && distance > phases.length / 2) distance -= phases.length;
      stop();
      if (reduced.matches || Math.abs(distance) < .01) return draw(target);
      const duration = forward ? 390 * distance : 320 + Math.abs(distance) * 120;
      animate(duration, t => from + distance * ease(t));
    }
    function play() {
      if (reduced.matches) return preview(choice);
      draw(-.3);
      // Start just below the eastern ridge. Linger at each phase, then restore the selection.
      animate(3800, t => {
        const step = t * 3.5 - .35;
        const whole = Math.floor(step);
        if (step < 0) return step * .86;
        return Math.min(3, whole + ease(step - whole));
      }, () => preview(choice, true));
    }

    panel.querySelector('.sky-replay').addEventListener('click', play);
    reduced.addEventListener('change', () => { if (!panel.hidden) preview(choice); });
    return { play, preview, stop };
  }

  document.addEventListener('DOMContentLoaded', () => {
    const picker = document.querySelector('.theme-picker');
    if (!picker) return;
    const button = picker.querySelector('.theme-toggle');
    const panel = picker.querySelector('.theme-options');
    const title = panel.querySelector('strong').textContent;
    const options = [...panel.querySelectorAll('[data-mode]')];
    const names = Object.fromEntries(options.map(option =>
      [option.dataset.mode, option.querySelector('.theme-name').textContent]));
    const pad = number => String(number).padStart(2, '0');
    const clock = panel.querySelector('time');
    const landscape = createLandscape(panel, names);
    let ticking;
    let opening = false;
    let hovered;
    function updateClock() {
      const now = new Date();
      clock.textContent = pad(now.getHours()) + ':' + pad(now.getMinutes());
      ticking = setTimeout(updateClock, 60000 - now.getSeconds() * 1000 - now.getMilliseconds());
    }
    for (const option of options) {
      // Touch browsers can synthesize a mouse entry on the programmatically focused row.
      option.addEventListener('pointermove', event => {
        if (event.pointerType === 'touch' || hovered === option) return;
        hovered = option;
        landscape.preview(option.dataset.mode);
      });
      option.addEventListener('pointerleave', event => {
        if (event.pointerType === 'touch' || hovered !== option) return;
        hovered = null;
        if (!panel.hidden) landscape.preview(choice);
      });
      option.addEventListener('focus', () => {
        if (!opening) landscape.preview(option.dataset.mode);
      });
    }
    panel.querySelector('.sky-replay').addEventListener('focus', () => landscape.preview(choice));
    schedule.forEach(([hour, mode], index) => {
      const end = schedule[(index + 1) % schedule.length][0];
      const range = panel.querySelector('[data-mode="' + mode + '"] small');
      range.textContent = pad(hour) + ':00–' + pad(end) + ':00';
    });

    updatePicker = theme => {
      const current = choice === 'auto' ? names.auto + ' (' + names[theme] + ')' : names[theme];
      if (!panel.hidden) landscape.preview(choice);
      button.title = title + ' · ' + current;
      button.setAttribute('aria-label', button.title);
      for (const option of options) {
        option.setAttribute('aria-pressed', String(option.dataset.mode === choice));
      }
    };
    updatePicker(root.dataset.theme);
    picker.hidden = false;

    function close(restoreFocus = false) {
      if (panel.hidden) return;
      hovered = null;
      landscape.stop();
      clearTimeout(ticking);
      button.setAttribute('aria-expanded', 'false');
      panel.hidden = true;
      if (restoreFocus) button.focus({ preventScroll: true });
    }
    button.addEventListener('click', () => {
      if (!panel.hidden) return close();
      document.querySelector('.languages-menu')?.removeAttribute('open');
      updateClock();
      panel.hidden = false;
      button.setAttribute('aria-expanded', 'true');
      opening = true;
      panel.querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
      opening = false;
      panel.scrollTop = 0;
      landscape.play();
    });
    panel.addEventListener('click', event => {
      const option = event.target.closest('[data-mode]');
      if (!option) return;
      choice = option.dataset.mode;
      try { localStorage.setItem(key, choice); } catch { /* Keep the choice for this page. */ }
      close(true);
      sync();
    });
    picker.addEventListener('keydown', event => {
      if (panel.hidden) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        close(true);
        return;
      }
      const index = options.indexOf(event.target);
      if (index < 0) return;
      const target = { ArrowUp: index - 1, ArrowDown: index + 1, Home: 0, End: options.length - 1 }[event.key];
      if (target === undefined) return;
      event.preventDefault();
      options[(target + options.length) % options.length].focus();
    });
    for (const type of ['click', 'focusin', 'pointerdown']) {
      document.addEventListener(type, event => {
        if (!panel.hidden && !picker.contains(event.target)) close();
      }, true);
    }
    panel.addEventListener('wheel', event => event.stopPropagation(), { passive: true });
    window.addEventListener('scroll', () => close(), { passive: true });
    window.addEventListener('pagehide', () => close());
    window.addEventListener('blur', () => close());
  });
})();
