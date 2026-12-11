// Only these public controls and section names can appear in Analytics.
const controls = [
  ['.header-contact', 'kontakt'], ['[data-request-code]', 'prosba_o_kod'],
  ['.sms-launch', 'otworz_sms'], ['.sms-close', 'zamknij_formularz'],
  ['.gallery-code-toggle', 'mam_kod'], ['.gallery-input-row button', 'sprawdz_kod'],
  ['[data-lock]', 'zamknij_galerie'], ['.album-thumbnails button', 'miniatura'],
  ['[data-projects] button', 'material'], ['.theme-toggle', 'motyw'],
  ['.languages-menu summary', 'menu_jezykow'], ['.language-switch[lang="pl"]', 'jezyk_pl'],
  ['.language-switch[lang="en"]', 'jezyk_en'], ['.language-switch[lang="zh-CN"]', 'jezyk_zh'],
  ['.experience-source', 'historia_linkedin'], ['.experience-contact a', 'profil_linkedin'],
  ['.experience-company a', 'profil_firmy'], ['.blog-art', 'grafika_facebook'],
  ['.blog-cta', 'blog_facebook'], ['.footer-privacy, .sms-privacy a', 'prywatnosc'],
  ['.back-to-top', 'powrot_na_gore'], ['.brand', 'strona_glowna']
];

const sections = [
  ['.hero', 'wstep'], ['.invited-gallery', 'projekty'], ['.expertise-strip', 'obszary_pracy'],
  ['.about-section', 'jak_pracuje'], ['.experience-section', 'doswiadczenie'],
  ['.blog-section', 'blog'], ['.site-footer', 'stopka'], ['.privacy-page main', 'prywatnosc']
];

export function trackPortfolio(send, enabled) {
  const depths = new Set();
  let section = '';
  let since = performance.now();
  let lastActive = since;
  let frame = 0;
  let pendingScroll = false;
  const times = new Map();

  function available() {
    return enabled() && !document.hidden && document.hasFocus() && !document.querySelector('dialog[open]');
  }

  function settle(now) {
    const elapsed = Math.max(0, Math.min(now, lastActive + 60000) - since);
    if (section) times.set(section, (times.get(section) || 0) + elapsed);
    since = now;
  }

  function flush() {
    settle(performance.now());
    for (const [name, ms] of times) {
      const seconds = Math.floor(ms / 1000);
      if (seconds && enabled()) send('czas_' + name, { value: seconds });
      times.set(name, ms % 1000);
    }
  }

  function sample() {
    frame = 0;
    settle(performance.now());
    section = '';
    if (available()) {
      const center = document.elementFromPoint(innerWidth / 2, innerHeight / 2);
      const match = sections.find(([selector]) => center?.closest(selector));
      if (match) section = match[1];
      if (pendingScroll) {
        const range = document.documentElement.scrollHeight - innerHeight;
        for (const depth of [25, 50, 75, 100]) {
          if (range > 0 && scrollY + 1 >= range * depth / 100 && !depths.has(depth)) {
            depths.add(depth);
            send('przewiniecie_' + depth);
          }
        }
      }
    }
    pendingScroll = false;
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(sample);
  }
  function activity() {
    const now = performance.now();
    settle(now);
    lastActive = now;
    schedule();
  }
  function pause() {
    flush();
    section = '';
    pendingScroll = false;
  }

  document.addEventListener('click', event => {
    if (!enabled() || !event.isTrusted) return;
    const button = event.target.closest('button, a, summary');
    if (!button) return;
    if (button.matches('.gallery-more')) {
      send(button.getAttribute('aria-expanded') === 'true' ? 'klik_zwin_projekty' : 'klik_rozwin_projekty');
    } else {
      const match = controls.find(([selector]) => button.matches(selector));
      if (match) send('klik_' + match[1]);
    }
    activity();
  }, true);
  window.addEventListener('scroll', () => { pendingScroll = true; activity(); }, { passive: true });
  window.addEventListener('resize', schedule);
  for (const type of ['pointerdown', 'keydown', 'focus']) window.addEventListener(type, activity);
  window.addEventListener('blur', pause);
  window.addEventListener('pagehide', pause);
  window.addEventListener('pageshow', activity);
  document.addEventListener('visibilitychange', () => document.hidden ? pause() : activity());
  document.addEventListener('close', schedule, true);
  // Send short batches so closing a mobile browser loses at most the last interval.
  window.setInterval(() => { flush(); sample(); }, 15000);
  sample();
}
