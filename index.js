'use strict';

/**
 * Build script for the multilingual H5P network quiz.
 *
 * Inputs
 *   src/quiz.json   questions + answers + explanations in en/fr/it/de
 *   src/ui.json     localized H5P interface strings
 *   src/preview/    static files for the language-switcher preview page
 *   vendor/h5p-libraries/  H5P libraries taken from the H5P hub Question Set package
 *
 * Outputs
 *   dist/network-layers-protocols-<lang>.h5p   four upload-ready packages
 *   dist/preview/                              a static preview with a language switcher
 *   dist/library/                              a library page for bundled + dropped-in .h5p files
 *
 * The .h5p archives contain file entries only (no directory entries) and only
 * file extensions on Moodle's H5P whitelist, so Moodle accepts them.
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const AdmZip = require('adm-zip');

const ROOT = __dirname;
const SRC = path.join(ROOT, 'src');
const PREVIEW_SRC = path.join(SRC, 'preview');
const LIBRARY_SRC = path.join(SRC, 'library');
const VENDOR_LIBS = path.join(ROOT, 'vendor', 'h5p-libraries');
const BUILD = path.join(ROOT, 'build');
const DIST = path.join(ROOT, 'dist');
const PREVIEW_DIST = path.join(DIST, 'preview');
const LIBRARY_DIST = path.join(DIST, 'library');

const LANGS = ['en', 'fr', 'it', 'de'];

// Moodle 4.x validates every file in an uploaded .h5p against this whitelist.
// Directory entries are rejected too, because they have no file extension.
// Keep this list in sync with the error message Moodle prints.
const MOODLE_ALLOWED_EXTENSIONS = new Set(
  ('json png jpg jpeg gif bmp tif tiff eot ttf woff woff2 otf webm mp4 ogg mp3 m4a ' +
    'wav txt pdf rtf doc docx xls xlsx ppt pptx odt ods odp csv diff patch swf md ' +
    'textile vtt webvtt gltf glb js css svg xml').split(' ')
);

const JUNK_ENTRY = /(^|\/)(__MACOSX|\.DS_Store|Thumbs\.db|desktop\.ini)(\/|$)/i;

const LIBRARIES = [
  { machineName: 'FontAwesome', majorVersion: 4, minorVersion: 5, folder: 'FontAwesome-4.5' },
  { machineName: 'H5P.Video', majorVersion: 1, minorVersion: 6, folder: 'H5P.Video-1.6' },
  { machineName: 'H5P.JoubelUI', majorVersion: 1, minorVersion: 3, folder: 'H5P.JoubelUI-1.3' },
  { machineName: 'H5P.Transition', majorVersion: 1, minorVersion: 0, folder: 'H5P.Transition-1.0' },
  { machineName: 'H5P.FontIcons', majorVersion: 1, minorVersion: 0, folder: 'H5P.FontIcons-1.0' },
  { machineName: 'H5P.Question', majorVersion: 1, minorVersion: 5, folder: 'H5P.Question-1.5' },
  { machineName: 'H5P.MultiChoice', majorVersion: 1, minorVersion: 16, folder: 'H5P.MultiChoice-1.16' },
  { machineName: 'H5P.QuestionSet', majorVersion: 1, minorVersion: 20, folder: 'H5P.QuestionSet-1.20' }
];

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function deterministicUuid(seed) {
  const hash = crypto.createHash('sha1').update(seed).digest('hex');
  return [
    hash.slice(0, 8),
    hash.slice(8, 12),
    hash.slice(12, 16),
    hash.slice(16, 20),
    hash.slice(20, 32)
  ].join('-');
}

function formatBytes(bytes) {
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function listFilesRecursively(directory) {
  const files = [];
  const walk = (current) => {
    fs.readdirSync(current, { withFileTypes: true }).forEach((entry) => {
      const fullPath = path.join(current, entry.name);
      if (entry.isDirectory()) {
        walk(fullPath);
      } else if (entry.isFile()) {
        files.push(fullPath);
      }
    });
  };
  walk(directory);
  return files;
}

/**
 * Write a ZIP containing file entries only.
 *
 * Moodle's H5P validator walks every ZIP entry and checks the file extension
 * against its whitelist. Explicit directory entries such as
 * "H5P.Video-1.6/scripts/" have no extension, so they are rejected with
 * "not-in-whitelist" even though the archive itself is valid.
 */
function createH5pArchive(packageDir, packageFile) {
  const zip = new AdmZip();
  let added = 0;

  listFilesRecursively(packageDir).forEach((file) => {
    const entryName = path.relative(packageDir, file).split(path.sep).join('/');

    if (JUNK_ENTRY.test(entryName)) {
      return;
    }

    zip.addFile(entryName, fs.readFileSync(file));
    added += 1;
  });

  assert(added > 0, `No files to add to ${path.basename(packageFile)}.`);
  zip.writeZip(packageFile);
}

function assertMoodleCompatibleEntry(packageName, entryName) {
  const name = entryName.replace(/\\/g, '/');

  assert(
    !name.endsWith('/'),
    `Package ${packageName} contains the directory entry "${name}". Moodle rejects directory entries; the archive must contain files only.`
  );
  assert(
    !JUNK_ENTRY.test(name),
    `Package ${packageName} contains the junk entry "${name}".`
  );

  const extension = path.extname(name).slice(1).toLowerCase();
  assert(
    extension && MOODLE_ALLOWED_EXTENSIONS.has(extension),
    `Package ${packageName} contains "${name}" (extension "${extension || 'none'}"), which is not on Moodle's H5P file whitelist.`
  );
}

function copyDirectory(source, target) {
  assert(fs.existsSync(source), `Missing source folder ${source}.`);
  fs.cpSync(source, target, { recursive: true });
}

function buildLibraryEntries(quiz, ui) {
  return LANGS.map((lang) => ({
    id: `${quiz.id}-${lang}`,
    title: ui[lang].title,
    language: lang,
    mainLibrary: 'H5P.QuestionSet',
    h5pJsonPath: `../preview/content/${lang}`,
    librariesPath: '../preview/libraries',
    source: 'built-in',
    file: `${quiz.id}-${lang}.h5p`,
    download: `../${quiz.id}-${lang}.h5p`
  }));
}

function validateSources(quiz, ui) {
  assert(quiz && typeof quiz === 'object', 'src/quiz.json must contain an object.');
  assert(Array.isArray(quiz.questions), 'src/quiz.json must contain a questions array.');
  assert(quiz.questions.length === 20, `Expected 20 questions, found ${quiz.questions.length}.`);
  assert(
    typeof quiz.passPercentage === 'number' && quiz.passPercentage >= 0 && quiz.passPercentage <= 100,
    'quiz.passPercentage must be a number between 0 and 100.'
  );

  const questionIds = new Set();
  quiz.questions.forEach((question, index) => {
    const where = `question ${index + 1} (${question.id || 'no id'})`;
    assert(question.id, `${where}: missing id.`);
    assert(!questionIds.has(question.id), `${where}: duplicate id "${question.id}".`);
    questionIds.add(question.id);
    assert(Array.isArray(question.answers) && question.answers.length >= 2, `${where}: needs at least two answers.`);
    assert(
      question.answers.filter((answer) => answer.correct === true).length === 1,
      `${where}: must have exactly one correct answer.`
    );

    LANGS.forEach((lang) => {
      assert(
        typeof question.question?.[lang] === 'string' && question.question[lang].trim(),
        `${where}: missing ${lang} question text.`
      );
      assert(
        typeof question.explanation?.[lang] === 'string' && question.explanation[lang].trim(),
        `${where}: missing ${lang} explanation.`
      );
      question.answers.forEach((answer, answerIndex) => {
        assert(
          typeof answer.text?.[lang] === 'string' && answer.text[lang].trim(),
          `${where}, answer ${answerIndex + 1}: missing ${lang} answer text.`
        );
      });
    });
  });

  LANGS.forEach((lang) => {
    const strings = ui[lang];
    assert(strings, `src/ui.json is missing the "${lang}" block.`);
    assert(strings.title, `src/ui.json ${lang}: missing title.`);
    assert(strings.intro?.title, `src/ui.json ${lang}: missing intro.title.`);
    assert(strings.intro?.introduction, `src/ui.json ${lang}: missing intro.introduction.`);
    assert(strings.intro?.startButtonText, `src/ui.json ${lang}: missing intro.startButtonText.`);

    const required = {
      texts: [
        'prevButton', 'nextButton', 'finishButton', 'submitButton', 'textualProgress',
        'jumpToQuestion', 'questionLabel', 'readSpeakerProgress', 'unansweredText',
        'answeredText', 'currentQuestionText', 'navigationLabel', 'questionSetInstruction'
      ],
      endGame: [
        'noResultMessage', 'message', 'scoreBarLabel', 'solutionButtonText',
        'retryButtonText', 'finishButtonText', 'submitButtonText'
      ],
      multiChoiceUI: [
        'checkAnswerButton', 'submitAnswerButton', 'showSolutionButton', 'tryAgainButton',
        'tipsLabel', 'scoreBarLabel', 'tipAvailable', 'feedbackAvailable', 'readFeedback',
        'wrongAnswer', 'correctAnswer', 'shouldCheck', 'shouldNotCheck', 'noInput',
        'a11yCheck', 'a11yShowSolution', 'a11yRetry'
      ],
      confirmCheck: ['header', 'body', 'cancelLabel', 'confirmLabel'],
      confirmRetry: ['header', 'body', 'cancelLabel', 'confirmLabel']
    };

    Object.entries(required).forEach(([group, keys]) => {
      keys.forEach((key) => {
        assert(
          typeof strings[group]?.[key] === 'string' && strings[group][key].length > 0,
          `src/ui.json ${lang}: missing ${group}.${key}.`
        );
      });
    });

    assert(Array.isArray(strings.endGame.overallFeedback) && strings.endGame.overallFeedback.length > 0,
      `src/ui.json ${lang}: endGame.overallFeedback must be a non-empty array.`);
  });
}

function buildQuestionSetParams(quiz, ui, lang) {
  const strings = ui[lang];

  return {
    introPage: {
      showIntroPage: true,
      title: escapeHtml(strings.intro.title),
      introduction: strings.intro.introduction,
      startButtonText: escapeHtml(strings.intro.startButtonText)
    },
    progressType: 'textual',
    passPercentage: quiz.passPercentage,
    questions: quiz.questions.map((question, index) => ({
      library: 'H5P.MultiChoice 1.16',
      params: {
        question: `<p>${escapeHtml(question.question[lang])}</p>`,
        answers: question.answers.map((answer) => ({
          text: escapeHtml(answer.text[lang]),
          correct: answer.correct === true,
          tipsAndFeedback: {
            tip: '',
            // The explanation is shown for the selected correct answer, and
            // under the correct answer when the learner picked a wrong one.
            chosenFeedback: answer.correct ? escapeHtml(question.explanation[lang]) : '',
            notChosenFeedback: answer.correct ? escapeHtml(question.explanation[lang]) : ''
          }
        })),
        overallFeedback: [{ from: 0, to: 100 }],
        behaviour: {
          enableRetry: true,
          enableSolutionsButton: true,
          enableCheckButton: true,
          type: 'single',
          singlePoint: false,
          randomAnswers: true,
          showSolutionsRequiresInput: true,
          confirmCheckDialog: false,
          confirmRetryDialog: false,
          autoCheck: false,
          passPercentage: quiz.passPercentage,
          showScorePoints: false
        },
        UI: strings.multiChoiceUI,
        confirmCheck: strings.confirmCheck,
        confirmRetry: strings.confirmRetry
      },
      metadata: {
        contentType: 'Multiple Choice',
        license: 'U',
        title: `${strings.title} — ${index + 1}`
      },
      subContentId: deterministicUuid(`${quiz.id}:${lang}:${question.id}`)
    })),
    disableBackwardsNavigation: false,
    randomQuestions: false,
    endGame: {
      showResultPage: true,
      showSolutionButton: true,
      showRetryButton: true,
      noResultMessage: strings.endGame.noResultMessage,
      message: strings.endGame.message,
      overallFeedback: strings.endGame.overallFeedback,
      solutionButtonText: strings.endGame.solutionButtonText,
      retryButtonText: strings.endGame.retryButtonText,
      finishButtonText: strings.endGame.finishButtonText,
      submitButtonText: strings.endGame.submitButtonText,
      showAnimations: false,
      skippable: false,
      skipButtonText: ''
    },
    texts: strings.texts,
    override: {
      checkButton: true
    }
  };
}

function buildH5pJson(quiz, ui, lang) {
  return {
    title: ui[lang].title,
    language: lang,
    mainLibrary: 'H5P.QuestionSet',
    embedTypes: ['div'],
    license: 'U',
    defaultLanguage: lang,
    preloadedDependencies: LIBRARIES.map((library) => ({
      machineName: library.machineName,
      majorVersion: library.majorVersion,
      minorVersion: library.minorVersion
    }))
  };
}

function assertLibrariesAvailable() {
  LIBRARIES.forEach((library) => {
    const libraryJson = path.join(VENDOR_LIBS, library.folder, 'library.json');
    assert(
      fs.existsSync(libraryJson),
      `Missing vendor library ${library.folder}. Expected ${libraryJson}.`
    );
  });

  assert(
    fs.existsSync(path.join(ROOT, 'node_modules', 'h5p-standalone', 'dist', 'main.bundle.js')),
    'h5p-standalone is not installed. Run "npm install" first.'
  );
}

function writeLanguagePackage(quiz, ui, lang) {
  const packageDir = path.join(BUILD, lang);
  fs.rmSync(packageDir, { recursive: true, force: true });
  fs.mkdirSync(path.join(packageDir, 'content'), { recursive: true });

  const h5pJson = buildH5pJson(quiz, ui, lang);
  const content = buildQuestionSetParams(quiz, ui, lang);

  fs.writeFileSync(path.join(packageDir, 'h5p.json'), `${JSON.stringify(h5pJson, null, 2)}\n`);
  fs.writeFileSync(
    path.join(packageDir, 'content', 'content.json'),
    `${JSON.stringify(content, null, 2)}\n`
  );

  LIBRARIES.forEach((library) => {
    fs.cpSync(
      path.join(VENDOR_LIBS, library.folder),
      path.join(packageDir, library.folder),
      { recursive: true }
    );
  });

  const packageFile = path.join(DIST, `${quiz.id}-${lang}.h5p`);
  createH5pArchive(packageDir, packageFile);

  verifyPackage(packageFile);

  // The preview uses the same metadata and content, but loads libraries from
  // one shared folder instead of duplicating them per language.
  const previewContentDir = path.join(PREVIEW_DIST, 'content', lang);
  fs.mkdirSync(path.join(previewContentDir, 'content'), { recursive: true });
  fs.writeFileSync(path.join(previewContentDir, 'h5p.json'), `${JSON.stringify(h5pJson, null, 2)}\n`);
  fs.writeFileSync(
    path.join(previewContentDir, 'content', 'content.json'),
    `${JSON.stringify(content, null, 2)}\n`
  );

  return packageFile;
}

function verifyPackage(packageFile) {
  const zip = new AdmZip(packageFile);
  const packageName = path.basename(packageFile);
  const entries = new Set();

  zip.getEntries().forEach((entry) => {
    const name = entry.entryName.replace(/\\/g, '/');
    assertMoodleCompatibleEntry(packageName, name);
    assert(!entries.has(name), `Package ${packageName} contains the duplicate entry "${name}".`);
    entries.add(name);
  });

  const required = ['h5p.json', 'content/content.json'];
  LIBRARIES.forEach((library) => required.push(`${library.folder}/library.json`));

  required.forEach((entry) => {
    assert(entries.has(entry), `Package ${packageName} is missing ${entry}.`);
  });

  const h5pJsonEntry = zip.getEntry('h5p.json');
  assert(h5pJsonEntry, `Package ${packageName} has no readable h5p.json.`);
  const h5pJson = JSON.parse(zip.readAsText(h5pJsonEntry));
  assert(h5pJson.mainLibrary === 'H5P.QuestionSet', 'Package mainLibrary must be H5P.QuestionSet.');
  assert(h5pJson.preloadedDependencies?.length === LIBRARIES.length, 'Unexpected dependency count.');
}

function copyPreview(quiz, ui) {
  fs.mkdirSync(PREVIEW_DIST, { recursive: true });

  fs.cpSync(
    path.join(ROOT, 'node_modules', 'h5p-standalone', 'dist'),
    path.join(PREVIEW_DIST, 'player'),
    { recursive: true }
  );

  const previewLibs = path.join(PREVIEW_DIST, 'libraries');
  fs.mkdirSync(previewLibs, { recursive: true });
  LIBRARIES.forEach((library) => {
    fs.cpSync(
      path.join(VENDOR_LIBS, library.folder),
      path.join(previewLibs, library.folder),
      { recursive: true }
    );
  });

  ['index.html', 'app.js', 'styles.css'].forEach((file) => {
    const source = path.join(PREVIEW_SRC, file);
    assert(fs.existsSync(source), `Missing preview source ${source}.`);
    fs.copyFileSync(source, path.join(PREVIEW_DIST, file));
  });

  // The library page is static. The container entrypoint merges the built-in
  // entries with the .h5p files found in the mounted /library folder.
  fs.mkdirSync(LIBRARY_DIST, { recursive: true });
  copyDirectory(LIBRARY_SRC, LIBRARY_DIST);
  const entries = buildLibraryEntries(quiz, ui);
  const entriesJson = `${JSON.stringify(entries, null, 2)}\n`;
  fs.writeFileSync(path.join(LIBRARY_DIST, 'builtin.json'), entriesJson);
  fs.writeFileSync(path.join(LIBRARY_DIST, 'index.json'), entriesJson);
}

function main() {
  const quiz = readJson(path.join(SRC, 'quiz.json'));
  const ui = readJson(path.join(SRC, 'ui.json'));

  validateSources(quiz, ui);
  assertLibrariesAvailable();

  fs.rmSync(BUILD, { recursive: true, force: true });
  fs.rmSync(DIST, { recursive: true, force: true });
  fs.mkdirSync(BUILD, { recursive: true });
  fs.mkdirSync(PREVIEW_DIST, { recursive: true });

  copyPreview(quiz, ui);

  const built = LANGS.map((lang) => writeLanguagePackage(quiz, ui, lang));

  fs.rmSync(BUILD, { recursive: true, force: true });

  console.log('\nBuilt H5P packages:');
  built.forEach((file) => {
    console.log(`  ${path.relative(ROOT, file)} (${formatBytes(fs.statSync(file).size)})`);
  });
  console.log('\nLibrary preview:');
  console.log(`  ${path.relative(ROOT, path.join(LIBRARY_DIST, 'index.html'))}`);
  console.log('\nPreview:');
  console.log(`  ${path.relative(ROOT, path.join(PREVIEW_DIST, 'index.html'))}`);
  console.log('\nStart the preview with:');
  console.log('  npm run preview\n');
}

main();
