'use strict';

(function () {
  const LANGS = ['en', 'fr', 'it', 'de'];
  const STORAGE_KEY = 'h5p-network-quiz-lang';

  const STRINGS = {
    en: {
      heading: 'Network Layers & Protocols',
      subheading: '20 questions on OSI and TCP/IP layers, essential protocols and addressing.',
      language: 'Language',
      loading: 'Loading quiz…',
      error: 'The quiz could not be loaded. Serve this folder over HTTP (see the README).',
      restartHint: 'Switching language restarts the quiz.',
      download: 'Download .h5p',
      footer: 'Built with H5P Question Set. Hosted with h5p-standalone.',
      pageTitle: 'Network Layers & Protocols — Quiz'
    },
    fr: {
      heading: 'Couches et protocoles réseau',
      subheading: '20 questions sur les couches OSI et TCP/IP, les protocoles essentiels et l’adressage.',
      language: 'Langue',
      loading: 'Chargement du quiz…',
      error: 'Impossible de charger le quiz. Servez ce dossier en HTTP (voir le README).',
      restartHint: 'Changer de langue redémarre le quiz.',
      download: 'Télécharger le .h5p',
      footer: 'Créé avec H5P Question Set. Hébergé avec h5p-standalone.',
      pageTitle: 'Couches et protocoles réseau — Quiz'
    },
    it: {
      heading: 'Livelli e protocolli di rete',
      subheading: '20 domande sui livelli OSI e TCP/IP, sui protocolli principali e sull’indirizzamento.',
      language: 'Lingua',
      loading: 'Caricamento del quiz…',
      error: 'Impossibile caricare il quiz. Servi questa cartella via HTTP (vedi il README).',
      restartHint: 'Cambiare lingua riavvia il quiz.',
      download: 'Scarica il file .h5p',
      footer: 'Creato con H5P Question Set. Ospitato con h5p-standalone.',
      pageTitle: 'Livelli e protocolli di rete — Quiz'
    },
    de: {
      heading: 'Netzwerkschichten und Protokolle',
      subheading: '20 Fragen zu OSI- und TCP/IP-Schichten, wichtigen Protokollen und Adressierung.',
      language: 'Sprache',
      loading: 'Quiz wird geladen…',
      error: 'Das Quiz konnte nicht geladen werden. Stelle diesen Ordner über HTTP bereit (siehe README).',
      restartHint: 'Ein Sprachwechsel startet das Quiz neu.',
      download: '.h5p herunterladen',
      footer: 'Erstellt mit H5P Question Set. Bereitgestellt mit h5p-standalone.',
      pageTitle: 'Netzwerkschichten und Protokolle — Quiz'
    }
  };

  const statusElement = document.getElementById('status');
  const hostElement = document.getElementById('quiz-host');
  const downloadElement = document.getElementById('download');
  const languageButtons = Array.from(document.querySelectorAll('.lang-switcher button'));

  let currentLang = 'en';
  let mounting = false;

  function applyStrings(lang) {
    document.querySelectorAll('[data-i18n]').forEach((element) => {
      const key = element.getAttribute('data-i18n');
      const value = STRINGS[lang][key];
      if (value) {
        element.textContent = value;
      }
    });

    document.querySelectorAll('[data-i18n-aria-label]').forEach((element) => {
      const key = element.getAttribute('data-i18n-aria-label');
      const value = STRINGS[lang][key];
      if (value) {
        element.setAttribute('aria-label', value);
      }
    });

    document.documentElement.lang = lang;
    document.title = STRINGS[lang].pageTitle;

    downloadElement.href = `../network-layers-protocols-${lang}.h5p`;
    downloadElement.setAttribute('download', `network-layers-protocols-${lang}.h5p`);
  }

  function updateSwitcher() {
    languageButtons.forEach((button) => {
      const active = button.dataset.lang === currentLang;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }

  function setSwitcherDisabled(disabled) {
    languageButtons.forEach((button) => {
      button.disabled = disabled;
    });
  }

  function showStatus(message, isError) {
    statusElement.hidden = false;
    statusElement.classList.toggle('error', Boolean(isError));
    statusElement.textContent = message;
  }

  function hideStatus() {
    statusElement.hidden = true;
    statusElement.classList.remove('error');
    statusElement.textContent = '';
  }

  function updateUrl(lang) {
    const url = new URL(window.location.href);
    url.searchParams.set('lang', lang);
    url.hash = '';
    window.history.replaceState(null, '', url);
  }

  async function loadJson(url) {
    const response = await fetch(url, { cache: 'no-cache' });
    if (!response.ok) {
      throw new Error(`Failed to fetch ${url}: HTTP ${response.status}`);
    }
    return response.json();
  }

  async function mount(lang) {
    if (mounting) {
      return;
    }

    mounting = true;
    currentLang = lang;
    setSwitcherDisabled(true);
    applyStrings(lang);
    updateSwitcher();
    updateUrl(lang);
    localStorage.setItem(STORAGE_KEY, lang);

    showStatus(STRINGS[lang].loading, false);
    hostElement.replaceChildren();

    const mountElement = document.createElement('div');
    mountElement.className = 'h5p-mount';
    mountElement.dataset.lang = lang;
    hostElement.append(mountElement);

    try {
      const h5pJson = await loadJson(`./content/${lang}/h5p.json`);

      await new H5PStandalone.H5P(mountElement, {
        id: `network-layers-protocols-${lang}`,
        h5pJsonPath: `./content/${lang}`,
        librariesPath: './libraries',
        frameJs: './player/frame.bundle.js',
        frameCss: './player/styles/h5p.css',
        metadata: {
          title: h5pJson.title,
          license: h5pJson.license || 'U',
          defaultLanguage: lang
        },
        frame: false,
        copyright: false,
        export: false,
        embed: false,
        icon: false,
        fullScreen: false
      });

      document.title = h5pJson.title;
      hideStatus();
    } catch (error) {
      console.error(error);
      showStatus(STRINGS[lang].error, true);
    } finally {
      mounting = false;
      setSwitcherDisabled(false);
      updateSwitcher();
    }
  }

  function pickInitialLanguage() {
    const params = new URLSearchParams(window.location.search);
    const candidates = [
      params.get('lang'),
      window.location.hash.replace(/^#/, ''),
      localStorage.getItem(STORAGE_KEY),
      'en'
    ];

    return candidates.find((candidate) => LANGS.includes(candidate)) || 'en';
  }

  function init() {
    languageButtons.forEach((button) => {
      button.addEventListener('click', () => {
        const lang = button.dataset.lang;
        if (lang && lang !== currentLang) {
          mount(lang);
        }
      });
    });

    if (typeof H5PStandalone === 'undefined') {
      currentLang = pickInitialLanguage();
      applyStrings(currentLang);
      updateSwitcher();
      showStatus(STRINGS[currentLang].error, true);
      return;
    }

    mount(pickInitialLanguage());
  }

  document.addEventListener('DOMContentLoaded', init);
})();
