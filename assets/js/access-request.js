(() => {
  const dialog = document.querySelector('.sms-dialog');
  if (!dialog || typeof dialog.showModal !== 'function') return;
  const opener = document.querySelector('[data-request-code]');
  const intro = dialog.querySelector('textarea');
  const body = dialog.querySelector('.sms-body');
  const number = opener.href;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let sweep;

  function reveal() {
    if (reduced.matches || !dialog.getAnimations || !window.CSS?.registerProperty) return;
    dialog.classList.add('sweeping');
    sweep = dialog.getAnimations().find(animation => animation.animationName === 'dialog-sweep');
  }
  function dismiss() {
    if (!sweep || reduced.matches) return dialog.close();
    if (dialog.classList.contains('is-closing')) return;
    dialog.classList.add('is-closing');
    sweep.reverse();
    sweep.onfinish = sweep.oncancel = () => dialog.close();
  }
  function refresh() {
    intro.setCustomValidity('');
    body.textContent = [intro.value.trim(), dialog.dataset.ending].filter(Boolean).join('\n\n');
  }
  function valid() {
    intro.setCustomValidity(intro.value.trim() ? '' : intro.labels[0].textContent);
    return intro.reportValidity();
  }
  function open() {
    if (dialog.open) return;
    refresh();
    dialog.showModal();
    dialog.querySelector('.sms-form').scrollTop = 0;
    dialog.querySelector('h2').focus({preventScroll:true});
    reveal();
  }
  opener.addEventListener('click', event => { event.preventDefault(); open(); });
  dialog.querySelector('.sms-close').addEventListener('click', dismiss);
  dialog.addEventListener('cancel', event => { event.preventDefault(); dismiss(); });
  dialog.addEventListener('close', () => {
    sweep?.cancel();
    sweep = null;
    dialog.classList.remove('is-closing', 'sweeping');
    opener.focus({preventScroll:true});
  });
  intro.addEventListener('input', refresh);
  dialog.querySelector('form').addEventListener('submit', event => {
    event.preventDefault();
    if (dialog.classList.contains('is-closing') || !valid()) return;
    dialog.dispatchEvent(new Event('portfolio:sms-handoff', { bubbles: true }));
    const appleMobile = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    location.href = number + (appleMobile ? '&body=' : '?body=') + encodeURIComponent(body.textContent);
  });
  if (location.hash === '#prosba-o-kod') {
    const notice = document.querySelector('.privacy-notice[open]');
    if (notice) notice.addEventListener('close', open, { once: true });
    else open();
  }
})();
