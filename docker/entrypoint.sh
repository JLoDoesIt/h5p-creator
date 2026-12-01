#!/bin/sh
# Extract .h5p files from the mounted /library folder and rebuild the library
# index. Then hand control to nginx (or whatever CMD was passed).
set -eu

LIBRARY_SRC="${LIBRARY_SRC:-/library}"
WEB_ROOT="${WEB_ROOT:-/usr/share/nginx/html}"
LIBRARY_WEB="${WEB_ROOT}/library"
DROPIN_WEB="${LIBRARY_WEB}/dropin"

umask 022

log() {
    printf '[h5p] %s\n' "$*"
}

slugify() {
    printf '%s' "$1" \
        | tr '[:upper:]' '[:lower:]' \
        | sed -e 's/[^a-z0-9]\{1,\}/-/g' -e 's/^-//' -e 's/-$//'
}

mkdir -p "$LIBRARY_WEB"
rm -rf "$DROPIN_WEB"
mkdir -p "$DROPIN_WEB"

# The build writes builtin.json (the bundled quizzes). Recreate index.json from
# it so removals and renames in /library are reflected after a restart.
if [ ! -f "${LIBRARY_WEB}/builtin.json" ]; then
    printf '[]\n' > "${LIBRARY_WEB}/builtin.json"
fi

entries_file="$(mktemp)"
printf '[]\n' > "$entries_file"
dropin_count=0

for file in "$LIBRARY_SRC"/*.h5p "$LIBRARY_SRC"/*.H5P; do
    [ -f "$file" ] || continue

    name="$(basename "$file")"
    base="${name%.*}"
    slug="$(slugify "$base")"
    [ -n "$slug" ] || slug="content"

    target="${DROPIN_WEB}/${slug}"
    suffix=2
    while [ -e "$target" ]; do
        target="${DROPIN_WEB}/${slug}-${suffix}"
        suffix=$((suffix + 1))
    done
    slug="$(basename "$target")"

    mkdir -p "$target"

    if ! unzip -q -o "$file" -d "$target" 2>/dev/null; then
        log "WARN: could not extract ${name}, skipping"
        rm -rf "$target"
        continue
    fi

    # Some .h5p files wrap everything in one top-level folder. Flatten it.
    if [ ! -f "${target}/h5p.json" ]; then
        nested="$(find "$target" -mindepth 2 -maxdepth 2 -name h5p.json -print -quit 2>/dev/null || true)"
        if [ -n "$nested" ]; then
            nested_dir="$(dirname "$nested")"
            for item in "$nested_dir"/* "$nested_dir"/.[!.]* "$nested_dir"/..?*; do
                [ -e "$item" ] || continue
                mv "$item" "$target"/
            done
            rmdir "$nested_dir" 2>/dev/null || true
        fi
    fi

    if [ ! -f "${target}/h5p.json" ]; then
        log "WARN: ${name} has no h5p.json, skipping"
        rm -rf "$target"
        continue
    fi

    title="$(jq -r '.title // empty' "${target}/h5p.json" 2>/dev/null || true)"
    [ -n "$title" ] || title="$base"
    language="$(jq -r '.language // .defaultLanguage // empty' "${target}/h5p.json" 2>/dev/null || true)"
    main_library="$(jq -r '.mainLibrary // empty' "${target}/h5p.json" 2>/dev/null || true)"

    entry="$(jq -n \
        --arg id "$slug" \
        --arg title "$title" \
        --arg language "$language" \
        --arg mainLibrary "$main_library" \
        --arg h5pJsonPath "./dropin/${slug}" \
        --arg librariesPath "./dropin/${slug}" \
        --arg source "drop-in" \
        --arg file "$name" \
        '{id: $id, title: $title, language: $language, mainLibrary: $mainLibrary, h5pJsonPath: $h5pJsonPath, librariesPath: $librariesPath, source: $source, file: $file}')"

    jq --argjson entry "$entry" '. + [$entry]' "$entries_file" > "${entries_file}.new"
    mv "${entries_file}.new" "$entries_file"

    dropin_count=$((dropin_count + 1))
    log "Added ${name} as \"${title}\""
done

jq -s '.[0] + .[1]' "${LIBRARY_WEB}/builtin.json" "$entries_file" > "${LIBRARY_WEB}/index.json"
rm -f "$entries_file"

total="$(jq 'length' "${LIBRARY_WEB}/index.json")"
log "Library ready: ${dropin_count} drop-in file(s), ${total} item(s) total"

exec "$@"
