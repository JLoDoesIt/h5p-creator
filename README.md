# Create H5P activities with AI

**A self-paced course for Ulysseus teachers.** In about 70 minutes you set up VS Code, an AI
agent and the H5P skills, and build your first interactive activity (a quiz, flash cards, an
interactive book…) from a simple request, in the Ulysseus style. No prior experience with the
terminal needed.

Two ways to access an AI model are covered:

- **Path A, an API key** (for example for the Ulysseus AI service): you use **OpenCode**.
- **Path B, a paid Claude licence** (Pro, Max, Team or Enterprise): you use **Claude Code**.
  Claude licences cannot be used in OpenCode: Anthropic does not allow it.

## Start the course

The course is one H5P file:
**[course/create-h5p-with-ai-en.h5p](course/create-h5p-with-ai-en.h5p)** (English; French,
Italian and German versions are coming). On that page, click **Download raw file**.

Then open it in whichever way suits you:

### In your browser, with nothing to install

1. Open the **[H5P offline player](https://h5p-offline-player.vercel.app/app/)**.
2. Click **Choose a file** (or drag the file onto the page) and pick the file you downloaded.

The file is read on your computer and never uploaded. Progress is not saved between visits.

### In Moodle

Upload the file to your course's **content bank**, or add an **H5P activity** and upload it
there. It needs Moodle 4.5.11, 5.0.7, 5.1.4 or later; on an older Moodle, ask your Moodle
administrator.

### In the local H5P library (if you already have Docker)

```sh
git clone https://github.com/JLoDoesIt/h5p-creator.git
cd h5p-creator
docker compose up --build -d
```

Open <http://localhost:8080/library/> and choose *Create H5P activities with AI*. You will
use this library at the end of the course anyway.

## What the course covers

1. How the pieces fit together, and which path is yours
2. The terminal: a five-minute introduction
3. Install the prerequisites (Windows, macOS, Linux)
4. Path A: install OpenCode and its VS Code extension
5. Path A: connect an OpenAI-compatible API (with your API key)
6. Path B: Claude Code with your Claude licence
7. Install the H5P skills (`h5p-author`, `h5p-verify`)
8. Build your own activity
9. See your activity in the library
10. Troubleshooting

Each chapter has short exercises to check yourself. Nothing is graded.

---

## After the course: working in this repository

Chapter 8 asks you to clone this repository and work inside it. Here is what you get.

### Your activities and the local library

Save the activities you create in [`library/`](library/). Then:

```sh
docker compose up --build -d   # first time
docker compose restart         # after adding or removing a file
```

Your activities are listed at <http://localhost:8080/library/>. Another port:
`H5P_PORT=9090 docker compose up -d` (macOS/Linux) or
`$env:H5P_PORT=9090; docker compose up -d` (PowerShell). Stop with `docker compose down`.

- The folder is read when the container starts, so restart after each change.
- Each package plays with the H5P libraries inside it. Exports from some websites leave
  their libraries out and will not play: re-export them with libraries, or rebuild them
  with the `h5p-author` skill.
- `library/` is local content and is not committed to Git.

### The Ulysseus style, applied automatically

When OpenCode or Claude Code builds H5P content in this folder, it follows the Ulysseus
design system:
Dark Blue `#312a63` as the main colour, Coral accents, Montserrat, British English, no
emoji, Ulysseus as author under CC BY 4.0.

| Path | Contents |
| --- | --- |
| [`brand/ulysseus/BRAND.md`](brand/ulysseus/BRAND.md) | Brand essentials for H5P content: name, voice, colours, type, logo and icon rules. Worth a read. |
| [`brand/ulysseus/tokens.json`](brand/ulysseus/tokens.json) | The full token set of the Ulysseus design system |
| [`.agents/skills/ulysseus-h5p-style/SKILL.md`](.agents/skills/ulysseus-h5p-style/SKILL.md) | Project skill for OpenCode: how the agent applies the brand to H5P sources and images |
| [`.claude/skills/ulysseus-h5p-style/SKILL.md`](.claude/skills/ulysseus-h5p-style/SKILL.md) | The same skill for Claude Code (keep both files identical) |
| [`AGENTS.md`](AGENTS.md), [`CLAUDE.md`](CLAUDE.md) | Project instructions for the agents (`CLAUDE.md` imports `AGENTS.md`) |

### An example to learn from

The repository also contains the first activity built this way: a **20-question quiz on
network layers and protocols** in English, French, Italian and German. It is in the library
next to the course.

---

## For maintainers

### Requirements

- Node.js 22+ and npm. With Node 18–21 the quiz still builds, but the course is skipped.
- Docker with Docker Compose v2, for the nginx container (the image builds everything, so
  Node is not needed on the host for Docker use).
- Inkscape and the Montserrat font, only to regenerate the course diagrams.

### Build and preview

```sh
npm install
npm run build      # quiz + course + preview + library into dist/
npm run preview    # build, then serve dist/ on http://localhost:8080
```

- Library: <http://localhost:8080/library/>
- Quiz with language switcher: <http://localhost:8080/preview/>
- Packages: `http://localhost:8080/<name>.h5p`

With Docker: `docker compose up --build -d`. The image is a multi-stage build (Node builds
`dist/`, nginx serves it); `/` redirects to `/preview/`.

### Updating the course

`src/course/<lang>.json` are [`h5p-author`](https://github.com/missing-elements/h5p-toolkit)
sources for an `H5P.InteractiveBook` (h5p-author 1.3.0, pinned in `package.json`).

1. Edit `src/course/<lang>.json`. Images live in `src/course/media/` as `*-<lang>.png`.
2. Diagrams and the cover are generated in the Ulysseus style by `src/course/diagrams.js`:
   `npm run diagrams`.
3. `npm run build`, then check it in the library.
4. When it is ready for teachers: `npm run course:publish`, which also copies the packages to
   [`course/`](course/), and commit them.

Notes:

- Interactive Book chapters (`H5P.Column`) cannot hold Sort the Paragraphs: use Drag the
  Words for ordering exercises.
- Check a package with
  `npx @missing-elements/h5p-verify@latest dist/create-h5p-with-ai-en.h5p` (add
  `--browser <path>` for a Chromium browser other than Chrome or Edge).
- The packages need H5P core 1.28 or newer where they are uploaded.

### Updating the network quiz

All quiz text comes from two files:

| File | Contents |
| --- | --- |
| `src/quiz.json` | 20 questions, answers, correct flags, explanations and the pass percentage, with `en`/`fr`/`it`/`de` strings |
| `src/ui.json` | Localised H5P interface strings (buttons, progress, result page, overall feedback) |

Run `npm run build` after editing. The quiz packages pass at 70%, allow retries and show
solutions after each attempt.

The quiz is built by `index.js` with vendored libraries (`vendor/h5p-libraries/`), and the
build makes the archives Moodle-compatible:

- **No directory entries.** Moodle's H5P validator checks every ZIP entry against its
  file-extension whitelist and rejects directory entries with `not-in-whitelist`.
- **Whitelist check at build time.** `verifyPackage()` fails the build on a directory entry,
  a junk file (`__MACOSX`, `.DS_Store`, …) or an extension outside Moodle's whitelist
  (`MOODLE_ALLOWED_EXTENSIONS` in `index.js`).
- **Dependency closure.** The packages contain all eight libraries Question Set and Multiple
  Choice need.

Question Set has no language switcher and an `.h5p` holds one content tree, so the switcher
is a small HTML page (`dist/preview/`) that mounts one of the four packages with
[h5p-standalone](https://github.com/tunapanda/h5p-standalone). In Moodle, use the four
separate files.

### How the library container works

At start-up, `docker/entrypoint.sh` extracts each `library/*.h5p` (mounted read-only) to
`/library/dropin/<slug>`, then merges those entries with the built-in ones
(`builtin.json`) into `/library/index.json`. Packages are isolated: each plays with the
libraries bundled inside it, so two files can use different library versions.

### Project layout

```text
course/                      published course packages (downloaded by teachers)
src/course/                  course sources (h5p-author), diagrams.js, media/
src/quiz.json, src/ui.json   network quiz content
src/preview/, src/library/   quiz preview page and library page
brand/ulysseus/              Ulysseus brand essentials and tokens
.agents/skills/, .claude/skills/  project skill: Ulysseus style (OpenCode, Claude Code)
AGENTS.md, CLAUDE.md         instructions for AI agents in this folder
index.js                     quiz build (packages, preview, library page)
scripts/build-course.js      course build (h5p-author), adds it to the library
serve.js                     local static server
compose.yaml, docker/        nginx container, entrypoint, config
vendor/h5p-libraries/        vendored libraries for the quiz
library/                     your .h5p files (not committed)
dist/                        build output (not committed)
```

### Scripts

| Script | Description |
| --- | --- |
| `npm run build` | Rebuild `dist/`: quiz, course, preview, library |
| `npm run build:course` | Rebuild only the course packages (after `node index.js`) |
| `npm run course:publish` | Build, and copy the course packages to `course/` for teachers |
| `npm run diagrams` | Regenerate the course diagrams and cover (Inkscape) |
| `npm run preview` | Build, then serve `dist/` on port 8080 |
| `npm run serve` | Serve an existing `dist/` on port 8080 |
| `npm run docker:up` | `docker compose up --build` |
| `npm run docker:down` | `docker compose down` |
