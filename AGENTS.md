# Instructions for AI agents in this project

This project builds H5P activities for Ulysseus European University. Teachers work here with
OpenCode or Claude Code; `CLAUDE.md` imports this file for Claude Code.

- To create or change an H5P activity, use the `h5p-author` skill (and `h5p-verify` to check
  it). Never zip an `.h5p` by hand.
- Apply the Ulysseus brand with the project skill `ulysseus-h5p-style`
  (`.agents/skills/ulysseus-h5p-style/SKILL.md` for OpenCode,
  `.claude/skills/ulysseus-h5p-style/SKILL.md` for Claude Code; the two files are
  identical). The brand essentials are in `brand/ulysseus/BRAND.md`, the full token set in
  `brand/ulysseus/tokens.json`.
- Save finished `.h5p` files in `library/`. The teacher then runs `docker compose restart`
  and opens `http://localhost:8080/library/`.
- Never print, store or commit API keys.
