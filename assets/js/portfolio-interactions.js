// Only these public controls and section names can appear in Analytics.
const controls = [
  ['.header-contact', 'linkedin_kontakt_naglowek'],
  ['.sms-linkedin', 'linkedin_prosba_o_kod'],
  ['.experience-more[aria-expanded="true"]', 'zwin_doswiadczenie'],
  ['.experience-more', 'rozwin_doswiadczenie'],
  ['.desk-toggle[aria-expanded="true"], .desk-close', 'biurko_powrot'],
  ['.desk-toggle', 'biurko_przyklad'], ['.desk-next', 'biurko_kolejny'],
  ['.desk-more', 'biurko_symulacja'], ['.desk-pin', 'biurko_punkt'],
  ['.experience-source--desktop', 'linkedin_historia_desktop'],
  ['.experience-source--mobile', 'linkedin_historia_mobile'],
  ['.experience-contact .button', 'linkedin_otworz_profil'],
  ['.project-access-note a', 'linkedin_kontakt_projekt'],
  ['[data-request-code]', 'prosba_o_kod'],
  ['.sms-launch', 'otworz_sms'], ['.sms-close', 'zamknij_formularz'],
  ['.gallery-code-toggle[aria-expanded="true"]', 'schowaj_pole_kodu'],
  ['.gallery-code-toggle', 'mam_kod'], ['.gallery-input-row button', 'sprawdz_kod'],
  ['[data-lock]', 'zamknij_galerie'], ['.album-thumbnails button', 'miniatura'],
  ['[data-projects] button', 'material'], ['.theme-toggle', 'motyw'],
  ['.gallery-project[open] > summary', 'zwin_opis_projektu'],
  ['.gallery-project > summary', 'rozwin_opis_projektu'],
  ['.languages-menu[open] summary', 'zamknij_menu_jezykow'],
  ['.languages-menu summary', 'menu_jezykow'], ['.language-switch[lang="pl"]', 'jezyk_pl'],
  ['.language-switch[lang="en"]', 'jezyk_en'], ['.language-switch[lang="zh-CN"]', 'jezyk_zh'],
  ['.experience-company a[href^="https://dealavo.com/"]', 'firma_dealavo'],
  ['.experience-company a[href^="https://base.com/"]', 'firma_base'],
  ['.experience-company a[href^="https://www.idosell.com/"]', 'firma_idosell'],
  ['.experience-company a[href^="https://home.pl/"]', 'firma_home_pl'],
  ['.experience-company a[href^="https://www.facebook.com/"]', 'firma_veltoweb_facebook'],
  ['.blog-art', 'grafika_facebook'], ['.blog-cta', 'blog_facebook'],
  ['.sms-privacy a', 'prywatnosc_formularz'], ['.footer-privacy', 'prywatnosc_stopka'],
  ['.privacy-page main a[href^="sms:"]', 'prywatnosc_sms'],
  ['.privacy-page main a[href^="https://docs.github.com/"]', 'prywatnosc_github'],
  ['.privacy-page main a[href^="https://policies.google.com/"]', 'prywatnosc_google'],
  ['.privacy-page main a[href^="https://uodo.gov.pl/"]', 'prywatnosc_uodo'],
  ['.project-footer-link a, .maintenance-panel a', 'powrot_do_projektow'],
  ['main a:is([href="/"],[href="/en/"],[href="/zh/"])', 'powrot_do_portfolio'],
  ['.back-to-top', 'powrot_na_gore'], ['.skip-link', 'przejdz_do_tresci'],
  ['.footer-brand', 'logo_stopka'], ['.site-header .brand', 'logo_naglowek']
];

// Gallery positions distinguish controls without passing private project titles or media URLs.
function galleryPosition(element) {
  const card = element.closest('.gallery-project');
  if (!card) return '';
  return '_p' + ([...card.parentElement.children].indexOf(card) + 1);
}

const sections = [
  ['.hero', 'wstep'], ['.invited-gallery', 'projekty'], ['.expertise-strip', 'obszary_pracy'],
  ['.about-section', 'jak_pracuje'], ['.profile-section', 'o_mnie'], ['.experience-section', 'doswiadczenie'],
  ['.blog-section', 'blog'], ['.site-footer', 'stopka'], ['.privacy-page main', 'prywatnosc']
];

export function trackPortfolio(send, enabled) {
  const recorded = new Set();
  let section = '';
  let since = performance.now();
  let lastActive = since;
  let frame = 0;
  let pendingScroll = false;
  const times = new Map();

  function once(name) {
    if (recorded.has(name)) return;
    recorded.add(name);
    send(name);
  }

  function scrollDepth(prefix, offset, range) {
    if (range <= 0 || offset <= 0) return;
    if (prefix !== 'przewiniecie') once(prefix + '_start');
    for (const depth of [25, 50, 75, 100]) {
      if (offset + 1 >= range * depth / 100) once(prefix + '_' + depth);
    }
  }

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
      if (match) {
        section = match[1];
        once('widok_' + section);
      }
      if (pendingScroll) {
        scrollDepth('przewiniecie', scrollY, document.documentElement.scrollHeight - innerHeight);
        // On wide screens the experience list scrolls with the document.
        const list = document.getElementById('experience-track');
        if (list && list.scrollHeight <= list.clientHeight + 1) {
          const rect = list.getBoundingClientRect();
          if (rect.bottom > 0) scrollDepth('przewiniecie_doswiadczenie', -rect.top, rect.height - innerHeight);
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

  function trackClick(event) {
    if (!enabled() || !event.isTrusted || (event.type === 'auxclick' && event.button !== 1)) return;
    if (event.target.closest('.grid-handle')) return;
    const button = event.target.closest('button, a, summary');
    if (!button || (event.type === 'auxclick' && !button.matches('a'))) return;
    if (button.matches('.gallery-more')) {
      send(button.getAttribute('aria-expanded') === 'true' ? 'klik_zwin_projekty' : 'klik_rozwin_projekty');
    } else if (button.matches('.demo-choice')) {
      const position = [...document.querySelectorAll('.demo-choice')].indexOf(button) + 1;
      if (position >= 1 && position <= 4) send('demo_temat_' + position);
    } else if (button.closest('.work-demo')) {
      const demo = button.closest('.work-demo');
      const preset = demo.dataset.topic + '_' + demo.dataset.example;
      const action = [
        ['.demo-next', 'dalej'], ['.demo-repeat', 'powtorz'], ['.demo-copy', 'link'],
        ['.demo-try[aria-expanded="true"]', 'zamknij'], ['.demo-try', 'wyprobuj'],
        ['.demo-time', 'termin'], ['.demo-confirm', 'potwierdz'], ['.demo-again', 'zmien'],
        ['.demo-reset', 'reset']
      ].find(([selector]) => button.matches(selector));
      if (action && /^[1-4]_[1-4]$/.test(preset)) send('demo_' + action[1] + '_' + preset);
    } else {
      const match = controls.find(([selector]) => button.matches(selector));
      if (match) {
        let name = 'klik_' + match[1] + galleryPosition(button);
        if (button.matches('.album-thumbnails button')) {
          name += '_' + ([...button.parentElement.children].indexOf(button) + 1);
        }
        send(name);
      }
    }
    activity();
  }
  document.addEventListener('click', trackClick, true);
  document.addEventListener('auxclick', trackClick, true);
  document.addEventListener('cancel', event => {
    if (enabled() && event.target.matches('.sms-dialog')) send('formularz_zamkniecie_esc');
  }, true);
  document.addEventListener('scroll', event => {
    const list = event.target;
    if (!(list instanceof Element) || !list.matches('#experience-track, #project-track') || !available()) return;
    const prefix = list.id === 'experience-track' ? 'przewiniecie_doswiadczenie' : 'przewiniecie_projekty';
    scrollDepth(prefix, list.scrollTop, list.scrollHeight - list.clientHeight);
    activity();
  }, { capture: true, passive: true });
  document.addEventListener('input', event => {
    if (!enabled() || !event.isTrusted) return;
    if (event.target.matches('#sms-intro')) once('formularz_sms_rozpoczety');
    if (event.target.matches('#gallery-code')) once('formularz_kodu_rozpoczety');
    if (event.target.matches('.demo-calculator input[type="range"]')) once('demo_uzycie_kalkulatora');
  });
  const videoEvents = { play: 'start', pause: 'pauza', ended: 'koniec', seeked: 'przewiniecie' };
  const outcomes = {
    'portfolio:sms-handoff': 'formularz_otwarcie_aplikacji_sms',
    'portfolio:gallery-opened': 'galeria_odblokowana',
    'portfolio:code-rejected': 'galeria_kod_odrzucony',
    'portfolio:gallery-error': 'galeria_blad_otwarcia'
  };
  for (const [type, name] of Object.entries(outcomes)) {
    document.addEventListener(type, () => { if (enabled()) send(name); });
  }
  for (const [type, action] of Object.entries(videoEvents)) {
    document.addEventListener(type, event => {
      const video = event.target;
      if (enabled() && video instanceof HTMLVideoElement && video.closest('[data-projects]')) {
        if (type !== 'pause' || !video.ended) send('film_' + action + galleryPosition(video));
      }
    }, true);
  }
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
