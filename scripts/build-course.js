'use strict';

/**
 * Builds the "Create H5P activities with AI" Interactive Book, one package per
 * language, with @missing-elements/h5p-author, and adds the packages to the
 * library page as built-in entries.
 *
 * Runs after index.js (which recreates dist/).
 *
 * Inputs
 *   src/course/<lang>.json   h5p-author sources (H5P.InteractiveBook)
 *   src/course/media/        PNG images named in the sources (*-<lang>.png)
 *
 * Outputs
 *   dist/create-h5p-with-ai-<lang>.h5p
 *   dist/library/course/<lang>/       extracted package for the library player
 *   dist/library/builtin.json         + one entry per language
 *
 * With --publish, the packages are also copied to course/ (committed), so
 * teachers can download the course from the repository without building it.
 *
 * h5p-author needs Node.js 22 or later. On an older Node the step is skipped
 * with a warning, so the quiz build still works.
 */

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const AdmZip = require('adm-zip');

const ROOT = path.join(__dirname, '..');
const COURSE_SRC = path.join(ROOT, 'src', 'course');
const MEDIA_SRC = path.join(COURSE_SRC, 'media');
const STAGE = path.join(ROOT, 'build', 'course');
const DIST = path.join(ROOT, 'dist');
const LIBRARY_DIST = path.join(DIST, 'library');
const ID = 'create-h5p-with-ai';
const LANGS = ['en', 'fr', 'it', 'de'];
const PUBLISH = process.argv.includes('--publish');
const PUBLISHED = path.join(ROOT, 'course');

function main() {
  const major = Number(process.versions.node.split('.')[0]);
  if (major < 22) {
    console.warn(`\n[course] Skipped: h5p-author needs Node.js 22 or later (this is ${process.version}).`);
    return;
  }
  if (!fs.existsSync(LIBRARY_DIST)) {
    throw new Error('dist/library is missing: run `node index.js` first (or `npm run build`).');
  }

  const bin = require.resolve('@missing-elements/h5p-author/package.json');
  const pkg = JSON.parse(fs.readFileSync(bin, 'utf8'));
  const binRel = typeof pkg.bin === 'string' ? pkg.bin : pkg.bin['h5p-author'];
  const author = path.join(path.dirname(bin), binRel);

  const langs = LANGS.filter((lang) => fs.existsSync(path.join(COURSE_SRC, `${lang}.json`)));
  const entries = [];

  fs.rmSync(STAGE, { recursive: true, force: true });

  for (const lang of langs) {
    const stage = path.join(STAGE, lang);
    fs.mkdirSync(path.join(stage, 'media'), { recursive: true });
    fs.copyFileSync(path.join(COURSE_SRC, `${lang}.json`), path.join(stage, 'source.json'));
    for (const file of fs.readdirSync(MEDIA_SRC)) {
      if (file.endsWith(`-${lang}.png`)) {
        fs.copyFileSync(path.join(MEDIA_SRC, file), path.join(stage, 'media', file));
      }
    }

    // h5p-author never overwrites, so the stage folder is always fresh.
    const out = path.join(stage, `${ID}-${lang}.h5p`);
    execFileSync(process.execPath, [author, 'build', 'source.json', path.basename(out)], {
      cwd: stage,
      stdio: ['ignore', 'inherit', 'inherit']
    });

    const target = path.join(DIST, `${ID}-${lang}.h5p`);
    fs.copyFileSync(out, target);
    if (PUBLISH) {
      fs.mkdirSync(PUBLISHED, { recursive: true });
      fs.copyFileSync(out, path.join(PUBLISHED, `${ID}-${lang}.h5p`));
    }

    const extracted = path.join(LIBRARY_DIST, 'course', lang);
    new AdmZip(out).extractAllTo(extracted, true);

    const h5pJson = JSON.parse(fs.readFileSync(path.join(extracted, 'h5p.json'), 'utf8'));
    entries.push({
      id: `${ID}-${lang}`,
      title: h5pJson.title,
      language: lang,
      mainLibrary: h5pJson.mainLibrary,
      h5pJsonPath: `./course/${lang}`,
      librariesPath: `./course/${lang}`,
      source: 'built-in',
      file: `${ID}-${lang}.h5p`,
      download: `../${ID}-${lang}.h5p`
    });
  }

  fs.rmSync(STAGE, { recursive: true, force: true });

  for (const name of ['builtin.json', 'index.json']) {
    const file = path.join(LIBRARY_DIST, name);
    const existing = JSON.parse(fs.readFileSync(file, 'utf8')).filter((e) => !e.id.startsWith(`${ID}-`));
    fs.writeFileSync(file, `${JSON.stringify(entries.concat(existing), null, 2)}\n`);
  }

  console.log('\n[course] Built Interactive Book packages:');
  langs.forEach((lang) => console.log(`  dist/${ID}-${lang}.h5p${PUBLISH ? ` (published to course/)` : ''}`));
}

main();
