(() => {
  const gallery = document.querySelector('[data-gallery]');
  if (!gallery) return;

  const locked = gallery.querySelector('[data-locked]');
  const opened = gallery.querySelector('[data-opened]');
  const list = gallery.querySelector('[data-projects]');
  const codePanel = gallery.querySelector('.gallery-code');
  const codeToggle = codePanel.querySelector('.gallery-code-toggle');
  const form = codePanel.querySelector('form');
  const input = form.querySelector('input');
  const submit = form.querySelector('button');
  const message = gallery.querySelector('#gallery-message');
  const copy = gallery.dataset;
  const catalogUrl = new URL(copy.catalog, location.href);
  const storageKey = 'veltoweb.gallery.session.v1';
  const mediaUrls = new Set();
  let requests = new AbortController();
  let catalogKey;

  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function storeCode(value) {
    try {
      if (value) sessionStorage.setItem(storageKey, value);
      else sessionStorage.removeItem(storageKey);
    } catch { /* The current page also works without session storage. */ }
  }

  function reset() {
    requests.abort();
    requests = new AbortController();
    catalogKey = null;
    list.querySelectorAll('video').forEach(video => {
      video.pause();
      video.removeAttribute('src');
      video.load();
    });
    list.replaceChildren();
    mediaUrls.forEach(url => URL.revokeObjectURL(url));
    mediaUrls.clear();
    locked.hidden = false;
    opened.hidden = true;
    opened.classList.remove('just-unlocked');
    form.reset();
    submit.disabled = false;
    input.removeAttribute('aria-invalid');
    message.textContent = '';
  }

  async function decrypt(url, key, signal) {
    const response = await fetch(url, { signal, credentials: 'omit', referrerPolicy: 'no-referrer' });
    if (!response.ok) throw new Error('download');
    const packet = new Uint8Array(await response.arrayBuffer());
    if (packet.length < 28) throw new Error('download');
    return crypto.subtle.decrypt({ name: 'AES-GCM', iv: packet.subarray(0, 12) }, key, packet.subarray(12));
  }

  function videoButton(project) {
    const button = element('button', copy.media, 'button button-secondary');
    button.type = 'button';
    button.addEventListener('click', async () => {
      button.disabled = true;
      button.textContent = copy.mediaLoading;
      message.textContent = '';
      const signal = requests.signal;
      try {
        const bytes = await decrypt(new URL(project.video, catalogUrl), catalogKey, signal);
        if (signal.aborted) return;
        const video = element('video');
        const url = URL.createObjectURL(new Blob([bytes], { type: 'video/mp4' }));
        mediaUrls.add(url);
        video.controls = true;
        video.playsInline = true;
        video.poster = project.poster;
        video.setAttribute('aria-label', project.title);
        video.src = url;
        button.replaceWith(video);
        video.focus();
      } catch {
        if (signal.aborted) return;
        message.textContent = copy.failed;
        button.disabled = false;
        button.textContent = copy.media;
      }
    });
    return button;
  }

  function projectAlbum(project) {
    const album = element('div', '', 'project-album');
    const stage = element('img', '', 'album-stage');
    const controls = element('div', '', 'album-thumbnails');
    controls.setAttribute('role', 'group');
    controls.setAttribute('aria-label', copy.album);
    const images = [project.poster, ...(project.images || [])];
    images.forEach((source, index) => {
      const label = project.title + ' · ' + (index + 1) + ' / ' + images.length;
      const button = element('button');
      button.type = 'button';
      button.setAttribute('aria-label', label);
      button.setAttribute('aria-pressed', String(index === 0));
      const thumbnail = element('img');
      thumbnail.src = source;
      thumbnail.alt = '';
      button.append(thumbnail);
      function select() {
        stage.src = source;
        stage.alt = label;
        for (const item of controls.children) item.setAttribute('aria-pressed', String(item === button));
      }
      button.addEventListener('click', select);
      controls.append(button);
      if (index === 0) select();
    });
    album.append(stage, controls);
    return album;
  }

  function projectCard(project) {
    const card = element('details', '', 'gallery-project');
    const heading = element('summary');
    heading.append(element('strong', project.title), element('span', project.category));
    const body = element('div', '', 'gallery-project-body');
    if (project.poster) body.append(projectAlbum(project));
    body.append(element('h4', project.lead), element('p', project.description));
    card.addEventListener('toggle', () => {
      if (!card.open) body.querySelector('video')?.pause();
    });
    if (project.role) body.append(element('p', project.role));
    if (project.video) body.append(videoButton(project));
    if (project.statusText) body.append(element('h4', project.status), element('p', project.statusText));
    for (const section of project.sections) {
      const lines = element('ul');
      for (const line of section.lines) lines.append(element('li', line));
      body.append(element('h4', section.title), lines);
    }
    card.append(heading, body);
    return card;
  }

  async function unlock(code, manual) {
    const signal = requests.signal;
    submit.disabled = true;
    input.removeAttribute('aria-invalid');
    message.textContent = copy.loading;
    try {
      if (!/^[\w-]{43}$/.test(code)) throw new Error('code');
      const binary = atob(code.replace(/-/g, '+').replace(/_/g, '/') + '=');
      if (btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').slice(0, 43) !== code) throw new Error('code');
      const raw = Uint8Array.from(binary, char => char.charCodeAt(0));
      const key = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']);
      const data = await decrypt(catalogUrl, key, signal);
      if (signal.aborted) return;
      const projects = JSON.parse(new TextDecoder().decode(data));
      list.replaceChildren(...projects.map(projectCard));
      catalogKey = key;
      storeCode(code);
      form.reset();
      locked.hidden = true;
      opened.hidden = false;
      message.textContent = '';
      if (manual) {
        opened.classList.add('just-unlocked');
        opened.querySelector('h3').focus();
        gallery.dispatchEvent(new Event('portfolio:gallery-opened', { bubbles: true }));
      }
    } catch (error) {
      if (signal.aborted) return;
      const invalid = error.message === 'code' || error.name === 'OperationError';
      if (invalid) {
        storeCode(null);
        input.setAttribute('aria-invalid', 'true');
        if (manual) input.focus();
      }
      message.textContent = invalid ? copy.invalid : copy.failed;
      if (manual) gallery.dispatchEvent(new Event(invalid ? 'portfolio:code-rejected' : 'portfolio:gallery-error', { bubbles: true }));
    } finally {
      if (!signal.aborted) submit.disabled = false;
    }
  }

  function restore() {
    try {
      const code = sessionStorage.getItem(storageKey);
      if (code) unlock(code, false);
    } catch { /* Session storage is optional. */ }
  }

  const moreToggle = gallery.querySelector('.gallery-more');
  if (moreToggle) {
    const extra = gallery.querySelector('#gallery-extra');
    const mobile = matchMedia('(max-width: 760px)');
    const firstRow = gallery.querySelector('.gallery-track > .gallery-previews');
    const remaining = extra.querySelector('.gallery-previews');
    const third = firstRow.children[2];
    function arrangeCards() {
      if (mobile.matches) remaining.prepend(third);
      else firstRow.append(third);
    }
    function syncDisclosure() {
      extra.inert = moreToggle.getAttribute('aria-expanded') !== 'true';
    }
    arrangeCards();
    syncDisclosure();
    mobile.addEventListener('change', arrangeCards);
    function syncShutter(event) {
      if (event.target !== extra || event.propertyName !== 'grid-template-rows') return;
      extra.classList.toggle('shutter-moving', event.type === 'transitionrun');
    }
    extra.addEventListener('transitionrun', syncShutter);
    extra.addEventListener('transitionend', syncShutter);
    extra.addEventListener('transitioncancel', syncShutter);
    moreToggle.hidden = false;
    // Keep the control in reach when seven mobile cards retract above it.
    let collapseAnchor = 0;
    new ResizeObserver(() => {
      if (!collapseAnchor) return;
      const top = moreToggle.getBoundingClientRect().top;
      if (top < collapseAnchor) window.scrollBy({top: top - collapseAnchor, behavior:'instant'});
      if (!extra.offsetHeight) collapseAnchor = 0;
    }).observe(extra);
    moreToggle.addEventListener('click', () => {
      collapseAnchor = mobile.matches && !extra.inert
        ? Math.max(0, Math.min(moreToggle.getBoundingClientRect().top, innerHeight * .55)) : 0;
      moreToggle.setAttribute('aria-expanded', String(moreToggle.getAttribute('aria-expanded') !== 'true'));
      syncDisclosure();
    });
  }

  if (!window.crypto?.subtle) {
    message.textContent = copy.unsupported;
    return;
  }
  codePanel.hidden = false;
  function showForm(show) {
    form.hidden = !show;
    codeToggle.setAttribute('aria-expanded', String(show));
    if (show) input.focus();
    else {
      message.textContent = '';
      codeToggle.focus();
    }
  }
  codeToggle.addEventListener('click', () => showForm(form.hidden));
  form.addEventListener('keydown', event => {
    if (event.key === 'Escape') showForm(false);
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!submit.disabled) unlock(input.value.trim(), true);
  });
  gallery.querySelector('[data-lock]').addEventListener('click', () => {
    storeCode(null);
    reset();
    showForm(false);
  });
  window.addEventListener('pagehide', reset);
  window.addEventListener('pageshow', event => { if (event.persisted) restore(); });
  restore();
})();
