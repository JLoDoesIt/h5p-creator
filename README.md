# H5P Network Quiz (EN / FR / IT / DE)

A 20-question multiple-choice quiz about network layers and protocols, built on
H5P Question Set + Multiple Choice. The same quiz is available in English,
French, Italian and German.

The repository produces:

- Four upload-ready Moodle/H5P packages (`dist/network-layers-protocols-<lang>.h5p`).
- A preview page with a single-page language switcher (`dist/preview/`).
- A library page listing the four quizzes plus any `.h5p` file you drop into
  `./library` (`dist/library/`).
- An nginx container that serves everything (`compose.yaml`).

## Requirements

- Node.js 18+ and npm (for the build and the local preview).
- Docker + Docker Compose v2 (optional, for the nginx container).

## Quick start (local)

```sh
npm install
npm run build
npm run preview
```

- Preview with language switcher: <http://localhost:8080/preview/>
- Library: <http://localhost:8080/library/>
- Packages: <http://localhost:8080/network-layers-protocols-en.h5p> (same for `fr`, `it`, `de`)

`npm run preview` rebuilds first. Use `npm run serve` to serve an existing
`dist/` without rebuilding.

## Docker

```sh
docker compose up --build -d
```

- Site: <http://localhost:8080/> (redirects to `/preview/`)
- Library: <http://localhost:8080/library/>
- Change the host port with `H5P_PORT=9090 docker compose up --build -d`.

The image is a multi-stage build: Node builds `dist/`, then nginx serves it. No
Node installation is needed on the host.

### Drop-in `.h5p` library

Put any `.h5p` file into `./library` on the host:

```text
library/
  my-presentation.h5p
  01-quiz.h5p
```

Then restart the container so the entrypoint can rescan the folder:

```sh
docker compose restart
```

Each package is extracted to its own folder under `/library/dropin/<slug>` and
listed on `/library/`. Packages are isolated: a package uses the H5P libraries
bundled inside it, so two files can depend on different library versions.

Notes:

- The mount is read-only and the extracted copy lives inside the container.
  Removing a file from `./library` and restarting removes it from the listing.
- If an `.h5p` export does not bundle its H5P libraries (some h5p.org exports
  omit them), that item will fail to render. Re-export it with libraries
  included, or add the matching library folders to the package.
- The scan runs once at container start, not while it is running.

## Moodle 4.x upload

Upload any of the four files from `dist/` in Moodle's H5P content bank or as an
H5P activity. They pass at 70%, allow retries and show solutions after each
attempt.

The build writes Moodle-compatible archives:

- **No directory entries.** `adm-zip`'s `addLocalFolder()` used to add entries
  such as `H5P.Video-1.6/scripts/`. Moodle's H5P validator checks every ZIP
  entry against its file-extension whitelist and rejects those directory
  entries with `not-in-whitelist`. The build now writes file entries only.
- **Whitelist check at build time.** `verifyPackage()` fails the build if an
  entry is a directory, a junk file (`__MACOSX`, `.DS_Store`, …) or has an
  extension outside Moodle's whitelist. The list lives in
  `MOODLE_ALLOWED_EXTENSIONS` in `index.js`; update it if a future Moodle
  release changes the whitelist.
- **Dependency closure.** The packages contain all eight libraries required by
  Question Set and Multiple Choice (`FontAwesome`, `H5P.Video`,
  `H5P.JoubelUI`, `H5P.Transition`, `H5P.FontIcons`, `H5P.Question`,
  `H5P.MultiChoice`, `H5P.QuestionSet`).

If Moodle reports another `not-in-whitelist` file, the build will now fail
before you upload, naming the exact entry.

## Editing content

All text is generated from two source files:

| File | Contents |
| --- | --- |
| `src/quiz.json` | 20 questions, answers, correct flags, explanations and the pass percentage, with `en`/`fr`/`it`/`de` strings |
| `src/ui.json` | Localized H5P interface strings (buttons, progress, result page, overall feedback) |

After editing either file:

```sh
npm run build
```

With Docker, rebuild the image:

```sh
docker compose up --build -d
```

`src/preview/` and `src/library/` hold the static wrapper pages.

## Why the switcher is not a single H5P file

H5P Question Set has no built-in language switcher, and an `.h5p` package
describes one content tree. The language switcher is therefore a small HTML
page (`dist/preview/`) that mounts one of four Question Set packages with
[h5p-standalone](https://github.com/tunapanda/h5p-standalone). For Moodle, use
the four separate `.h5p` files; put them in separate activities or use a Moodle
language filter if you need per-course-language selection.

## Project layout

```text
index.js                     build script (params, packages, preview, library)
serve.js                     local static server
compose.yaml                 nginx container
docker/Dockerfile            multi-stage Node -> nginx image
docker/nginx.conf            static serving, caching, /library/index.json
docker/entrypoint.sh         extracts ./library/*.h5p, rebuilds index.json
src/quiz.json                questions and answers (4 languages)
src/ui.json                  localized H5P UI strings
src/preview/                 language-switcher page
src/library/                 H5P library page
vendor/h5p-libraries/        vendored H5P libraries used in the packages
library/                     drop-in .h5p files (mounted into the container)
dist/                        build output (not committed)
```

## Scripts

| Script | Description |
| --- | --- |
| `npm run build` | Rebuild `dist/` (packages, preview, library) |
| `npm run preview` | Build, then serve `dist/` on port 8080 |
| `npm run serve` | Serve an existing `dist/` on port 8080 |
| `npm run docker:up` | `docker compose up --build` |
| `npm run docker:down` | `docker compose down` |
