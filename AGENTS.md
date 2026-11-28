# ha-cellcounter

Supervisor app (slug `cellcounter`) serving a static, keyboard-driven haematology cell counter:
ingress panel **Cell Counter**, and public hostname `cellcounter.bitosome.eu` through the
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

- The server stores nothing and accepts only GET/HEAD for a fixed in-memory file list. Keep it that
  way: lab data must stay in the browser. Any server-side storage needs authentication first.
- Counting rules belong in `static/core.js` (pure, tested). The interface only turns events into sound and display.
- Keys are `KeyboardEvent.code` values (physical keys, Num Lock-independent). Never switch to `key`.
- Insert user text with text nodes only; keep the CSP free of `unsafe-inline`.
- Stored data shape changes: bump `SCHEMA_VERSION` in `core.js` and migrate in `storage.js`.
- Checks: `npm test` and `python -m unittest discover -s cellcounter/tests -v`.
- Release: bump `cellcounter/config.yaml` `version`, `CHANGELOG.md` and the cache name in `static/sw.js`.
