# ha-cellcounter

Supervisor app (slug `cellcounter`): keyboard-driven haematology cell counter with lab user accounts.
Ingress panel **Cell Counter users** (HA admins: account admin console), and public hostname `cellcounter.bitosome.eu` through the
Cloudflared app (`http://89775bfc-cellcounter:8099`).

<!-- workspace-pointer -->
## Shared workspace rules

Part of the bitosome Home Assistant workspace. Shared rules, access (SSH, ha-mcp) and processes
are in `../AGENTS.md` (the workspace entry point) and `../home-assistant-knowledge/`; they take
precedence over this file.

- Edit and release from this checkout; never patch production directly.
- Push, release, app install/update, Cloudflared changes and restarts need the owner's explicit approval.
- After a release or install, update `docs/current-state.md` and `docs/changelog.md` in the knowledge repo.

## Repo rules

- Accounts: `app/accounts.py` (scrypt hashes, hashed session tokens, per-user JSON files in `/data/users`, atomic writes). Only profiles and settings are stored server-side; counts and results stay in the browser. Ask the owner before storing anything more (results contain sample IDs).
- Admin API (`/admin/api/*`, `admin.html`) is served only to the ingress gateway `172.30.32.2` AND an HA admin verified via `hass.AdminChecker` (WebSocket `config/auth/list`). Never trust `X-Remote-User-*` from any other source.
- Mutating API calls require `X-Requested-With: cellcounter` (CSRF guard); keep CORS off.
- Interface text: wrap every user-visible string in `t("English text")` (`static/i18n.js`) and add its Estonian translation to `ET`; placeholders `{name}`. `tests/i18n.test.mjs` fails on a missing translation, a mismatched placeholder, a bare string passed to a UI helper, or a variable named `t`. Module-level label constants are translated where they are used. The admin console is English only.
- Feedback (`app/feedback.py`, `/data/feedback.json`): signed-in users only, rate-limited; admin API lists, marks done, deletes. The LLM prompt fences user text in `<feedback>` tags as data.
- Training interpretation (`static/interpret.js`): teaching aid only. Keep it out of Copy/CSV/Print, keep the disclaimer, and never present it as a diagnosis or add it to reports (EU IVDR). Every rule needs a cited source and a test in `tests/interpret.test.mjs`; texts go through `tr()` and need Estonian.
- Morphology checklist (`static/morphology.js`): finding ids are stored in results; never rename or reuse an id. Grades follow ICSH 2015; names go through `tr()` and need Estonian.
- A cell's second key (`altKey`, `altStep`) logs `[cellId, step]`; plain string log entries mean step 1. Use `core.keyAction`, not `cellForKey`, to resolve keys.
- PDF report (`static/pdf.js`, `static/pdfwidths.js`): own writer, Helvetica core font with WinAnsi encoding and Adobe AFM widths, no embedded fonts or libraries. Characters outside WinAnsi are replaced (`REPLACE`) or become "?"; superscript digits are drawn raised. Never add the training interpretation to the PDF.
- Correct keys (`profile.correctKeys`): Correct, then a cell key → `core.correctCell` (removes the most recent log entry of that cell, ×N entries become ×N−1). The waiting state lives in the interface (`state.correcting`), not in the session. Older profiles get the preset's Correct key in `normalizeProfile` only when it is free.
- Comments and morphology are stored on the session and the result (`comment`, `morph`) in the browser only, never on the server.
- Counting rules belong in `static/core.js` (pure, tested). The interface only turns events into sound and display.
- Keys are `KeyboardEvent.code` values (physical keys, Num Lock-independent). Never switch to `key`.
- Insert user text with text nodes only; keep the CSP free of `unsafe-inline`.
- Stored data shape changes: bump `SCHEMA_VERSION` in `core.js` and migrate in `storage.js`.
- Checks: `npm test` and `python -m unittest discover -s cellcounter/tests -v`. Server tests use `make_server(..., gateway=..., accounts=...)` to simulate ingress.
- Release: bump `cellcounter/config.yaml` `version`, `CHANGELOG.md` and the cache name in `static/sw.js`.
