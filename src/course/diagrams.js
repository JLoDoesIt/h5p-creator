'use strict';

/**
 * Generates the course diagrams as SVG, one set per language, then converts
 * them to PNG with Inkscape (H5P.Image takes PNG/JPG/GIF).
 *
 *   node src/course/diagrams.js
 *
 * Output: src/course/media/<name>-<lang>.png (committed, so the build does
 * not need Inkscape).
 */

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const OUT = path.join(__dirname, 'media');
const LANGS = ['en', 'fr', 'it', 'de'];

const T = {
  en: {
    tTitle: 'Reading a terminal', tPrompt: 'prompt: ready for your command', tCmd: 'your command, then press Enter', tOut: 'the answer', tDone: 'prompt again: finished, ready for the next one', tWin: 'Windows PowerShell', tMac: 'macOS / Linux: the prompt ends with % or $ instead of >',
    coverTitle: 'Create H5P activities with AI',
    you: 'You', prompt: 'write a request', ext: 'OpenCode or Claude Code', agent: 'AI agent',
    api: 'AI model', model: 'Ulysseus API or Claude', skills: 'H5P skills',
    file: 'your activity', lib: 'Docker library', step: 'Step',
    cfgTitle: 'opencode.jsonc: what each line means',
    cId: 'provider ID: the name you choose', cEnv: 'environment variable that holds your key',
    cPkg: 'speaks the OpenAI-compatible protocol', cUrl: 'endpoint address, ends with /v1',
    cModel: 'model ID, exactly as the provider names it', cDefault: 'default model = provider ID / model ID'
  },
  fr: {
    tTitle: 'Lire un terminal', tPrompt: 'invite : prêt pour votre commande', tCmd: 'votre commande, puis Entrée', tOut: 'la réponse', tDone: 'invite à nouveau : terminé, prêt pour la suite', tWin: 'Windows PowerShell', tMac: 'macOS / Linux : l’invite finit par % ou $ au lieu de >',
    coverTitle: 'Créer des activités H5P avec l’IA',
    you: 'Vous', prompt: 'écrivez une demande', ext: 'OpenCode ou Claude Code', agent: 'agent IA',
    api: 'Modèle d’IA', model: 'API Ulysseus ou Claude', skills: 'skills H5P',
    file: 'votre activité', lib: 'Bibliothèque Docker', step: 'Étape',
    cfgTitle: 'opencode.jsonc : le rôle de chaque ligne',
    cId: 'ID du fournisseur : nom de votre choix', cEnv: 'variable d’environnement qui contient la clé',
    cPkg: 'parle le protocole compatible OpenAI', cUrl: 'adresse du service, finit par /v1',
    cModel: 'ID du modèle, tel que le fournisseur le nomme', cDefault: 'modèle par défaut = ID fournisseur / ID modèle'
  },
  it: {
    tTitle: 'Leggere un terminale', tPrompt: 'prompt: pronto per il tuo comando', tCmd: 'il tuo comando, poi premi Invio', tOut: 'la risposta', tDone: 'di nuovo il prompt: finito, pronto per il prossimo', tWin: 'Windows PowerShell', tMac: 'macOS / Linux: il prompt finisce con % o $ invece di >',
    coverTitle: 'Creare attività H5P con l’IA',
    you: 'Tu', prompt: 'scrivi una richiesta', ext: 'OpenCode o Claude Code', agent: 'agente IA',
    api: 'Modello IA', model: 'API Ulysseus o Claude', skills: 'skill H5P',
    file: 'la tua attività', lib: 'Libreria Docker', step: 'Passo',
    cfgTitle: 'opencode.jsonc: a cosa serve ogni riga',
    cId: 'ID del provider: un nome a tua scelta', cEnv: 'variabile d’ambiente che contiene la chiave',
    cPkg: 'usa il protocollo compatibile OpenAI', cUrl: 'indirizzo del servizio, finisce con /v1',
    cModel: 'ID del modello, come lo chiama il provider', cDefault: 'modello predefinito = ID provider / ID modello'
  },
  de: {
    tTitle: 'Ein Terminal lesen', tPrompt: 'Eingabeaufforderung: bereit für Ihren Befehl', tCmd: 'Ihr Befehl, dann Eingabetaste', tOut: 'die Antwort', tDone: 'wieder die Eingabeaufforderung: fertig', tWin: 'Windows PowerShell', tMac: 'macOS / Linux: Die Aufforderung endet mit % oder $ statt >',
    coverTitle: 'H5P-Aktivitäten mit KI erstellen',
    you: 'Sie', prompt: 'Anfrage schreiben', ext: 'OpenCode oder Claude Code', agent: 'KI-Agent',
    api: 'KI-Modell', model: 'Ulysseus-API oder Claude', skills: 'H5P-Skills',
    file: 'Ihre Aktivität', lib: 'Docker-Bibliothek', step: 'Schritt',
    cfgTitle: 'opencode.jsonc: was jede Zeile bedeutet',
    cId: 'Anbieter-ID: frei wählbarer Name', cEnv: 'Umgebungsvariable mit Ihrem Schlüssel',
    cPkg: 'spricht das OpenAI-kompatible Protokoll', cUrl: 'Adresse des Dienstes, endet auf /v1',
    cModel: 'Modell-ID, genau wie beim Anbieter', cDefault: 'Standardmodell = Anbieter-ID / Modell-ID'
  }
};

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Ulysseus design system tokens (Ulysseus Brand Guidelines v9.0).
const C = {
  ink: '#312a63',        // ulysseus-dark-blue: dominant, text on white
  accent: '#e55a5a',     // ulysseus-coral: rules, arrows, large labels only
  muted: '#6a686a',      // coal-60: secondary text
  rule: '#c7c5c6',       // coal-20: hairlines
  panel: '#faead5',      // tangerine-20: pale panel ground
  panel2: '#dfeeef',     // turquoise-20: pale panel ground
  white: '#ffffff'
};
const FONT = 'font-family="Montserrat, DejaVu Sans, Arial, sans-serif"';
const MONO = 'font-family="DejaVu Sans Mono, Consolas, monospace"';

// Square, flush blocks (radius-none). `dark` = Dark Blue block with white text.
function box(x, y, w, h, title, sub, dark) {
  const fill = dark ? C.ink : C.white;
  const t1 = dark ? C.white : C.ink;
  const t2 = dark ? '#ddd0df' : C.muted;
  return `
  <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" stroke="${C.ink}" stroke-width="2.5"/>
  <rect x="${x}" y="${y}" width="56" height="7" fill="${C.accent}"/>
  <text x="${x + w / 2}" y="${y + h / 2 - (sub ? 6 : -7)}" text-anchor="middle" font-size="22" font-weight="600" fill="${t1}">${esc(title)}</text>
  ${sub ? `<text x="${x + w / 2}" y="${y + h / 2 + 22}" text-anchor="middle" font-size="16" font-weight="400" fill="${t2}">${esc(sub)}</text>` : ''}`;
}

// Step number: a Coral square with a bold white numeral (large text, 3.5:1 allowed).
function num(x, y, n) {
  return `<rect x="${x - 15}" y="${y - 15}" width="30" height="30" fill="${C.accent}"/>
  <text x="${x}" y="${y + 7}" text-anchor="middle" font-size="20" font-weight="700" fill="${C.white}">${n}</text>`;
}

function line(x1, y1, x2, y2) {
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${C.accent}" stroke-width="3" marker-end="url(#a)"/>`;
}

const MARKER = `<defs><marker id="a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="${C.accent}"/></marker></defs>`;

function pipeline(t) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="520" viewBox="0 0 1200 520" ${FONT}>
  ${MARKER}
  <rect width="1200" height="520" fill="${C.white}"/>
  ${box(40, 60, 260, 120, t.you, t.prompt)}
  ${box(470, 60, 260, 120, 'VS Code', t.ext)}
  ${box(900, 60, 260, 120, t.api, t.model)}
  ${box(470, 330, 260, 120, t.skills, 'h5p-author · h5p-verify')}
  ${box(40, 330, 260, 120, '.h5p', t.file, true)}
  ${box(900, 330, 260, 120, t.lib, 'localhost:8080/library')}
  ${line(300, 120, 465, 120)}${num(382, 120, 1)}
  ${line(730, 100, 895, 100)}${line(895, 145, 735, 145)}${num(812, 122, 2)}
  ${line(600, 180, 600, 325)}${num(600, 252, 3)}
  <text x="625" y="258" font-size="16" font-weight="600" fill="${C.ink}">${esc(t.agent)}</text>
  ${line(470, 390, 305, 390)}${num(388, 390, 4)}
  <path d="M170,450 L170,490 L1030,490 L1030,455" fill="none" stroke="${C.accent}" stroke-width="3" marker-end="url(#a)"/>
  ${num(600, 490, 5)}
</svg>`;
}

function config(t) {
  const lines = [
    ['{', null],
    ['  "$schema": "https://opencode.ai/config.json",', null],
    ['  "model": "ulysseus/UNICA-qwen-3.8-27b",', t.cDefault],
    ['  "providers": {', null],
    ['    "ulysseus": {', t.cId],
    ['      "name": "Ulysseus AI",', null],
    ['      "env": ["ULYSSEUS_API_KEY"],', t.cEnv],
    ['      "package": "@opencode/ai/providers/openai-compatible",', t.cPkg],
    ['      "settings": { "baseURL": "https://ai.ulysseus.eu/api/v1" },', t.cUrl],
    ['      "models": {', null],
    ['        "UNICA-qwen-3.8-27b": { "name": "UNICA Qwen 3.8 27B" }', t.cModel],
    ['      }', null],
    ['    }', null],
    ['  }', null],
    ['}', null]
  ];
  const top = 100, lh = 32, H = top + lines.length * lh + 20;
  let rows = '';
  lines.forEach(([code, note], i) => {
    const y = top + i * lh;
    rows += `<text x="40" y="${y}" ${MONO} font-size="16" fill="${note ? C.ink : C.muted}" ${note ? 'font-weight="bold"' : ''} xml:space="preserve">${esc(code)}</text>`;
    if (note) {
      rows += `<line x1="700" y1="${y - 5}" x2="760" y2="${y - 5}" stroke="${C.accent}" stroke-width="2.5" marker-end="url(#a)"/>
      <rect x="765" y="${y - 23}" width="415" height="30" fill="${C.panel}"/>
      <text x="777" y="${y - 3}" font-size="15" font-weight="500" fill="${C.ink}">${esc(note)}</text>`;
    }
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="${H}" viewBox="0 0 1200 ${H}" ${FONT}>
  ${MARKER}
  <rect width="100%" height="100%" fill="${C.white}"/>
  <rect x="20" y="16" width="56" height="7" fill="${C.accent}"/>
  <text x="20" y="54" font-size="26" font-weight="600" fill="${C.ink}">${esc(t.cfgTitle)}</text>
  <rect x="20" y="${top - 30}" width="670" height="${lines.length * lh + 10}" fill="#f4f4f6" stroke="${C.rule}"/>
  ${rows}
</svg>`;
}

// Cover: a flush Dark Blue block, Coral rule, white Montserrat title.
function cover(t) {
  const words = t.coverTitle.split(' ');
  const out = []; let cur = '';
  for (const w of words) { if ((cur + ' ' + w).trim().length > 30) { out.push(cur.trim()); cur = w; } else cur += ' ' + w; }
  out.push(cur.trim());
  const title = out.map((l, i) => `<text x="80" y="${250 + i * 72}" font-size="62" font-weight="700" fill="${C.white}">${esc(l)}</text>`).join('');
  const subY = 250 + out.length * 72 + 20;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="675" viewBox="0 0 1200 675" ${FONT}>
  <rect width="1200" height="675" fill="${C.ink}"/>
  <rect x="80" y="150" width="160" height="10" fill="${C.accent}"/>
  ${title}
  <text x="80" y="${subY}" font-size="30" font-weight="300" fill="${C.white}">VS Code · OpenCode · H5P skills</text>
  <rect x="0" y="595" width="1200" height="80" fill="${C.white}"/>
  <text x="80" y="644" font-size="18" font-weight="600" letter-spacing="0.7" fill="${C.ink}">ULYSSEUS EUROPEAN UNIVERSITY</text>
  <text x="1120" y="644" text-anchor="end" font-size="18" font-weight="600" fill="${C.ink}">#UlysseusEU</text>
</svg>`;
}


// Terminal anatomy: a window with prompt, command and answer, with callouts.
function terminal(t) {
  const rows = [
    ['PS C:\\Users\\you> ', 'node -v', t.tPrompt, t.tCmd],
    ['v24.11.1', null, t.tOut, null],
    ['PS C:\\Users\\you> ', '', t.tDone, null]
  ];
  let body = '';
  rows.forEach(([a, b, note, note2], i) => {
    const y = 150 + i * 95;
    body += `<text x="70" y="${y}" ${MONO} font-size="22" fill="${b === null ? '#ffffff' : '#bda3bd'}" xml:space="preserve">${esc(a)}<tspan fill="#ffffff" font-weight="bold">${b ? esc(b) : ''}</tspan></text>`;
    body += `<line x1="560" y1="${y - 7}" x2="640" y2="${y - 7}" stroke="${C.accent}" stroke-width="2.5" marker-end="url(#a)"/>
      <rect x="645" y="${y - 27}" width="520" height="34" fill="${C.panel}"/>
      <text x="657" y="${y - 4}" font-size="16" font-weight="500" fill="${C.ink}">${esc(note)}</text>`;
    if (note2) {
      body += `<rect x="645" y="${y + 11}" width="520" height="34" fill="${C.panel2}"/>
      <text x="657" y="${y + 34}" font-size="16" font-weight="500" fill="${C.ink}">${esc(note2)}</text>`;
    }
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="520" viewBox="0 0 1200 520" ${FONT}>
  ${MARKER}
  <rect width="1200" height="520" fill="${C.white}"/>
  <rect x="20" y="16" width="56" height="7" fill="${C.accent}"/>
  <text x="20" y="54" font-size="26" font-weight="600" fill="${C.ink}">${esc(t.tTitle)}</text>
  <rect x="40" y="80" width="510" height="44" fill="#c7c5c6"/>
  <text x="60" y="108" font-size="16" font-weight="600" fill="${C.ink}">${esc(t.tWin)}</text>
  <rect x="40" y="124" width="510" height="276" fill="#2a2c2e"/>
  <rect x="${70 + 17 * 13.25 + 4}" y="${150 + 2 * 95 - 20}" width="12" height="24" fill="#ffffff"/>
  ${body}
  <text x="40" y="450" font-size="16" font-weight="400" fill="${C.muted}">${esc(t.tMac)}</text>
</svg>`;
}

fs.mkdirSync(OUT, { recursive: true });
for (const lang of LANGS) {
  for (const [name, fn] of [['cover', cover], ['pipeline', pipeline], ['config', config], ['terminal', terminal]]) {
    const svg = path.join(OUT, `${name}-${lang}.svg`);
    const png = path.join(OUT, `${name}-${lang}.png`);
    fs.writeFileSync(svg, fn(T[lang]));
    execFileSync('inkscape', [svg, '--export-type=png', `--export-filename=${png}`, '--export-width=1200'], { stdio: 'ignore' });
    fs.unlinkSync(svg);
    console.log('wrote', path.relative(process.cwd(), png));
  }
}
