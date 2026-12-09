let lastScrollY = Math.max(0, window.scrollY);
let lastDirection = 0;
let directionStartY = lastScrollY;
let headerHidden = false;
let backToTopVisible = false;
let startupScrollPending = true;
let startupRequiresUserScroll = Boolean(window.location.hash);
let startupScrollTimer = 0;
const backToTop = document.querySelector('.back-to-top');
function showHeaderAtCurrentScroll() {
  lastScrollY = Math.max(0, window.scrollY);
  directionStartY = lastScrollY;
  lastDirection = 0;
  headerHidden = false;
  document.body.classList.remove('header-hidden');
}
function settleStartupScroll() {
  clearTimeout(startupScrollTimer);
  startupScrollTimer = setTimeout(() => {
    showHeaderAtCurrentScroll();
    startupScrollPending = false;
  }, 300);
}
function releaseStartupScroll() {
  if (!startupScrollPending) return;
  clearTimeout(startupScrollTimer);
  showHeaderAtCurrentScroll();
  startupScrollPending = false;
}
function scheduleStartupFallback() {
  clearTimeout(startupScrollTimer);
  startupScrollTimer = setTimeout(releaseStartupScroll, 3000);
}
const languageScrollKey = 'veltoweb-language-scroll';
const pageHeadings = () => [...document.querySelectorAll('main h1, main h2')]
  .filter((heading) => heading.getClientRects().length && !heading.closest('[hidden]'));
document.querySelectorAll('.language-switch').forEach((link) => {
  link.addEventListener('click', () => {
    const destination = new URL(link.href, window.location.href);
    if (destination.pathname === window.location.pathname) return;
    const headings = pageHeadings();
    const currentHeading = [...headings].reverse().find((heading) => heading.getBoundingClientRect().top <= 120);
    const index = currentHeading ? headings.indexOf(currentHeading) : 0;
    const offset = currentHeading ? window.scrollY - (currentHeading.getBoundingClientRect().top + window.scrollY) : 0;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    try {
      sessionStorage.setItem(languageScrollKey, JSON.stringify({ path: destination.pathname, index, offset, ratio: window.scrollY / maxScroll }));
    } catch (_) { /* Navigation still works if storage is unavailable. */ }
    if (document.querySelector('.roadmap-tabs') && (window.location.hash === '#roadmap' || window.location.hash === '#changelog')) {
      destination.hash = window.location.hash;
      link.href = destination.href;
    }
  });
});
window.addEventListener('load', () => {
  startupScrollPending = true;
  showHeaderAtCurrentScroll();
  let saved;
  try {
    saved = JSON.parse(sessionStorage.getItem(languageScrollKey));
    sessionStorage.removeItem(languageScrollKey);
  } catch (_) { saved = null; }
  if (saved && saved.path === window.location.pathname) {
    startupRequiresUserScroll = true;
    const headings = pageHeadings();
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    const heading = headings[saved.index];
    const position = heading ? heading.getBoundingClientRect().top + window.scrollY + saved.offset : maxScroll * saved.ratio;
    const previousScrollBehavior = document.documentElement.style.scrollBehavior;
    document.documentElement.style.scrollBehavior = 'auto';
    window.scrollTo(0, Math.max(0, Math.min(maxScroll, position)));
    requestAnimationFrame(() => { document.documentElement.style.scrollBehavior = previousScrollBehavior; });
  }
  // Anchor jumps can continue after load; keep the header visible until the next user scroll.
  if (startupRequiresUserScroll) scheduleStartupFallback();
  else settleStartupScroll();
});
window.addEventListener('pageshow', (event) => {
  if (event.persisted) showHeaderAtCurrentScroll();
});
const roadmapTabs = [...document.querySelectorAll('.roadmap-tab')];
const roadmapLayout = document.querySelector('.roadmap-layout');
function updateRoadmapTabs() {
  if (!roadmapTabs.length || !roadmapLayout) return;
  const hash = window.location.hash;
  const changelogActive = hash === '#changelog' || hash.startsWith('#zmiany-') || hash.startsWith('#changes-');
  const roadmapSection = document.getElementById('roadmap');
  const changelogSection = document.getElementById('changelog');
  const changelogPeriods = roadmapLayout.querySelector('.roadmap-periods');
  roadmapSection.hidden = changelogActive;
  changelogSection.hidden = !changelogActive;
  changelogPeriods.hidden = !changelogActive;
  roadmapLayout.classList.toggle('is-roadmap', !changelogActive);
  roadmapLayout.classList.toggle('is-changelog', changelogActive);
  roadmapTabs.forEach((tab) => {
    const active = changelogActive ? tab.hash === '#changelog' : tab.hash === '#roadmap';
    tab.classList.toggle('is-active', active);
    if (active) tab.setAttribute('aria-current', 'location');
    else tab.removeAttribute('aria-current');
  });
}
function updateHeaderVisibility() {
  if (startupScrollPending) {
    showHeaderAtCurrentScroll();
    if (startupRequiresUserScroll) scheduleStartupFallback();
    else settleStartupScroll();
    return;
  }
  const scrollY = Math.max(0, window.scrollY);
  const scrollDelta = scrollY - lastScrollY;
  const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  if (scrollDelta < 0 || scrollY <= maxScroll * .4) {
    backToTopVisible = false;
  } else if (scrollDelta > 0 && scrollY > maxScroll * .4) {
    backToTopVisible = true;
  }
  if (scrollY <= 12) {
    if (headerHidden) {
      document.body.classList.remove('header-hidden');
      headerHidden = false;
    }
    directionStartY = scrollY;
    lastDirection = 0;
  } else {
    const delta = scrollY - lastScrollY;
    if (Math.abs(delta) >= 1) {
      const direction = Math.sign(delta);
      if (direction !== lastDirection) directionStartY = lastScrollY;
      if (Math.abs(scrollY - directionStartY) >= 8 && headerHidden !== (direction > 0)) {
        headerHidden = direction > 0;
        document.body.classList.toggle('header-hidden', headerHidden);
      }
      lastDirection = direction;
    }
  }
  if (scrollY <= 12 || Math.abs(scrollY - lastScrollY) >= 1) lastScrollY = scrollY;
  backToTop.classList.toggle('is-visible', backToTopVisible);
}
let scrollFrame = 0;
window.addEventListener('scroll', () => {
  if (scrollFrame) return;
  scrollFrame = requestAnimationFrame(() => {
    scrollFrame = 0;
    updateHeaderVisibility();
  });
}, { passive: true });
window.addEventListener('wheel', releaseStartupScroll, { passive: true });
window.addEventListener('touchstart', releaseStartupScroll, { passive: true });
window.addEventListener('keydown', (event) => {
  if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' '].includes(event.key)) releaseStartupScroll();
});
document.querySelector('.site-header').addEventListener('focusin', () => {
  headerHidden = false;
  document.body.classList.remove('header-hidden');
});
backToTop.addEventListener('click', (event) => {
  event.preventDefault();
  backToTopVisible = false;
  backToTop.classList.remove('is-visible');
  backToTop.blur();
  window.scrollTo({
    top: 0,
    behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
  });
});
window.addEventListener('hashchange', () => {
  startupScrollPending = true;
  startupRequiresUserScroll = true;
  showHeaderAtCurrentScroll();
  scheduleStartupFallback();
  updateRoadmapTabs();
});
updateRoadmapTabs();
updateHeaderVisibility();

const projectGrid = document.querySelector('.home-page .project-grid');
const projectDots = [...document.querySelectorAll('.project-carousel-nav [data-project-slide]')];
if (projectGrid && projectDots.length) {
  const cards = [...projectGrid.querySelectorAll('.project-card')];
  const cardPositions = () => cards.map(card => card.offsetLeft - cards[0].offsetLeft);
  const updateProjectDots = () => {
    const positions = cardPositions();
    const active = positions.reduce((best, position, index) =>
      Math.abs(position - projectGrid.scrollLeft) < Math.abs(positions[best] - projectGrid.scrollLeft) ? index : best, 0);
    projectDots.forEach((dot, index) => dot.setAttribute('aria-pressed', String(index === active)));
  };
  projectDots.forEach((dot, index) => dot.addEventListener('click', () => {
    projectGrid.scrollTo({
      left: cardPositions()[index],
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
    });
  }));
  let projectScrollFrame = 0;
  projectGrid.addEventListener('scroll', () => {
    if (projectScrollFrame) return;
    projectScrollFrame = requestAnimationFrame(() => {
      projectScrollFrame = 0;
      updateProjectDots();
    });
  }, { passive: true });
  window.addEventListener('resize', updateProjectDots);
  updateProjectDots();
}

document.querySelectorAll('[data-track-controls]').forEach(controls => {
  const track = document.getElementById(controls.dataset.trackControls);
  const cards = [...track.querySelectorAll('li')];
  if (cards.length < 2) return;
  const [previous, next] = controls.querySelectorAll('button');
  const position = controls.querySelector('.track-position');
  const mobile = matchMedia('(max-width: 760px)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let active = 0;
  function offset(card) {
    return card.getBoundingClientRect().top - track.getBoundingClientRect().top + track.scrollTop;
  }
  function update() {
    if (!mobile.matches || !track.clientHeight) return;
    active = cards.reduce((nearest, card, index) =>
      Math.abs(offset(card) - track.scrollTop) < Math.abs(offset(cards[nearest]) - track.scrollTop) ? index : nearest, 0);
    position.textContent = (active + 1) + ' / ' + cards.length;
    previous.disabled = active === 0;
    next.disabled = active === cards.length - 1;
  }
  function fit() {
    controls.hidden = !mobile.matches;
    if (mobile.matches) {
      track.tabIndex = 0;
      if (track.classList.contains('gallery-track')) {
        const height = [...track.querySelectorAll('ul')].reduce((sum, list) => sum + list.offsetHeight, 0);
        track.style.setProperty('--expanded-size', height + 'px');
      }
      track.style.setProperty('--track-tail', Math.max(0, track.clientHeight - cards[cards.length - 1].offsetHeight) + 'px');
      update();
    } else {
      track.removeAttribute('tabindex');
      track.style.removeProperty('--track-tail');
    }
  }
  controls.addEventListener('click', event => {
    const button = event.target.closest('[data-step]');
    if (!button) return;
    const target = cards[active + Number(button.dataset.step)];
    if (target) track.scrollTo({top: offset(target), behavior: reduced.matches ? 'instant' : 'smooth'});
  });
  track.addEventListener('scroll', update, {passive:true});
  mobile.addEventListener('change', fit);
  const observer = new ResizeObserver(fit);
  observer.observe(track);
  observer.observe(cards[cards.length - 1]);
  fit();
});
