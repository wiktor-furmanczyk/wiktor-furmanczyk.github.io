import { trackPortfolio } from './portfolio-interactions.js?v=3';

(() => {
  const id = 'G-HTF9S3GZJJ';
  const key = document.documentElement.dataset.analyticsKey;
  const choice = document.querySelector('[data-analytics-choice]');
  const notice = document.querySelector('.privacy-notice');
  let started = false;
  let reportConfirmation;

  function readConsent() {
    try { return localStorage.getItem(key) === 'granted'; }
    catch { return false; }
  }

  function apply(granted) {
    if (choice) choice.checked = granted;
    window['ga-disable-' + id] = !granted;
    if (!granted) {
      for (const name of ['_ga', '_ga_' + id.slice(2)]) {
        const expired = name + '=; Path=/; Max-Age=0; SameSite=Lax';
        document.cookie = expired;
        document.cookie = expired + '; Domain=' + location.hostname;
      }
      if (started) location.reload();
      return;
    }
    if (started) return;
    started = true;
    window.dataLayer = window.dataLayer || [];
    function gtag() { window.dataLayer.push(arguments); }
    gtag('consent', 'default', {
      analytics_storage: 'granted', ad_storage: 'denied',
      ad_user_data: 'denied', ad_personalization: 'denied'
    });
    const page = {
      page_location: document.querySelector('link[rel="canonical"]').href,
      page_referrer: ''
    };
    const settings = {
      ...page,
      send_page_view: false,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      cookie_domain: 'none',
      cookie_expires: 60 * 60 * 24 * 90,
      cookie_update: false
    };
    gtag('set', settings);
    gtag('js', new Date());
    gtag('config', id, settings);
    gtag('event', 'page_view', { ...page, send_to: id });
    const enabled = () => !window['ga-disable-' + id];
    function send(name, params) {
      if (enabled()) gtag('event', name, { ...page, ...params, send_to: id });
    }
    if (document.body.classList.contains('privacy-page')) send('polityka_otwarcie');
    if (notice) {
      let seen = false;
      let readingPolicy = false;
      function recordNotice() {
        if (!seen && notice.matches(':modal')) {
          seen = true;
          send('polityka_widok_okna');
        }
      }
      recordNotice();
      notice.addEventListener('toggle', recordNotice);
      notice.querySelector('a').addEventListener('click', event => {
        readingPolicy = !(event.ctrlKey || event.metaKey || event.shiftKey || event.altKey);
        send('polityka_link_w_oknie');
      });
      reportConfirmation = () => send('polityka_potwierdzenie');
      window.addEventListener('pagehide', () => {
        if (notice.matches(':modal:not(.is-closing)') && !readingPolicy) send('polityka_opuszczenie_okna');
      });
      window.addEventListener('pageshow', () => { readingPolicy = false; });
    }
    trackPortfolio(send, enabled);
    const tag = document.createElement('script');
    tag.async = true;
    tag.referrerPolicy = 'no-referrer';
    tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
    document.head.append(tag);
  }

  function saveSettings() {
    const granted = choice.checked;
    try { localStorage.setItem(key, granted ? 'granted' : 'denied'); }
    catch { /* The choice applies to this page only. */ }
    apply(granted);
  }

  if (choice) {
    choice.closest('label').hidden = false;
    choice.addEventListener('change', saveSettings);
    const back = document.querySelector('[data-privacy-return]');
    if (back && ['#portfolio', '#projects'].includes(location.hash)) {
      back.hidden = false;
      back.addEventListener('click', () => {
        // An untouched checkbox is an explicit refusal when saved here.
        saveSettings();
        location.replace(location.hash === '#projects' ? '../projects/' : '../');
      });
    }
  }
  if (notice) {
    notice.addEventListener('portfolio:privacy-choice', event => {
      const { granted } = event.detail;
      apply(granted);
      if (granted) reportConfirmation();
    });
    // Another tab can acknowledge the notice while this one is still locked.
    notice.addEventListener('close', () => {
      if (!started && readConsent()) apply(true);
    });
  }
  function syncConsent() {
    const granted = readConsent();
    if (granted && notice?.open) return;
    apply(granted);
  }
  window.addEventListener('storage', event => {
    if (event.key === key || event.key === null) syncConsent();
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted) syncConsent();
  });
  syncConsent();
})();
