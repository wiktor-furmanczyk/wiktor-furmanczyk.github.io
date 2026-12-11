(() => {
  const dialog = document.querySelector('.sms-dialog');
  if (!dialog || typeof dialog.showModal !== 'function') return;
  const opener = document.querySelector('[data-request-code]');
  const intro = dialog.querySelector('textarea');
  const body = dialog.querySelector('.sms-body');
  const number = opener.href;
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
  }
  opener.addEventListener('click', event => { event.preventDefault(); open(); });
  dialog.querySelector('.sms-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => opener.focus({preventScroll:true}));
  intro.addEventListener('input', refresh);
  dialog.querySelector('form').addEventListener('submit', event => {
    event.preventDefault();
    if (!valid()) return;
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
