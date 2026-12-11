(() => {
  const notice = document.querySelector('.privacy-notice');
  const main = document.querySelector('main');
  const template = main.querySelector('#portfolio-content');
  const preview = main.querySelector('.privacy-preview');
  const siteScript = document.currentScript.dataset.siteScript;
  const key = 'veltoweb.privacyAcknowledgement.v1';
  const accept = notice.querySelector('button');
  const backdropRepair = document.createElement('style');
  backdropRepair.textContent = 'dialog.privacy-notice:modal::backdrop { -webkit-backdrop-filter: blur(9px) !important; backdrop-filter: blur(9px) !important; }';
  let content = template.content;
  let initialized = false;
  let locked = false;
  let checkTimer;
  let pageAccepted = false;
  template.remove();

  function hasAcknowledgement() {
    if (pageAccepted) return true;
    try { return navigator.cookieEnabled && localStorage.getItem(key) === 'accepted'; }
    catch { return false; }
  }

  function restoreGate() {
    if (!main.isConnected) document.body.insertBefore(main, document.querySelector('.site-footer'));
    if (preview.parentNode !== main) main.replaceChildren(preview);
    if (preview.className !== 'privacy-preview') preview.className = 'privacy-preview';
    if (getComputedStyle(preview).filter !== 'blur(14px)') {
      preview.style.setProperty('filter', 'blur(14px)', 'important');
    }
    if (!notice.isConnected) document.body.insertBefore(notice, main);
    if (notice.className !== 'privacy-notice') notice.className = 'privacy-notice';
    if (notice.hidden) notice.hidden = false;
    if (notice.hasAttribute('style')) notice.removeAttribute('style');
    if (!notice.matches(':modal')) {
      if (notice.open) notice.close();
      notice.showModal();
    }
    if (getComputedStyle(notice, '::backdrop').backdropFilter !== 'blur(9px)' && !backdropRepair.isConnected) {
      document.head.append(backdropRepair);
    }
  }

  function lock() {
    if (!locked) {
      if (initialized) {
        main.querySelectorAll('dialog[open]').forEach(dialog => dialog.close());
        content = document.createDocumentFragment();
        while (main.firstChild) content.append(main.firstChild);
      }
      locked = true;
      checkTimer = window.setInterval(sync, 500);
    }
    restoreGate();
  }

  function unlock() {
    if (!locked && initialized) return;
    window.clearInterval(checkTimer);
    backdropRepair.remove();
    locked = false;
    if (notice.open) notice.close();
    main.replaceChildren(initialized ? content : document.importNode(content, true));
    if (!initialized) {
      initialized = true;
      content = null;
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
  notice.addEventListener('cancel', event => event.preventDefault());
  accept.addEventListener('click', () => {
    pageAccepted = true;
    try { if (navigator.cookieEnabled) localStorage.setItem(key, 'accepted'); } catch { /* Current page only. */ }
    unlock();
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
