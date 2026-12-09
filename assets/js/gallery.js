(() => {
  const gallery = document.querySelector('[data-gallery]');
  if (!gallery) return;

  const entries = Array.from(gallery.querySelectorAll('.gallery-entry'));
  const lockButton = gallery.querySelector('[data-lock]');
  const notice = gallery.querySelector('[data-notice]');
  const copy = gallery.dataset;
  const catalogUrl = new URL(copy.catalog, location.href);
  const storageKey = 'veltoweb.gallery.session.v1';
  const mediaUrls = new Set();
  let requests = new AbortController();
  let catalogKey;
  let busy = false;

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
    gallery.querySelectorAll('video').forEach(video => {
      video.pause();
      video.removeAttribute('src');
      video.load();
    });
    for (const entry of entries) {
      const content = entry.querySelector('[data-content]');
      content.replaceChildren();
      content.hidden = true;
      entry.querySelector('[data-locked]').hidden = false;
      entry.querySelector('.gallery-code').open = false;
      entry.querySelector('form').reset();
      entry.querySelector('input').removeAttribute('aria-invalid');
      entry.querySelector('[type=submit]').disabled = false;
      entry.querySelector('[role=status]').textContent = '';
    }
    mediaUrls.forEach(url => URL.revokeObjectURL(url));
    mediaUrls.clear();
    lockButton.hidden = true;
    busy = false;
    notice.textContent = '';
  }

  async function decrypt(url, key, signal) {
    const response = await fetch(url, { signal, credentials: 'omit', referrerPolicy: 'no-referrer' });
    if (!response.ok) throw new Error('download');
    const packet = new Uint8Array(await response.arrayBuffer());
    if (packet.length < 28) throw new Error('download');
    return crypto.subtle.decrypt({ name: 'AES-GCM', iv: packet.subarray(0, 12) }, key, packet.subarray(12));
  }

  function videoButton(project, message) {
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

  function projectContent(project, message) {
    const body = document.createDocumentFragment();
    body.append(projectAlbum(project), element('h4', project.lead), element('p', project.description));
    if (project.role) body.append(element('p', project.role));
    if (project.video) body.append(videoButton(project, message));
    body.append(element('h4', project.status), element('p', project.statusText));
    for (const section of project.sections) {
      const lines = element('ul');
      for (const line of section.lines) lines.append(element('li', line));
      body.append(element('h4', section.title), lines);
    }
    return body;
  }

  async function unlock(code, entry) {
    if (busy) return;
    busy = true;
    const message = entry ? entry.querySelector('[role=status]') : notice;
    const input = entry?.querySelector('input');
    const signal = requests.signal;
    for (const button of gallery.querySelectorAll('[type=submit]')) button.disabled = true;
    input?.removeAttribute('aria-invalid');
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
      const byTitle = new Map(projects.map(project => [project.title, project]));
      const contents = entries.map(row => projectContent(byTitle.get(row.dataset.title), row.querySelector('[role=status]')));
      entries.forEach((row, index) => {
        const content = row.querySelector('[data-content]');
        content.replaceChildren(contents[index]);
        content.hidden = false;
        row.querySelector('[data-locked]').hidden = true;
        row.querySelector('form').reset();
        row.querySelector('[role=status]').textContent = '';
      });
      catalogKey = key;
      storeCode(code);
      lockButton.hidden = false;
      notice.textContent = '';
      if (entry?.open) entry.querySelector('summary').focus({ preventScroll: true });
    } catch (error) {
      if (signal.aborted) return;
      const invalid = error.message === 'code' || error.name === 'OperationError';
      if (invalid) {
        storeCode(null);
        input?.setAttribute('aria-invalid', 'true');
        if (entry?.open) input.focus();
      }
      message.textContent = invalid ? copy.invalid : copy.failed;
    } finally {
      if (!signal.aborted) {
        busy = false;
        for (const button of gallery.querySelectorAll('[type=submit]')) button.disabled = false;
      }
    }
  }

  function restore() {
    try {
      const code = sessionStorage.getItem(storageKey);
      if (code) unlock(code, null);
    } catch { /* Session storage is optional. */ }
  }

  if (!window.crypto?.subtle) {
    notice.textContent = copy.unsupported;
    return;
  }
  for (const entry of entries) {
    entry.querySelector('.gallery-code').hidden = false;
    entry.querySelector('form').addEventListener('submit', event => {
      event.preventDefault();
      unlock(entry.querySelector('input').value.trim(), entry);
    });
    entry.addEventListener('toggle', () => {
      if (!entry.open) entry.querySelector('video')?.pause();
    });
  }
  lockButton.addEventListener('click', () => {
    const active = entries.find(entry => entry.open) || entries[0];
    storeCode(null);
    reset();
    active.querySelector('summary').focus();
  });
  window.addEventListener('pagehide', reset);
  window.addEventListener('pageshow', event => { if (event.persisted) restore(); });
  restore();
})();
