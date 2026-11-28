# Cell Counter

Keyboard-driven haematology cell counter with audio feedback, for counting without looking at the
screen. Configurable keys, limits and sounds; WBC/NRBC results; works offline once loaded.
See [DOCS.md](DOCS.md).

## Install

Settings → Apps → App store → ⋮ → Repositories → add `https://github.com/bitosome/ha-cellcounter`,
then install **Cell Counter**.

## Develop

- `npm test` — counting, validation, results and CSV (no dependencies).
- `python -m unittest discover -s cellcounter/tests -v` — server.
- `PORT=8199 python3 cellcounter/app/server.py` and open http://127.0.0.1:8199/.

The frontend is plain ES modules in `cellcounter/app/static/` (no build step): `core.js` holds
the counting rules, `audio.js` the sounds, `storage.js` persistence and `app.js` the interface.
