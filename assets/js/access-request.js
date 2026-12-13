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
    if (reduced.matches || !dialog.animate || !window.CSS?.registerProperty) return;
    sweep = dialog.animate([
      { '--sms-edge': '100%', '--sms-light': 0 },
      { offset: .04, '--sms-light': 1 },
      { offset: .94, '--sms-light': 1 },
      { '--sms-edge': '0%', '--sms-light': 0 }
    ], { duration: 760, easing: 'cubic-bezier(.36,.06,.58,.98)', fill: 'backwards' });
  }
  function dismiss() {
    if (!sweep || reduced.matches) return dialog.close();
    if (dialog.classList.contains('is-closing')) return;
    dialog.classList.add('is-closing');
    sweep.reverse();
    sweep.onfinish = () => dialog.close();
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
    dialog.querySelector('h2').focus({preventScroll:true});
    reveal();
  }
  opener.addEventListener('click', event => { event.preventDefault(); open(); });
  dialog.querySelector('.sms-close').addEventListener('click', dismiss);
  dialog.addEventListener('cancel', event => { event.preventDefault(); dismiss(); });
  dialog.addEventListener('close', () => {
    sweep?.cancel();
    sweep = null;
    dialog.classList.remove('is-closing');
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
