# Cell Counter

Keyboard-driven haematology cell counter with audio feedback, for counting without looking at the
screen. Configurable keys, limits and sounds saved to each lab user's account; WBC/NRBC results;
admin console in the Home Assistant sidebar; works offline once loaded.
See [DOCS.md](DOCS.md).

## Install

Settings → Apps → App store → ⋮ → Repositories → add `https://github.com/bitosome/ha-cellcounter`,
then install **Cell Counter**.

## Develop

- `npm test` — counting, validation, results and CSV (no dependencies).
- `python -m unittest discover -s cellcounter/tests -v` — server.
- `PORT=8199 CELLCOUNTER_DATA=/tmp/cc python3 cellcounter/app/server.py` and open http://127.0.0.1:8199/
  (the admin console needs Home Assistant ingress; the server tests simulate it).

The frontend is plain ES modules in `cellcounter/app/static/` (no build step): `core.js` holds
the counting rules, `audio.js` the sounds, `storage.js` browser storage, `app.js` the interface and account sync, `admin.js` the admin console.
Server: `server.py` (routes), `accounts.py` (users, sessions), `hass.py` (HA admin check).
