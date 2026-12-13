(() => {
  const notice = document.querySelector('.privacy-notice');
  const main = document.querySelector('main');
  const template = main.querySelector('#portfolio-content');
  const siteScript = document.currentScript.dataset.siteScript;
  const key = 'veltoweb.privacyAcknowledgement.v3';
  const accept = notice.querySelector('button');
  const content = notice.querySelector('.notice-content');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const backdropRepair = document.createElement('style');
  backdropRepair.textContent = 'dialog.privacy-notice:modal::backdrop { -webkit-backdrop-filter: blur(6px) !important; backdrop-filter: blur(6px) !important; }';
  let liveContent;
  let initialized = false;
  let locked = false;
  let checkTimer;
  let pageAccepted = false;
  let nextTilt;
  let tilt;
  template.remove();

  function deferTilt() {
    tilt?.cancel();
    nextTilt = performance.now() + 6000 + Math.random() * 4000;
  }

  function remindIfIdle() {
    if (performance.now() < nextTilt) return;
    deferTilt();
    if (reduced.matches || document.hidden || !notice.animate ||
        content.querySelector(':is(button, a, label, input):is(:hover, :focus-visible)')) return;
    tilt = notice.animate([
      { rotate: '0deg' }, { rotate: '-.55deg' }, { rotate: '.45deg' },
      { rotate: '-.15deg' }, { rotate: '0deg' }
    ], { duration: 900, easing: 'ease-in-out' });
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
      content.inert = false;
      deferTilt();
      if (initialized) {
        main.querySelectorAll('dialog[open]').forEach(dialog => dialog.close());
        liveContent = document.createDocumentFragment();
        while (main.firstChild) liveContent.append(main.firstChild);
      }
      renderPreview();
      locked = true;
      checkTimer = window.setInterval(sync, 500);
    }
    restoreGate();
    remindIfIdle();
  }

  function finishUnlock() {
    if (locked) return;
    if (notice.open) notice.close();
    notice.classList.remove('is-closing');
    content.inert = false;
    main.inert = false;
  }

  function unlock(animate = false) {
    if (!locked && initialized) return;
    window.clearInterval(checkTimer);
    tilt?.cancel();
    backdropRepair.remove();
    locked = false;
    // Replace the scrambled preview while the backdrop is still fully blurred.
    main.replaceChildren(liveContent || document.importNode(template.content, true));
    liveContent = null;
    main.classList.remove('privacy-preview');
    main.style.removeProperty('filter');
    if (animate && notice.open && !reduced.matches && notice.getAnimations && window.CSS?.registerProperty) {
      content.inert = true;
      notice.classList.add('is-closing');
    }
    const sweep = notice.getAnimations?.().find(animation => animation.animationName === 'dialog-sweep');
    if (sweep) sweep.finished.then(finishUnlock, finishUnlock);
    else finishUnlock();
    if (!initialized) {
      initialized = true;
      const script = document.createElement('script');
      script.src = siteScript;
      document.head.append(script);
    }
    const target = document.getElementById(location.hash.slice(1));
    if (target) target.scrollIntoView();
  }

  function sync() {
    if (hasAcknowledgement()) unlock();
    else lock();
  }

  notice.removeAttribute('open');
  notice.removeAttribute('data-pending');
  accept.hidden = false;
  content.addEventListener('pointerdown', deferTilt);
  content.addEventListener('focusin', deferTilt);
  content.addEventListener('pointerover', event => {
    if (event.target.closest('button, a, label')) deferTilt();
  });
  reduced.addEventListener('change', deferTilt);
  document.addEventListener('visibilitychange', deferTilt);
  notice.addEventListener('cancel', event => event.preventDefault());
  accept.addEventListener('click', () => {
    pageAccepted = true;
    try { if (navigator.cookieEnabled) localStorage.setItem(key, 'accepted'); } catch { /* Current page only. */ }
    unlock(true);
  });
  window.addEventListener('storage', event => {
    if (event.key === key || event.key === null) {
      pageAccepted = false;
      sync();
    }
  });
  window.addEventListener('pageshow', sync);
  sync();
})();
