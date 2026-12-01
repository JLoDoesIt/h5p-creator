'use strict';

(function () {
  const listElement = document.getElementById('library-list');
  const countElement = document.getElementById('library-count');
  const statusElement = document.getElementById('library-status');
  const messageElement = document.getElementById('library-message');
  const filterElement = document.getElementById('library-filter');

  const viewer = document.getElementById('viewer');
  const viewerTitle = document.getElementById('viewer-title');
  const viewerStatus = document.getElementById('viewer-status');
  const viewerHost = document.getElementById('viewer-host');
  const viewerClose = document.getElementById('viewer-close');

  const FRAME_JS = '../preview/player/frame.bundle.js';
  const FRAME_CSS = '../preview/player/styles/h5p.css';

  const LANGUAGE_LABELS = {
    en: 'English',
    fr: 'Français',
    it: 'Italiano',
    de: 'Deutsch'
  };

  let entries = [];
  let mountToken = 0;

  function showStatus(element, message) {
    element.hidden = false;
    element.textContent = message;
  }

  function hideStatus(element) {
    element.hidden = true;
    element.textContent = '';
  }

  function setMessage(message) {
    if (!message) {
      messageElement.hidden = true;
      messageElement.textContent = '';
      return;
    }
    messageElement.hidden = false;
    messageElement.textContent = message;
  }

  function languageLabel(entry) {
    if (!entry.language) {
      return 'Unknown language';
    }
    return LANGUAGE_LABELS[entry.language] || entry.language.toUpperCase();
  }

  function searchText(entry) {
    return [
      entry.title,
      entry.language,
      entry.mainLibrary,
      entry.file,
      entry.source
    ].filter(Boolean).join(' ').toLowerCase();
  }

  function createChip(text, extraClass) {
    const chip = document.createElement('span');
    chip.className = extraClass ? `chip ${extraClass}` : 'chip';
    chip.textContent = text;
    return chip;
  }

  function createCard(entry) {
    const item = document.createElement('li');
    item.className = 'library-item';
    item.dataset.search = searchText(entry);

    const copy = document.createElement('div');
    copy.className = 'library-item-copy';

    const title = document.createElement('h3');
    title.textContent = entry.title || entry.id;
    copy.append(title);

    const meta = document.createElement('p');
    meta.className = 'library-meta';
    meta.append(createChip(languageLabel(entry), 'chip-lang'));
    if (entry.mainLibrary) {
      meta.append(createChip(entry.mainLibrary));
    }
    meta.append(createChip(entry.source === 'built-in' ? 'Built-in' : 'Drop-in', 'chip-source'));
    if (entry.file) {
      const file = document.createElement('span');
      file.className = 'library-file';
      file.textContent = entry.file;
      meta.append(file);
    }
    copy.append(meta);

    const actions = document.createElement('div');
    actions.className = 'library-item-actions';

    if (entry.download) {
      const download = document.createElement('a');
      download.className = 'download';
      download.href = entry.download;
      download.setAttribute('download', entry.file || '');
      download.textContent = 'Download';
      actions.append(download);
    }

    const open = document.createElement('button');
    open.type = 'button';
    open.className = 'button-primary';
    open.dataset.open = entry.id;
    open.textContent = 'Open';
    actions.append(open);

    item.append(copy, actions);
    return item;
  }

  function sortEntries(items) {
    return items.slice().sort((left, right) => {
      const leftBuiltIn = left.source === 'built-in' ? 0 : 1;
      const rightBuiltIn = right.source === 'built-in' ? 0 : 1;
      if (leftBuiltIn !== rightBuiltIn) {
        return leftBuiltIn - rightBuiltIn;
      }
      // Keep the bundled quizzes in their build order (en, fr, it, de).
      if (leftBuiltIn === 0) {
        return 0;
      }
      return String(left.title || left.id).localeCompare(String(right.title || right.id));
    });
  }

  function render() {
    listElement.replaceChildren();
    entries.forEach((entry) => listElement.append(createCard(entry)));

    countElement.textContent = entries.length === 1
      ? '1 item'
      : `${entries.length} items`;

    applyFilter();
  }

  function applyFilter() {
    const query = filterElement.value.trim().toLowerCase();
    const cards = Array.from(listElement.children);
    let visible = 0;

    cards.forEach((card) => {
      const match = !query || card.dataset.search.includes(query);
      card.hidden = !match;
      if (match) {
        visible += 1;
      }
    });

    if (entries.length === 0) {
      setMessage('No H5P content yet. Put .h5p files into ./library and restart the container.');
    } else if (visible === 0) {
      setMessage('No content matches this filter.');
    } else {
      setMessage('');
    }
  }

  function setOpenUrl(id) {
    const url = new URL(window.location.href);
    if (id) {
      url.searchParams.set('open', id);
    } else {
      url.searchParams.delete('open');
    }
    window.history.replaceState(null, '', url);
  }

  function closeViewer() {
    mountToken += 1;
    viewer.hidden = true;
    viewerHost.replaceChildren();
    hideStatus(viewerStatus);
    setOpenUrl(null);
  }

  async function openEntry(entry) {
    if (!entry) {
      return;
    }

    setOpenUrl(entry.id);

    viewer.hidden = false;
    viewerTitle.textContent = entry.title || entry.id;
    viewerHost.replaceChildren();
    showStatus(viewerStatus, 'Loading content…');

    const mountElement = document.createElement('div');
    mountElement.className = 'h5p-mount';
    viewerHost.append(mountElement);

    const token = (mountToken += 1);

    try {
      await new H5PStandalone.H5P(mountElement, {
        id: `library-${token}-${entry.id}`,
        h5pJsonPath: entry.h5pJsonPath,
        librariesPath: entry.librariesPath || entry.h5pJsonPath,
        frameJs: FRAME_JS,
        frameCss: FRAME_CSS,
        metadata: {
          title: entry.title || entry.id,
          license: 'U',
          defaultLanguage: entry.language || 'en'
        },
        frame: false,
        copyright: false,
        export: false,
        embed: false,
        icon: false,
        fullScreen: false
      });

      if (token !== mountToken) {
        return;
      }
      hideStatus(viewerStatus);
    } catch (error) {
      console.error(error);
      if (token !== mountToken) {
        return;
      }
      viewerHost.replaceChildren();
      showStatus(
        viewerStatus,
        'This content could not be loaded. The package may be missing H5P libraries that are not bundled in the .h5p file.'
      );
    }

    viewer.scrollIntoView({ block: 'start' });
  }

  function findEntry(id) {
    return entries.find((entry) => entry.id === id);
  }

  async function loadEntries() {
    const response = await fetch('./index.json', { cache: 'no-store' });
    if (!response.ok) {
      throw new Error(`index.json: HTTP ${response.status}`);
    }

    const data = await response.json();
    if (!Array.isArray(data)) {
      throw new Error('index.json must contain an array.');
    }

    entries = sortEntries(data);
    render();

    const requested = new URLSearchParams(window.location.search).get('open');
    if (requested) {
      const entry = findEntry(requested);
      if (entry) {
        openEntry(entry);
      }
    }
  }

  function init() {
    listElement.addEventListener('click', (event) => {
      const button = event.target.closest('button[data-open]');
      if (!button) {
        return;
      }
      openEntry(findEntry(button.dataset.open));
    });

    filterElement.addEventListener('input', applyFilter);
    viewerClose.addEventListener('click', closeViewer);

    if (typeof H5PStandalone === 'undefined') {
      showStatus(statusElement, 'The H5P player could not be loaded. Serve this folder over HTTP.');
      countElement.textContent = '';
      return;
    }

    loadEntries().catch((error) => {
      console.error(error);
      countElement.textContent = '';
      showStatus(statusElement, 'The library index could not be loaded. Build the site first (npm run build).');
    });
  }

  document.addEventListener('DOMContentLoaded', init);
})();
