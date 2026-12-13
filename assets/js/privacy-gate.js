(() => {
  const notice = document.querySelector('.privacy-notice');
  const main = document.querySelector('main');
  const template = main.querySelector('#portfolio-content');
  const siteScript = document.currentScript.dataset.siteScript;
  const key = 'veltoweb.privacyAcknowledgement.v3';
  const actions = notice.querySelector('.notice-actions');
  const confirmation = notice.querySelector('#notice-accept');
  const wording = notice.querySelector('[data-with-stats]');
  const toggle = notice.querySelector('[data-reject]');
  const enter = actions.querySelector('[data-enter]');
  let includeAnalytics = false;
  const analyticsKey = document.documentElement.dataset.analyticsKey;
  const content = notice.querySelector('.notice-content');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const backdropRepair = document.createElement('style');
  backdropRepair.textContent = 'dialog.privacy-notice:modal::backdrop { -webkit-backdrop-filter: blur(6px) !important; backdrop-filter: blur(6px) !important; }';
  let liveContent;
  let initialized = false;
  let locked = false;
  let checkTimer;
  let pageAccepted = false;
  let transition = 0;
  template.remove();

  function setScope(include) {
    includeAnalytics = include;
    actions.classList.toggle('with-analytics', include);
    wording.textContent = include ? wording.dataset.withStats : wording.dataset.policyOnly;
    toggle.textContent = include ? toggle.dataset.reject : toggle.dataset.include;
    // A previous check must never confirm a different scope.
    confirmation.checked = false;
    enter.disabled = true;
  }

  function restoreScope() {
    try { setScope(localStorage.getItem(analyticsKey) !== 'denied'); }
    catch { setScope(false); }
  }

  function hasAcknowledgement() {
    if (pageAccepted) return true;
    try { return navigator.cookieEnabled && localStorage.getItem(key) === 'accepted'; }
    catch { return false; }
  }

  function renderPreview() {
    // Use the public layout, without running gallery scripts or mounting an unlocked album.
    const preview = template.content.cloneNode(true);
    preview.querySelectorAll('script, dialog, iframe').forEach(node => node.remove());
    const words = document.createTreeWalker(preview, NodeFilter.SHOW_TEXT);
    while (words.nextNode()) {
      // Preserve word widths and wrapping without displaying the original copy.
      words.currentNode.data = words.currentNode.data.replace(/[\p{L}\p{N}]+/gu, word => Array.from(word).reverse().join(''));
    }
    preview.querySelectorAll('.gallery-code, .gallery-more').forEach(node => { node.hidden = false; });
    const extra = preview.querySelector('.gallery-reveal');
    if (extra) extra.inert = true;
    main.replaceChildren(preview);
  }

  function restoreGate() {
    if (!main.isConnected) document.body.insertBefore(main, document.querySelector('.site-footer'));
    if (!main.inert) main.inert = true;
    main.classList.add('privacy-preview');
    if (getComputedStyle(main).filter !== 'blur(8px)') {
      main.style.setProperty('filter', 'blur(8px)', 'important');
    }
    if (!notice.isConnected) document.body.insertBefore(notice, main);
    if (notice.className !== 'privacy-notice') notice.className = 'privacy-notice';
    if (notice.hidden) notice.hidden = false;
    if (notice.hasAttribute('style')) notice.removeAttribute('style');
    if (!notice.matches(':modal')) {
      if (notice.open) notice.close();
      notice.showModal();
    }
    if (getComputedStyle(notice, '::backdrop').backdropFilter !== 'blur(6px)' && !backdropRepair.isConnected) {
      document.head.append(backdropRepair);
    }
  }

  function lock() {
    if (!locked) {
      transition++;
      content.inert = false;
      restoreScope();
      if (initialized && !liveContent) {
        main.querySelectorAll('dialog[open]').forEach(dialog => dialog.close());
        liveContent = document.createDocumentFragment();
        while (main.firstChild) liveContent.append(main.firstChild);
      }
      renderPreview();
      locked = true;
      checkTimer = window.setInterval(sync, 500);
    }
    restoreGate();
  }

  function mountPortfolio() {
    main.replaceChildren(liveContent || document.importNode(template.content, true));
    liveContent = null;
    main.classList.remove('privacy-preview');
    main.style.removeProperty('filter');
    if (!initialized) {
      initialized = true;
      const script = document.createElement('script');
      script.src = siteScript;
      document.head.append(script);
    }
    const target = document.getElementById(location.hash.slice(1));
    if (target) target.scrollIntoView();
  }

  function waitForAnimation(name) {
    // Include ::backdrop, which runs its own fade after the shutter.
    const animation = notice.getAnimations({ subtree: true }).find(item => item.animationName === name);
    // A change to reduced motion can cancel either part of the transition.
    return animation?.finished.catch(() => {});
  }

  async function unlock(confirmed = false) {
    if (!locked && (initialized || content.inert)) return;
    window.clearInterval(checkTimer);
    backdropRepair.remove();
    locked = false;
    const current = ++transition;
    const animate = confirmed && notice.open && !reduced.matches && notice.getAnimations;
    if (animate) {
      // Fetch the local scripts during the shutter, but don't execute them yet.
      if (!initialized) {
        const sources = [...template.content.querySelectorAll('script[src]')].map(script => script.src);
        for (const href of [...sources, siteScript]) {
          const hint = document.createElement('link');
          hint.rel = 'preload';
          hint.as = 'script';
          hint.href = href;
          document.head.append(hint);
        }
      }
      content.inert = true;
      notice.classList.add('is-closing');
      await waitForAnimation('notice-shutter');
      if (current !== transition) return;
    }

    // Keep the preview still during the shutter. Mount under a fully blurred backdrop.
    mountPortfolio();
    if (animate && !reduced.matches) {
      // Allow the newly mounted controls to take their final size before fading.
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      if (current !== transition) return;
      notice.classList.add('is-revealing');
      await waitForAnimation('clear-backdrop');
      if (current !== transition) return;
    }
    if (confirmed) {
      notice.dispatchEvent(new CustomEvent('portfolio:privacy-choice', {
        detail: { granted: includeAnalytics }
      }));
    }
    if (notice.open) notice.close();
    notice.classList.remove('is-closing', 'is-revealing');
    content.inert = false;
    main.inert = false;
  }

  function sync() {
    if (hasAcknowledgement()) unlock();
    else lock();
  }

  notice.removeAttribute('open');
  notice.removeAttribute('data-pending');
  actions.hidden = false;
  toggle.hidden = false;
  toggle.addEventListener('click', () => setScope(!includeAnalytics));
  confirmation.addEventListener('change', () => { enter.disabled = !confirmation.checked; });
  notice.addEventListener('cancel', event => event.preventDefault());
  actions.querySelector('[data-exit]').addEventListener('click', event => {
    if (locked) location.replace(event.currentTarget.dataset.exit);
  });
  enter.addEventListener('click', () => {
    if (!locked || !confirmation.checked) return;
    pageAccepted = true;
    // Persist the choice even if the analytics module is delayed or blocked.
    try {
      localStorage.setItem(analyticsKey, includeAnalytics ? 'granted' : 'denied');
      if (navigator.cookieEnabled) localStorage.setItem(key, 'accepted');
    } catch { /* Current page only. */ }
    unlock(true);
  });
  window.addEventListener('storage', event => {
    if (event.key === analyticsKey || event.key === null) {
      if (locked) restoreScope();
      else if (event.newValue !== 'granted') includeAnalytics = false;
    }
    if (event.key === key || event.key === null) {
      pageAccepted = false;
      sync();
    }
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted && locked) restoreScope();
    sync();
  });
  sync();
})();
