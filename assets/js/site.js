let lastScrollY = Math.max(0, window.scrollY);
let lastDirection = 0;
let directionStartY = lastScrollY;
let headerHidden = false;
let backToTopVisible = false;
let startupScrollPending = true;
let startupRequiresUserScroll = Boolean(window.location.hash);
let startupScrollTimer = 0;
const backToTop = document.querySelector('.back-to-top');
const homeGuide = document.querySelector('.home-page .guide');
backToTop.tabIndex = -1;
function setReturnVisibility(visible) {
  if (visible === backToTopVisible) return;
  backToTopVisible = visible;
  backToTop.classList.toggle('is-visible', visible);
  backToTop.tabIndex = visible ? 0 : -1;
}
function refreshHomeReturn() {
  // Keep the route back to the conversation available on deep links and reverse scrolling.
  setReturnVisibility(homeGuide.isConnected && homeGuide.getBoundingClientRect().bottom < 60);
}
if (homeGuide) {
  new ResizeObserver(refreshHomeReturn).observe(homeGuide.closest('main'));
  window.addEventListener('resize', refreshHomeReturn);
  window.addEventListener('pageshow', refreshHomeReturn);
}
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

// Keep the full list in normal page flow. Small screens start with two entries.
const experienceTrack = document.getElementById('experience-track');
const experienceMore = document.querySelector('.experience-more');
if (experienceTrack && experienceMore && experienceTrack.children.length > 2) {
  const narrow = matchMedia('(max-width: 760px)');
  const remaining = [...experienceTrack.children].slice(2);
  function syncExperience(change) {
    experienceMore.hidden = !narrow.matches;
    if (change?.matches && remaining.some(job => job.contains(document.activeElement))) {
      experienceMore.setAttribute('aria-expanded', 'true');
    }
    const collapsed = narrow.matches && experienceMore.getAttribute('aria-expanded') === 'false';
    for (const job of remaining) job.hidden = collapsed;
  }
  experienceMore.addEventListener('click', event => {
    const expand = experienceMore.getAttribute('aria-expanded') === 'false';
    experienceMore.setAttribute('aria-expanded', String(expand));
    syncExperience();
    if (expand && event.detail === 0) {
      // The toggle follows the list, so keyboard users would otherwise skip the new jobs.
      const firstNewJob = remaining[0];
      firstNewJob.tabIndex = -1;
      firstNewJob.focus({ preventScroll: true });
      firstNewJob.addEventListener('blur', () => firstNewJob.removeAttribute('tabindex'), { once: true });
      firstNewJob.scrollIntoView({ block: 'nearest' });
    } else if (!expand && experienceMore.getBoundingClientRect().top < 70) {
      experienceMore.scrollIntoView({ block: 'center', behavior: 'instant' });
    }
  });
  narrow.addEventListener('change', syncExperience);
  syncExperience();
}

const languageScrollKey = 'veltoweb-language-scroll';
const pageHeadings = () => [...document.querySelectorAll('main h1, main h2:not(#desk-title)')]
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
function restorePagePosition() {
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
}
if (document.readyState === 'complete') restorePagePosition();
else window.addEventListener('load', restorePagePosition, { once: true });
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
  if (homeGuide) refreshHomeReturn();
  if (startupScrollPending) {
    showHeaderAtCurrentScroll();
    if (startupRequiresUserScroll) scheduleStartupFallback();
    else settleStartupScroll();
    return;
  }
  const scrollY = Math.max(0, window.scrollY);
  const scrollDelta = scrollY - lastScrollY;
  if (!homeGuide) {
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    if (scrollDelta < 0 || scrollY <= maxScroll * .4) setReturnVisibility(false);
    else if (scrollDelta > 0) setReturnVisibility(true);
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

// Overlap short wheel steps so consecutive clicks build speed without restarting the easing.
(() => {
  const enabled = matchMedia('(any-pointer: fine) and (prefers-reduced-motion: no-preference)');
  const signalStep = 40; // Base step on vertical segments. The guide scales each crossing.
  const steps = [];
  let frame = 0;
  let position = 0;
  let lastWheelTime = -Infinity;
  let nativeGesture = false;

  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
    steps.length = 0;
  }

  function move(now) {
    if (Math.abs(window.scrollY - position) > 1) return stop();
    const signal = steps[0].signal;
    if (signal && (signal.hidden || !signal.isConnected)) return stop();
    let advance = 0;
    for (const step of steps) {
      const t = Math.min(1, Math.max(0, (now - step.start) / step.duration));
      const progress = signal ? t * t * (3 - 2 * t) : 1 - (1 - t) ** 2;
      advance += step.distance * (progress - step.progress);
      step.progress = progress;
    }
    while (steps[0]?.progress === 1) steps.shift();
    if (signal) {
      // The guide accepts distance along the curve and positions the page.
      signal.dispatchEvent(new CustomEvent('signal:advance', { detail: advance }));
      position = window.scrollY;
    } else {
      position += advance;
      window.scrollTo({ top: position, behavior: 'instant' });
    }
    frame = steps.length ? requestAnimationFrame(move) : 0;
  }

  function wheel(event) {
    const mode = event.deltaMode;
    const delta = event.deltaY;
    const signal = homeGuide?.closest('.has-signal')?.querySelector('.scroll-signal');
    // Choose once per burst. Trackpad deltas grow and shrink during a single swipe.
    if (event.timeStamp - lastWheelTime > 180) {
      nativeGesture = mode === 0 && (Math.abs(delta) < 50 || !Number.isInteger(delta));
    }
    lastWheelTime = event.timeStamp;
    if (!event.cancelable || event.defaultPrevented || event.ctrlKey || event.metaKey ||
        event.shiftKey || event.altKey || !delta || mode === 2 ||
        (signal ? Math.abs(event.deltaX) >= Math.abs(delta) : event.deltaX || nativeGesture) ||
        event.target.closest?.('dialog, textarea, select, [contenteditable]') ||
        event.target.matches?.(signal ? 'input:focus:not([type=text], [type=password])' : 'input') ||
        document.querySelector('dialog[open]')) return stop();
    event.preventDefault();
    if (steps.length && (steps[0].distance * delta < 0 || signal !== steps[0].signal)) stop();
    // Keep fine input proportional and cap accelerated events at one notch.
    const fraction = Math.min(1, Math.abs(delta) / (mode === 1 ? 3 : 80));
    const distance = signal ? Math.sign(delta) * fraction * signalStep
      : delta * (mode === 1 ? 16 : 1);
    // Keep the 90–306 ms easing independent of the chosen travel distance.
    const duration = signal ? 90 + 216 * fraction : 240;
    steps.push({ start: performance.now(), distance, duration, signal, progress: 0 });
    if (!frame) {
      position = window.scrollY;
      frame = requestAnimationFrame(move);
    }
  }

  function configure() {
    stop();
    if (enabled.matches) window.addEventListener('wheel', wheel, { passive: false });
    else window.removeEventListener('wheel', wheel);
  }
  enabled.addEventListener('change', configure);
  configure();
  for (const type of ['pointerdown', 'keydown', 'hashchange', 'resize', 'blur', 'pagehide']) {
    window.addEventListener(type, stop, { passive: true });
  }
})();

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
  if (!homeGuide) setReturnVisibility(false);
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
