(() => {
  const key = 'veltoweb.theme';
  const root = document.documentElement;
  const chromeColor = document.querySelector('meta[name="theme-color"]');
  const colors = { light: '#edf5ff', dusk: '#324056', dark: '#111512' };
  const schedule = [[7, 'light'], [17, 'dusk'], [21, 'dark']];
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
    const sky = panel.querySelector('.sky-window');
    let ticking;
    function showSky(mode) {
      sky.dataset.preview = mode === 'auto' ? localTheme(false) : mode;
    }
    function updateClock() {
      const now = new Date();
      clock.textContent = pad(now.getHours()) + ':' + pad(now.getMinutes());
      ticking = setTimeout(updateClock, 60000 - now.getSeconds() * 1000 - now.getMilliseconds());
    }
    for (const option of options) {
      for (const event of ['pointerenter', 'focus']) {
        option.addEventListener(event, () => showSky(option.dataset.mode));
      }
    }
    panel.addEventListener('pointerleave', () => showSky(choice));
    schedule.forEach(([hour, mode], index) => {
      const end = schedule[(index + 1) % schedule.length][0];
      const range = panel.querySelector('[data-mode="' + mode + '"] small');
      range.textContent = pad(hour) + ':00–' + pad(end) + ':00';
    });

    updatePicker = theme => {
      const current = choice === 'auto' ? names.auto + ' (' + names[theme] + ')' : names[theme];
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
      clearTimeout(ticking);
      button.setAttribute('aria-expanded', 'false');
      panel.hidden = true;
      if (restoreFocus) button.focus({ preventScroll: true });
    }
    button.addEventListener('click', () => {
      if (!panel.hidden) return close();
      document.querySelector('.languages-menu')?.removeAttribute('open');
      updateClock();
      showSky(choice);
      panel.hidden = false;
      button.setAttribute('aria-expanded', 'true');
      panel.querySelector('[aria-pressed="true"]').focus();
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
