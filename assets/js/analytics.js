(() => {
  const id = 'G-HTF9S3GZJJ';
  const key = 'veltoweb.analytics.v2';
  const choice = document.querySelector('[data-analytics-choice]');
  const notice = document.querySelector('.privacy-notice');
  let started = false;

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
    import('./portfolio-interactions.js?v=1').then(({ trackPortfolio }) => {
      if (enabled()) trackPortfolio((name, params) => {
        gtag('event', name, { ...page, ...params, send_to: id });
      }, enabled);
    });
    const tag = document.createElement('script');
    tag.async = true;
    tag.referrerPolicy = 'no-referrer';
    tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
    document.head.append(tag);
  }

  function save() {
    const granted = choice.checked;
    try { localStorage.setItem(key, granted ? 'granted' : 'denied'); }
    catch { /* The choice applies to this page only. */ }
    apply(granted);
  }

  if (choice) {
    choice.closest('label').hidden = false;
    if (notice) notice.querySelector('button').addEventListener('click', save);
    else choice.addEventListener('change', save);
  }
  window.addEventListener('storage', event => {
    if (event.key === key || event.key === null) apply(readConsent());
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted) apply(readConsent());
  });
  apply(readConsent());
})();
