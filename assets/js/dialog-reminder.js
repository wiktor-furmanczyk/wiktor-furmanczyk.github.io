// Only the currently open dialog needs a reminder timer.
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const controls = 'button, a, label, input, textarea';
  const dialogs = 'dialog:is(.privacy-notice, .sms-dialog)[open]';
  let active;
  let timer;
  let tilt;

  function defer() {
    clearTimeout(timer);
    tilt?.cancel();
    if (active?.open && !reduced.matches && !document.hidden) {
      timer = setTimeout(remind, 6000 + Math.random() * 4000);
    }
  }

  function remind() {
    if (!active?.open || active.classList.contains('is-closing')) return;
    defer();
    if (reduced.matches || document.hidden ||
        active.querySelector(':is(button, a, label, input):is(:hover, :focus-visible), textarea:focus')) return;
    tilt = active.animate([
      { rotate: '0deg' }, { rotate: '-.55deg' }, { rotate: '.45deg' },
      { rotate: '-.15deg' }, { rotate: '0deg' }
    ], { duration: 900, easing: 'ease-in-out' });
  }

  function overControl(event) {
    if (event.target.closest(controls)) defer();
  }

  function watch(dialog) {
    if (!dialog?.animate) return;
    if (active !== dialog) {
      active = dialog;
      dialog.addEventListener('pointerdown', defer);
      dialog.addEventListener('pointerover', overControl);
      dialog.addEventListener('input', defer);
      dialog.addEventListener('cancel', defer);
      dialog.addEventListener('close', () => {
        if (active !== dialog || dialog.open) return;
        active = null;
        defer();
      }, { once: true });
    }
    defer();
  }

  // showModal focuses a child, but the privacy notice may already be open.
  watch(document.querySelector(dialogs));
  document.addEventListener('focusin', event => watch(event.target.closest(dialogs)));
  reduced.addEventListener('change', defer);
  document.addEventListener('visibilitychange', defer);
})();
