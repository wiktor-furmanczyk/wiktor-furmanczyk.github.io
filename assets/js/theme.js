(() => {
  const key = 'veltoweb.theme';
  const system = window.matchMedia('(prefers-color-scheme: light)');
  const chromeColor = document.querySelector('meta[name="theme-color"]');
  let choice;
  let button;

  function readChoice() {
    try { return localStorage.getItem(key); } catch { return null; }
  }

  function apply() {
    const light = choice === 'light' || (choice !== 'dark' && system.matches);
    document.documentElement.dataset.theme = light ? 'light' : 'dark';
    chromeColor.content = light ? '#edf5ff' : '#111512';
    if (button) {
      const label = light ? button.dataset.darkLabel : button.dataset.lightLabel;
      button.setAttribute('aria-label', label);
      button.title = label;
    }
  }

  choice = readChoice();
  apply();
  system.addEventListener('change', apply);
  window.addEventListener('storage', event => {
    if (event.key === key || event.key === null) {
      choice = readChoice();
      apply();
    }
  });
  document.addEventListener('DOMContentLoaded', () => {
    button = document.querySelector('.theme-toggle');
    apply();
    button.hidden = false;
    button.addEventListener('click', () => {
      choice = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
      try { localStorage.setItem(key, choice); } catch { /* Keep the choice for this page. */ }
      apply();
    });
  });
})();
