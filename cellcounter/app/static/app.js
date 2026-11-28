// Cell Counter interface. Counting rules live in core.js, sounds in audio.js,
// persistence in storage.js. All user text is inserted as text nodes, never HTML.
import * as core from "./core.js";
import { Feedback, SOUND_LABELS, TONE_COUNT, cellPitch, toneName } from "./audio.js";
import * as store from "./storage.js";

const feedback = new Feedback();

const state = {
  profiles: [],
  settings: { ...store.DEFAULT_SETTINGS },
  history: [],
  user: null,          // signed-in username
  authed: false,
  config: { signup: true, codeRequired: false },
  sync: { rev: 0, timer: null, status: "saved" },
  session: null,
  view: "count",
  armed: false,
  paused: false,       // window lost focus during a count
  audioLost: false,    // the audio output stopped during a count
  lastKeyAt: Object.create(null),
  lastCell: null,
  draft: null,         // working copy of the active profile in Settings
  editId: null,
  editErrors: [],
  capture: null,       // { cell: id } or { undo: index } while recording a key
  testing: false,      // key test mode in Settings
  testLog: [],
  tourTimers: [],
  historyView: null,
  wakeLock: null,
};

// ---------------------------------------------------------------- helpers

function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k === "class") el.className = v;
    else if (k === "text") el.textContent = v;
    else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k === "style") for (const [sk, sv] of Object.entries(v)) el.style.setProperty(sk, sv);
    else if (k === "value" || k === "checked" || k === "selected") el[k] = v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const c of children.flat()) {
    if (c === null || c === undefined || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}

const $ = (id) => document.getElementById(id);
const clone = (o) => JSON.parse(JSON.stringify(o));
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`);

function activeProfile() {
  return state.profiles.find((p) => p.id === state.settings.activeProfile) || state.profiles[0];
}

function inProgress() {
  return !!state.session && state.session.log.length > 0 && !state.session.finishedAt;
}

function saveSettings() {
  store.saveSettings(state.settings);
  applyAudioSettings();
  scheduleSync();
}

function saveProfiles() {
  store.saveProfiles(state.profiles);
  scheduleSync();
}

function applyAudioSettings() {
  const s = state.settings;
  feedback.configure({ volume: s.volume, clickVolume: s.clickVolume, alertVolume: s.alertVolume, timbre: s.timbre, keepAwake: s.keepAwake });
}

function announce(text) {
  const live = $("live");
  live.textContent = "";
  setTimeout(() => { live.textContent = text; }, 30);
}

function toast(text) {
  const t = $("toast");
  t.textContent = text;
  t.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => { t.hidden = true; }, 3200);
}

function download(name, type, content) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = h("a", { href: url, download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = h("textarea", { value: text, readonly: true });
    document.body.append(ta);
    ta.select();
    document.execCommand("copy");
    ta.remove();
  }
  toast("Copied to the clipboard");
}

/** Buttons keep focus after a click, so Space or Enter would press them again during a count. */
function releaseFocus() {
  const a = document.activeElement;
  if (a && a !== document.body && typeof a.blur === "function") a.blur();
}

function applyTheme() {
  document.documentElement.dataset.theme = state.settings.theme;
}

/** Play a sound from a click (unlocks audio first). */
async function preview(fn) {
  await feedback.unlock();
  fn();
}

function cellClick(profile, cellId) {
  const mode = state.settings.keyTick;
  if (mode === "off") return;
  feedback.tick(mode === "pitch" ? cellPitch(core.toneOf(profile, cellId)) : 1200);
}

// ---------------------------------------------------------------- sound status

function updateSoundStatus(st = feedback.state) {
  const b = $("sound");
  if (!b) return;
  const on = st === "running";
  b.className = `soundstate appctl ${on ? "on" : "off"}`;
  b.textContent = on ? "Sound on" : "Sound off — click to turn on";
  b.title = on ? "Click to play the ready chime" : "Browsers start sound only after a click or key press";
  if (!on && state.armed && inProgress() && state.view === "count" && st !== "off") {
    state.audioLost = true;
    feedback.unlock();
    updateOverlay();
  }
}

feedback.onstate = (st) => {
  updateSoundStatus(st);
  if (st === "running" && state.audioLost) {
    state.audioLost = false;
    updateOverlay();
  }
};

// ---------------------------------------------------------------- session

function ensureSession() {
  const p = activeProfile();
  if (!state.session || state.session.profileId !== p.id) {
    state.session = core.newSession(p);
    store.saveSession(state.session);
  }
}

function newCount() {
  state.session = core.newSession(activeProfile());
  state.lastCell = null;
  store.saveSession(state.session);
  renderCount();
}

function setActiveProfile(id) {
  if (id === state.settings.activeProfile) return true;
  if (inProgress() && !confirm("Switching profile discards the current count. Continue?")) return false;
  state.settings.activeProfile = id;
  saveSettings();
  state.session = null;
  state.lastCell = null;
  state.draft = null;
  state.capture = null;
  populateProfileSelect();
  return true;
}

async function arm({ chime = false } = {}) {
  await feedback.unlock();
  applyAudioSettings();
  if (!state.armed) {
    state.armed = true;
    requestWakeLock();
  }
  if (chime) feedback.play("ready");
  state.paused = false;
  state.audioLost = !feedback.ready && inProgress();
  updateOverlay();
}

async function requestWakeLock() {
  try {
    if ("wakeLock" in navigator && !state.wakeLock) {
      state.wakeLock = await navigator.wakeLock.request("screen");
      state.wakeLock.addEventListener("release", () => { state.wakeLock = null; });
    }
  } catch { /* not supported or refused; only keeps the screen on */ }
}

function recordFinished(profile) {
  const s = state.session;
  const entry = {
    id: uid(),
    finishedAt: s.finishedAt,
    finishedEarly: s.finishedEarly,
    profile: clone(profile),
    counts: { ...s.counts },
    sampleId: s.sampleId || "",
    wbc: s.wbc ?? null,
  };
  state.session = { ...s, entryId: entry.id };
  state.history.unshift(entry);
  store.saveHistory(state.history);
}

function dropEntry(entryId) {
  if (!entryId) return;
  state.history = state.history.filter((e) => e.id !== entryId);
  store.saveHistory(state.history);
}

function applyResult(result, profile) {
  const wasFinished = !!state.session.finishedAt;
  const oldEntry = state.session.entryId;
  state.session = { ...result.session };
  const s = state.settings;
  const sounds = profile.sounds;
  const evs = result.events;
  const alert = evs.some((e) => e.type !== "count");
  for (const ev of evs) {
    const c = ev.cellId ? profile.cells.find((x) => x.id === ev.cellId) : null;
    switch (ev.type) {
      case "count":
        state.lastCell = ev.cellId;
        // A milestone or completion sound replaces the click, so it is never masked.
        if (!alert) cellClick(profile, ev.cellId);
        flashTile(ev.cellId);
        break;
      case "milestone":
        feedback.play(ev.sound);
        if (s.voiceMilestones) feedback.speak(String(ev.total));
        announce(`${ev.total} counted`);
        break;
      case "warning":
        feedback.play(sounds.warning);
        if (s.voiceMilestones) feedback.speak(`${ev.remaining} left`);
        break;
      case "complete":
        feedback.play(sounds.complete);
        if (s.voiceComplete) feedback.speak("Count complete");
        announce(`Count complete, ${ev.total} cells`);
        break;
      case "cellLimit":
        feedback.play(sounds.cellLimit);
        if (s.voiceMilestones && c) feedback.speak(`${c.abbr} limit`);
        break;
      case "rejected":
        feedback.play(sounds.rejected);
        if (ev.reason === "cellLimit" && c) announce(`${c.name} is at its limit`);
        break;
      case "unmapped":
        feedback.play(sounds.unmapped);
        break;
      case "undo":
        state.lastCell = ev.cellId;
        feedback.play(sounds.undo);
        if (s.voiceUndo && c) feedback.speak(`Undo ${c.name}`);
        flashTile(ev.cellId, "undo");
        break;
      default:
    }
  }
  const nowFinished = !!state.session.finishedAt;
  if (wasFinished && !nowFinished) {
    dropEntry(oldEntry);
    state.session.entryId = null;
  }
  if (!wasFinished && nowFinished) recordFinished(profile);
  store.saveSession(state.session);
  if (wasFinished !== nowFinished) renderCount();
  else updateCount();
}

// ---------------------------------------------------------------- keyboard

const FORM_TAGS = /^(INPUT|TEXTAREA|SELECT)$/;
const MODIFIER_CODES = /^(Shift|Control|Alt|Meta|CapsLock|NumLock|Fn|OS)/;

function onKeyDown(e) {
  if (!state.authed || !$("dialog").hidden) return;
  if (state.capture) {
    recordKey(e);
    return;
  }
  if (state.testing) {
    testKey(e);
    return;
  }
  if (state.view !== "count") return;
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const t = e.target;
  if (t && (t.isContentEditable || FORM_TAGS.test(t.tagName))) {
    if (e.key === "Escape" || e.key === "Enter") t.blur();
    return;
  }
  const p = activeProfile();
  const code = e.code;
  const mapped = p.undoKeys.includes(code) || !!core.cellForKey(p, code);
  if (!mapped) {
    if (inProgress() && !MODIFIER_CODES.test(code) && !core.RESERVED_KEYS.has(code) && !e.repeat) {
      feedback.play(p.sounds.unmapped);
    }
    return;
  }
  e.preventDefault();
  if (e.repeat && state.settings.ignoreRepeat) return;
  const now = performance.now();
  const gap = state.settings.debounceMs;
  if (gap > 0 && now - (state.lastKeyAt[code] || -Infinity) < gap) return;
  state.lastKeyAt[code] = now;
  if (!state.armed || state.paused || !feedback.ready) arm();
  const result = core.handleKey(p, state.session, code, Date.now());
  if (result) applyResult(result, p);
}

/** Settings → Cells & keys → Record: the next key press becomes the mapping. */
function recordKey(e) {
  e.preventDefault();
  e.stopPropagation();
  if (e.repeat || MODIFIER_CODES.test(e.code)) return;
  const target = state.capture;
  state.capture = null;
  if (e.code === "Escape") {
    renderSettings();
    return;
  }
  if (core.RESERVED_KEYS.has(e.code)) {
    feedback.play("buzz");
    toast(`${core.keyLabel(e.code)} is reserved for using the page. Choose another key.`);
    renderSettings();
    return;
  }
  const { profile, moved } = core.assignKey(state.draft, target, e.code);
  state.draft = profile;
  const saved = commitDraft();
  // Confirm with the sound this key will make while counting.
  if (target.cell !== undefined) cellClick(state.draft, target.cell);
  else feedback.play(state.draft.sounds.undo);
  const name = target.cell !== undefined ? (state.draft.cells.find((c) => c.id === target.cell) || {}).name : "Undo";
  let msg = `${core.keyLabel(e.code)} → ${name || "cell"}`;
  if (moved) msg += `. ${moved.name} moved to ${moved.to ? core.keyLabel(moved.to) : "no key — record one"}`;
  if (!saved) msg += ". Not saved yet: see the problems listed.";
  toast(msg);
  renderSettings();
}

/** Settings → Cells & keys → Test keys: shows and sounds each key, counts nothing. */
function testKey(e) {
  if (e.ctrlKey || e.metaKey || e.altKey || MODIFIER_CODES.test(e.code) || e.code === "Tab") return;
  e.preventDefault();
  if (e.code === "Escape") {
    stopTest();
    return;
  }
  if (e.repeat && state.settings.ignoreRepeat) return;
  const p = state.draft || activeProfile();
  const c = core.cellForKey(p, e.code);
  let text;
  let kind;
  if (c) {
    cellClick(p, c.id);
    text = c.name;
    kind = "cell";
  } else if (p.undoKeys.includes(e.code)) {
    feedback.play(p.sounds.undo);
    text = "Undo last cell";
    kind = "undo";
  } else {
    feedback.play(p.sounds.unmapped);
    text = "Not assigned";
    kind = "none";
  }
  state.testLog.unshift({ key: core.keyLabel(e.code), text, kind });
  state.testLog = state.testLog.slice(0, 8);
  for (const row of document.querySelectorAll("tr[data-cellrow]")) {
    row.classList.toggle("tested", !!c && row.dataset.cellrow === c.id);
  }
  drawTestLog();
}

function startTest() {
  state.capture = null;
  state.testing = true;
  state.testLog = [];
  preview(() => feedback.play("ready"));
  releaseFocus();
  renderSettings();
}

function stopTest() {
  state.testing = false;
  for (const row of document.querySelectorAll("tr.tested")) row.classList.remove("tested");
  renderSettings();
}

function drawTestLog() {
  const box = $("testlog");
  if (!box) return;
  box.replaceChildren(...(state.testLog.length
    ? state.testLog.map((t, i) => h("div", { class: `testrow ${t.kind} ${i === 0 ? "latest" : ""}` }, h("kbd", { text: t.key }), h("span", { text: t.text })))
    : [h("div", { class: "hint", text: "Press any key. Nothing is counted." })]));
}

function onBlur() {
  if (state.view === "count" && inProgress() && state.armed) {
    state.paused = true;
    if (state.settings.focusAlarm) feedback.play("alarm");
    updateOverlay();
  }
}

function onFocus() {
  if (state.paused) {
    state.paused = false;
    feedback.play("blip");
    updateOverlay();
  }
}

// ---------------------------------------------------------------- count view

function updateOverlay() {
  const o = $("overlay");
  const p = activeProfile();
  const show = state.view === "count" && (state.paused || state.audioLost || !state.armed);
  o.hidden = !show;
  if (!show) return;
  let card;
  if (state.paused) {
    card = [h("h2", { text: "Counting paused" }),
      h("p", { text: "This window stopped receiving key presses (another window or field took focus). Keys pressed meanwhile were not counted." }),
      h("button", { class: "primary big", onclick: () => { arm({ chime: true }); releaseFocus(); }, text: "Click to resume" })];
  } else if (state.audioLost) {
    card = [h("h2", { text: "Sound stopped" }),
      h("p", { text: "The browser paused the audio output (for example after headphones were unplugged). Counts are kept." }),
      h("button", { class: "primary big", onclick: () => { arm({ chime: true }); releaseFocus(); }, text: "Turn sound back on" })];
  } else {
    card = [h("h2", { text: p.name }),
      h("p", { text: "Click Start to turn on sound; you will hear a short chime. Keep this window in front while you count." }),
      h("button", { class: "primary big", onclick: () => { arm({ chime: true }); releaseFocus(); }, text: "Start" }),
      h("p", { class: "hint", text: "Change keys and sounds in Settings → Cells & keys." })];
  }
  o.replaceChildren(h("div", { class: "overlay-card" }, card));
}

function flashTile(cellId, kind = "hit") {
  const tile = document.querySelector(`.tile[data-cell="${CSS.escape(cellId)}"]`);
  if (!tile) return;
  tile.classList.remove("hit", "undo");
  void tile.offsetWidth; // restart the animation
  tile.classList.add(kind);
}

function renderCount() {
  ensureSession();
  const p = activeProfile();
  const s = state.session;
  const root = $("view-count");
  const total = core.totalOf(p, s.counts);
  const finished = !!s.finishedAt;

  const sample = h("input", {
    id: "sample", class: "sample", type: "text", maxlength: "40", autocomplete: "off", spellcheck: "false",
    placeholder: "Sample / slide ID (no patient names)", value: s.sampleId || "",
    oninput: (e) => { state.session.sampleId = e.target.value.slice(0, 40); store.saveSession(state.session); syncEntry(); },
  });

  const bar = h("section", { class: "countbar noprint", "aria-label": "Count status" },
    h("div", { class: "total" },
      h("span", { id: "total", class: "total-n", text: total }),
      h("span", { class: "total-of", text: p.limit ? `/ ${p.limit}` : "counted" })),
    h("div", { class: "barwrap" },
      h("div", { class: "progress", role: "progressbar", "aria-valuemin": "0", "aria-valuemax": String(p.limit || total || 1), "aria-valuenow": String(total) },
        h("div", { id: "progress", class: "progress-fill" })),
      h("div", { class: "status-line" },
        h("span", { id: "status", class: `status ${finished ? "done" : ""}` }),
        h("span", { id: "last", class: "last" }))),
    h("div", { class: "actions" },
      sample,
      h("button", { onclick: () => { applyResult(core.undo(p, state.session), p); releaseFocus(); }, title: `Undo (${p.undoKeys.map(core.keyLabel).join(" or ")})`, text: "Undo" }),
      !finished && h("button", {
        onclick: () => {
          releaseFocus();
          if (!state.session.log.length) return;
          if (!p.limit || confirm("Stop this count before reaching the limit?")) {
            state.session = core.finishEarly(state.session);
            recordFinished(p);
            store.saveSession(state.session);
            feedback.play(p.sounds.complete);
            renderCount();
          }
        },
        text: p.limit ? "Stop early" : "Finish",
      }),
      h("button", {
        class: finished ? "primary" : "danger",
        onclick: () => {
          releaseFocus();
          if (!inProgress() || confirm("Discard the current count and start again?")) newCount();
        },
        text: finished ? "New count" : "Reset",
      })));

  const grid = h("section", { class: "grid noprint", "aria-label": "Cell types" },
    p.cells.map((c) => h("div", {
      class: `tile ${c.inTotal ? "" : "excluded"}`, "data-cell": c.id, style: { "--cell": c.color },
    },
    h("div", { class: "tile-top" },
      h("kbd", { text: core.keyLabel(c.key) }),
      h("span", { class: "tile-abbr", text: c.abbr })),
    h("div", { class: "tile-count", "data-count": "" }),
    h("div", { class: "tile-name", text: c.name }),
    h("div", { class: "tile-pct", "data-pct": "" }))));

  root.replaceChildren(bar, grid);
  if (finished) {
    const entry = state.history.find((e) => e.id === s.entryId);
    if (entry) root.append(renderResults(entry, true));
  }
  updateCount();
  updateOverlay();
}

function updateCount() {
  const p = activeProfile();
  const s = state.session;
  const total = core.totalOf(p, s.counts);
  const t = $("total");
  if (!t) return;
  t.textContent = total;
  const pct = p.limit ? Math.min(100, (total / p.limit) * 100) : 0;
  $("progress").style.width = `${pct}%`;
  const status = s.finishedAt
    ? (s.finishedEarly ? "Stopped early" : "Complete")
    : (s.log.length ? (p.limit ? `${p.limit - total} to go` : "Counting") : "Ready");
  $("status").textContent = status;
  const last = p.cells.find((c) => c.id === state.lastCell);
  $("last").textContent = last ? `Last: ${last.name}` : "";
  for (const c of p.cells) {
    const tile = document.querySelector(`.tile[data-cell="${CSS.escape(c.id)}"]`);
    if (!tile) continue;
    const n = s.counts[c.id] || 0;
    tile.querySelector("[data-count]").textContent = c.limit ? `${n}/${c.limit}` : n;
    tile.querySelector("[data-pct]").textContent = total
      ? `${((n / total) * 100).toFixed(1)} %${c.inTotal ? "" : " /100"}`
      : (c.inTotal ? "" : "not in total");
    tile.classList.toggle("atlimit", c.limit !== null && n >= c.limit);
  }
}

// ---------------------------------------------------------------- results

function syncEntry() {
  const s = state.session;
  if (!s || !s.entryId) return;
  const e = state.history.find((x) => x.id === s.entryId);
  if (!e) return;
  e.sampleId = s.sampleId || "";
  e.wbc = s.wbc ?? null;
  store.saveHistory(state.history);
}

function renderResults(entry, live) {
  const wrap = h("section", { class: "results", "aria-label": "Results" });
  const draw = () => {
    const res = core.results(entry.profile, entry.counts, entry.wbc);
    const rows = res.rows;
    const table = h("table", { class: "restable" },
      h("thead", {}, h("tr", {}, h("th", { text: "Cell" }), h("th", { class: "num", text: "Count" }), h("th", { class: "num", text: "%" }), h("th", { class: "num", text: "×10⁹/L" }))),
      h("tbody", {},
        rows.filter((r) => r.inTotal).map((r) => h("tr", {},
          h("td", { text: r.name }), h("td", { class: "num", text: r.count }), h("td", { class: "num", text: r.pct.toFixed(1) }),
          h("td", { class: "num", text: r.absolute === null ? "" : r.absolute.toFixed(2) }))),
        h("tr", { class: "sum" }, h("td", { text: "Total" }), h("td", { class: "num", text: res.total }), h("td", { class: "num", text: res.total ? "100.0" : "" }), h("td", { class: "num", text: res.wbc === null ? "" : res.wbc })),
        rows.filter((r) => !r.inTotal).map((r) => h("tr", { class: "extra" },
          h("td", { text: r.name }), h("td", { class: "num", text: r.count }), h("td", { class: "num", text: `${r.per100.toFixed(1)} /100` }), h("td", {})))));
    const summary = h("p", { class: "summary" },
      `${entry.profile.name} · ${new Date(entry.finishedAt).toLocaleString()}`,
      entry.finishedEarly ? " · stopped early" : "",
      res.correctedWbc !== null ? h("strong", { text: ` · NRBC-corrected WBC ${res.correctedWbc} ×10⁹/L` }) : "");
    return [summary, table];
  };

  const body = h("div", {});
  const redraw = () => body.replaceChildren(...draw());
  const wbcInput = h("input", {
    type: "number", min: "0", step: "0.01", inputmode: "decimal", class: "wbc", placeholder: "e.g. 7.4",
    value: entry.wbc ?? "",
    oninput: (e) => {
      const v = parseFloat(e.target.value);
      entry.wbc = Number.isFinite(v) && v > 0 ? v : null;
      if (live) { state.session.wbc = entry.wbc; store.saveSession(state.session); }
      store.saveHistory(state.history);
      redraw();
    },
  });
  const sampleInput = live ? null : h("input", {
    type: "text", maxlength: "40", value: entry.sampleId || "", placeholder: "Sample / slide ID",
    oninput: (e) => { entry.sampleId = e.target.value.slice(0, 40); store.saveHistory(state.history); },
  });
  const meta = () => ({ profileName: entry.profile.name, sampleId: entry.sampleId, finishedAt: entry.finishedAt, finishedEarly: entry.finishedEarly, limit: entry.profile.limit });

  wrap.append(
    h("div", { class: "results-head" },
      h("h2", { text: entry.sampleId ? `Results — ${entry.sampleId}` : "Results" }),
      h("div", { class: "results-tools noprint" },
        sampleInput && h("label", {}, "Sample ", sampleInput),
        h("label", {}, "WBC ×10⁹/L ", wbcInput),
        h("button", { onclick: () => copyText(core.reportText(meta(), core.results(entry.profile, entry.counts, entry.wbc))), text: "Copy" }),
        h("button", { onclick: () => download(`cellcount-${(entry.sampleId || "result").replace(/[^\w-]+/g, "_")}.csv`, "text/csv", core.reportCsv([entry])), text: "CSV" }),
        h("button", { onclick: () => window.print(), text: "Print" }))),
    body);
  redraw();
  return wrap;
}

// ---------------------------------------------------------------- settings: shared pieces

function ensureDraft() {
  const p = activeProfile();
  if (!state.draft || state.editId !== p.id) {
    state.editId = p.id;
    state.draft = clone(p);
    state.editErrors = core.validateProfile(p);
  }
}

/** Validate the working copy and save it when valid. Changes take effect at once. */
function commitDraft({ names = false } = {}) {
  const norm = core.normalizeProfile(state.draft);
  norm.id = state.editId;
  const errs = core.validateProfile(norm);
  state.editErrors = errs;
  drawEditStatus();
  if (errs.length) return false;
  const i = state.profiles.findIndex((p) => p.id === state.editId);
  if (i >= 0) state.profiles[i] = norm;
  saveProfiles();
  if (names) populateProfileSelect();
  return true;
}

function drawEditStatus() {
  const box = $("editstatus");
  if (!box) return;
  const errs = state.editErrors;
  box.className = errs.length ? "editstatus bad" : "editstatus ok";
  box.replaceChildren(errs.length
    ? h("div", {}, h("strong", { text: "Not saved until fixed:" }), h("ul", {}, errs.map((e) => h("li", { text: e }))))
    : h("span", { text: "✓ All changes saved — they apply to counting immediately." }));
}

function uniqueId(base) {
  const b = String(base).replace(/[^A-Za-z0-9_-]/g, "_").slice(0, 28) || "profile";
  let id = b;
  let i = 2;
  while (state.profiles.some((p) => p.id === id)) id = `${b}_${i++}`;
  return id;
}

function addProfile(p) {
  state.profiles.push(p);
  saveProfiles();
  if (!setActiveProfile(p.id)) populateProfileSelect();
  renderSettings();
}

function soundSelect(value, onchange) {
  const sel = h("select", { onchange: (e) => { onchange(e.target.value); preview(() => feedback.play(e.target.value)); } },
    core.SOUND_IDS.map((id) => h("option", { value: id, selected: id === value, text: SOUND_LABELS[id] })));
  return h("span", { class: "soundpick" }, sel,
    h("button", { class: "icon", title: "Play", "aria-label": "Play sound", onclick: () => preview(() => feedback.play(sel.value)), text: "▶" }));
}

function importProfiles(file) {
  const reader = new FileReader();
  reader.onload = () => {
    let data;
    try { data = JSON.parse(reader.result); } catch { toast("That file is not valid JSON"); return; }
    const list = Array.isArray(data) ? data : Array.isArray(data.profiles) ? data.profiles : [data];
    let ok = 0;
    const bad = [];
    for (const raw of list) {
      const p = core.normalizeProfile(raw);
      p.id = uniqueId(p.id);
      const errs = core.validateProfile(p);
      if (errs.length) bad.push(`${p.name}: ${errs[0]}`);
      else { state.profiles.push(p); ok++; }
    }
    saveProfiles();
    populateProfileSelect();
    toast(`Imported ${ok} profile${ok === 1 ? "" : "s"}${bad.length ? `; skipped ${bad.join("; ")}` : ""}. Choose it at the top.`);
    renderSettings();
  };
  reader.readAsText(file);
}

// ---------------------------------------------------------------- settings: cells & keys

function recordButton(code, target) {
  const t = state.capture;
  const capturing = !!t && t.cell === target.cell && t.undo === target.undo;
  return h("button", {
    class: `record ${capturing ? "capturing" : ""} ${code ? "" : "missing"}`,
    "aria-label": capturing ? "Press the key to assign, Esc to cancel" : `Record key (now ${core.keyLabel(code)})`,
    onclick: () => {
      state.testing = false;
      state.capture = capturing ? null : target;
      preview(() => {});
      renderSettings();
    },
  },
  h("span", { class: "rec-dot", "aria-hidden": "true" }),
  h("span", { text: capturing ? "Press a key… (Esc cancels)" : (code ? core.keyLabel(code) : "Record") }));
}

function renderCellsTab() {
  ensureDraft();
  const d = state.draft;
  const tones = state.settings.keyTick === "pitch";
  const change = (fn, opts) => (e) => { fn(e); commitDraft(opts); };
  const structural = (fn) => () => { fn(); commitDraft(); renderSettings(); };
  const num = (value, set, attrs = {}) => h("input", { type: "number", value: value ?? "", ...attrs, oninput: change((e) => set(e.target.value === "" ? null : Number(e.target.value))) });
  const field = (label, input, hint) => h("label", { class: "field" }, h("span", { class: "lbl", text: label }), input, hint && h("span", { class: "hint", text: hint }));

  const fileInput = h("input", { type: "file", accept: "application/json,.json", hidden: true, onchange: (e) => { if (e.target.files[0]) importProfiles(e.target.files[0]); e.target.value = ""; } });
  const presetSel = h("select", { "aria-label": "Preset" }, core.presetProfiles().map((p) => h("option", { value: p.id, text: p.name })));

  const manage = h("div", { class: "card manage" },
    h("div", { class: "row wrap" },
      h("span", { class: "lbl", text: "Profile:" }),
      h("select", { class: "bold", onchange: (e) => { if (!setActiveProfile(e.target.value)) e.target.value = activeProfile().id; renderSettings(); } },
        state.profiles.map((p) => h("option", { value: p.id, selected: p.id === d.id, text: p.name }))),
      h("button", { onclick: () => { const p = { ...core.normalizeProfile(clone(d)), name: `Copy of ${d.name}`.slice(0, 80) }; p.id = uniqueId(`${d.id}_copy`); addProfile(p); toast("Copy created and selected"); }, text: "Duplicate" }),
      h("button", {
        class: "danger", disabled: state.profiles.length < 2,
        onclick: () => {
          if (!confirm(`Delete the profile "${d.name}"? Saved results keep their own copy.`)) return;
          if (inProgress() && !confirm("This discards the current count. Continue?")) return;
          state.profiles = state.profiles.filter((p) => p.id !== state.editId);
          saveProfiles();
          state.settings.activeProfile = state.profiles[0].id;
          saveSettings();
          state.session = null;
          state.draft = null;
          populateProfileSelect();
          renderSettings();
        },
        text: "Delete",
      }),
      h("span", { class: "spacer" }),
      h("span", { class: "lbl", text: "New from preset:" }),
      presetSel,
      h("button", { onclick: () => { const src = core.presetProfiles().find((p) => p.id === presetSel.value); addProfile({ ...clone(src), id: uniqueId(src.id) }); }, text: "Add preset" }),
      h("button", { onclick: () => fileInput.click(), text: "Import…" }),
      h("button", { onclick: () => download(`${d.id}.cellprofile.json`, "application/json", JSON.stringify({ app: "cellcounter", version: core.SCHEMA_VERSION, profiles: [core.normalizeProfile(d)] }, null, 2)), text: "Export" }),
      h("button", { onclick: () => download("cellcounter-profiles.json", "application/json", JSON.stringify({ app: "cellcounter", version: core.SCHEMA_VERSION, profiles: state.profiles }, null, 2)), text: "Export all" }),
      fileInput),
    h("div", { class: "fields" },
      field("Profile name", h("input", { type: "text", value: d.name, maxlength: "80", oninput: change((e) => { d.name = e.target.value; }, { names: true }) })),
      field("Total limit", num(d.limit, (v) => { d.limit = v; }, { min: "1", max: String(core.MAX_LIMIT), placeholder: "no limit" }), "Counting stops here; only cells \"in total\" count. Count sounds (every 10, 50…) are set in Sound.")));

  const toneSelect = (c, i) => {
    const sel = h("select", {
      "aria-label": "Click tone", disabled: !tones,
      onchange: (e) => { c.tone = e.target.value === "" ? null : Number(e.target.value); commitDraft(); preview(() => cellClick(state.draft, c.id)); },
    },
    h("option", { value: "", selected: c.tone === null || c.tone === undefined, text: `Auto (${toneName(i % TONE_COUNT)})` }),
    Array.from({ length: TONE_COUNT }, (_, t) => h("option", { value: String(t), selected: c.tone === t, text: `${t + 1} · ${toneName(t)}` })));
    return h("span", { class: "soundpick" }, sel,
      h("button", { class: "icon", "aria-label": "Play this cell's click", title: "Play", onclick: () => preview(() => cellClick(state.draft, c.id)), text: "▶" }));
  };

  // Several cells on the same tone are allowed but make keys harder to tell apart.
  const toneUse = new Map();
  d.cells.forEach((c) => { const t = core.toneOf(d, c.id); toneUse.set(t, (toneUse.get(t) || 0) + 1); });

  const cellsTable = h("table", { class: "celltable" },
    h("thead", {}, h("tr", {},
      ["", "Cell type", "Short", "Key", tones ? "Click tone" : null, "In total", "NRBC", "Own limit", ""].filter((t) => t !== null).map((t) => h("th", { text: t })))),
    h("tbody", {}, d.cells.map((c, i) => h("tr", { "data-cellrow": c.id, class: !c.key ? "nokey" : "" },
      h("td", {}, h("input", { type: "color", value: c.color || core.defaultColor(i), "aria-label": "Colour", oninput: change((e) => { c.color = e.target.value; }) })),
      h("td", {}, h("input", { type: "text", value: c.name, maxlength: "60", placeholder: "e.g. Neutrophil", "aria-label": "Cell type name", oninput: change((e) => { c.name = e.target.value; }) })),
      h("td", {}, h("input", { type: "text", class: "short", value: c.abbr, maxlength: "10", "aria-label": "Short name", oninput: change((e) => { c.abbr = e.target.value; }) })),
      h("td", {}, recordButton(c.key, { cell: c.id })),
      tones ? h("td", {}, toneSelect(c, i), toneUse.get(core.toneOf(d, c.id)) > 1 ? h("span", { class: "warn-dot", title: "Another cell uses the same tone", text: "same tone" }) : null) : null,
      h("td", { class: "center" }, h("input", { type: "checkbox", checked: c.inTotal, "aria-label": "Counts toward total", onchange: structural(() => { c.inTotal = !c.inTotal; if (c.inTotal) c.nrbc = false; }) })),
      h("td", { class: "center" }, h("input", { type: "checkbox", checked: c.nrbc, "aria-label": "Nucleated RBC", onchange: structural(() => { c.nrbc = !c.nrbc; if (c.nrbc) c.inTotal = false; }) })),
      h("td", {}, num(c.limit, (v) => { c.limit = v; }, { min: "1", class: "short", placeholder: "none", "aria-label": "Own limit" })),
      h("td", { class: "rowtools" },
        h("button", { class: "icon", title: "Move up", "aria-label": "Move up", disabled: i === 0, onclick: structural(() => { [d.cells[i - 1], d.cells[i]] = [d.cells[i], d.cells[i - 1]]; }), text: "↑" }),
        h("button", { class: "icon", title: "Move down", "aria-label": "Move down", disabled: i === d.cells.length - 1, onclick: structural(() => { [d.cells[i + 1], d.cells[i]] = [d.cells[i], d.cells[i + 1]]; }), text: "↓" }),
        h("button", { class: "icon danger", title: "Remove", "aria-label": "Remove", onclick: structural(() => { if (confirm(`Remove ${c.name || "this cell type"}?`)) d.cells.splice(i, 1); }), text: "✕" }))))));

  const addCell = () => {
    const id = `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
    d.cells.push({ id, name: "", abbr: "", key: "", inTotal: true, nrbc: false, limit: null, color: core.defaultColor(d.cells.length), tone: null });
    commitDraft();
    state.capture = { cell: id };
    state.testing = false;
    renderSettings();
    const inputs = document.querySelectorAll(`tr[data-cellrow="${CSS.escape(id)}"] input[type="text"]`);
    toast("New cell type: press its key now, then type its name");
    if (inputs[0]) inputs[0].scrollIntoView({ block: "center" });
  };

  const undoKeys = h("div", { class: "row wrap" },
    d.undoKeys.map((k, i) => h("span", { class: "row tight" },
      recordButton(k, { undo: i }),
      h("button", { class: "icon danger", "aria-label": "Remove undo key", disabled: d.undoKeys.length < 2, onclick: structural(() => { d.undoKeys.splice(i, 1); }), text: "✕" }))),
    d.undoKeys.length < 4 && h("button", { onclick: () => { d.undoKeys.push(""); state.capture = { undo: d.undoKeys.length - 1 }; state.testing = false; renderSettings(); }, text: "Add undo key" }));

  const test = h("section", { class: `card testbox ${state.testing ? "active" : ""}`, "aria-live": "polite" },
    h("div", { class: "row wrap" },
      h("h3", { text: "Test keys" }),
      h("span", { class: "hint", text: state.testing ? "Testing: press keys to hear and see what they do. Esc or the button stops." : "Check every key by sound before counting. Nothing is counted." }),
      h("span", { class: "spacer" }),
      h("button", { class: state.testing ? "" : "primary", onclick: () => (state.testing ? stopTest() : startTest()), text: state.testing ? "Stop test" : "Start key test" })),
    state.testing ? h("div", { id: "testlog", class: "testlog" }) : null);

  const wrap = h("div", { class: "stack gap" },
    manage,
    h("div", { id: "editstatus" }),
    test,
    h("section", { class: "card" },
      h("h3", { text: "Cell types and keys" }),
      h("p", { class: "hint", text: "To map a key: click Record in the cell's row, then press the key. If another cell had that key, the two swap. Keys are physical positions, so they work the same with Num Lock on or off. Use Start key test to check them." }),
      h("div", { class: "scrollx" }, cellsTable),
      h("div", { class: "row" }, h("button", { onclick: addCell, text: "+ Add cell type" }))),
    h("section", { class: "card" },
      h("h3", { text: "Undo keys" }),
      h("p", { class: "hint", text: "Removes the last counted cell (it is spoken if \"Say which cell an undo removed\" is on in Sound)." }),
      undoKeys));
  return wrap;
}

// ---------------------------------------------------------------- settings: sound

function stopTour() {
  state.tourTimers.forEach(clearTimeout);
  state.tourTimers = [];
  const box = $("tour");
  if (box) box.textContent = "";
}

async function soundTour() {
  stopTour();
  await feedback.unlock();
  const p = state.draft || activeProfile();
  const steps = [];
  const cells = p.cells.slice(0, 4);
  if (state.settings.keyTick !== "off") {
    steps.push([`Key clicks: ${cells.map((c) => c.abbr).join(", ")}`, () => cells.forEach((c, i) => state.tourTimers.push(setTimeout(() => cellClick(p, c.id), i * 280)))]);
  }
  [...p.milestones].sort((a, b) => a.every - b.every).forEach((m) => steps.push([ruleLabel(m), () => feedback.play(m.sound)]));
  if (p.warnBefore) steps.push([`${p.warnBefore} cells left`, () => feedback.play(p.sounds.warning)]);
  steps.push([`Count complete${p.limit ? ` (${p.limit})` : ""}`, () => feedback.play(p.sounds.complete)]);
  steps.push(["Undo", () => feedback.play(p.sounds.undo)]);
  steps.push(["Key refused after the end", () => feedback.play(p.sounds.rejected)]);
  steps.push(["A cell reached its own limit", () => feedback.play(p.sounds.cellLimit)]);
  steps.push(["Key with no cell assigned", () => feedback.play(p.sounds.unmapped)]);
  steps.push(["Window lost focus (alarm)", () => feedback.play("alarm")]);
  let at = 0;
  steps.forEach(([label, fn], i) => {
    state.tourTimers.push(setTimeout(() => {
      const box = $("tour");
      if (box) box.textContent = `${i + 1}/${steps.length} · ${label}`;
      if (state.settings.voiceMilestones) feedback.speak(label);
      fn();
    }, at));
    at += 1700;
  });
  state.tourTimers.push(setTimeout(() => { const box = $("tour"); if (box) box.textContent = "Tour finished."; }, at));
}

const ruleLabel = (m) => (m.once ? `At ${m.every} cells` : `Every ${m.every} cells`);

/** "Sounds while counting to 100: 10 · 20 · …" preview of the current count sounds. */
function drawSchedule() {
  const box = $("schedule");
  if (!box || !state.draft) return;
  const p = core.normalizeProfile(state.draft);
  const list = core.soundSchedule(p, 1000);
  const label = { milestone: "", warning: " (warning)", complete: " (end)" };
  const shown = list.length > 16 ? [...list.slice(0, 13), null, ...list.slice(-2)] : list;
  box.replaceChildren(
    h("span", { class: "lbl", text: p.limit ? `While counting to ${p.limit}, sounds play at: ` : "Sounds play at: " }),
    ...(list.length
      ? shown.map((x) => (x ? h("span", { class: `chip ${x.kind}`, title: SOUND_LABELS[x.sound] || x.sound, text: `${x.total}${label[x.kind]}` }) : h("span", { class: "hint", text: ` … ${list.length - 15} more … ` })))
      : [h("span", { class: "hint", text: "no counts (add a rule)." })]),
    ...(p.limit ? [] : [h("span", { class: "hint", text: " (no total limit, so this goes on)" })]));
}

function renderSoundTab() {
  ensureDraft();
  const s = state.settings;
  const d = state.draft;
  const set = (k, v) => { s[k] = v; saveSettings(); };
  const check = (k, label, hint) => h("label", { class: "check" },
    h("input", { type: "checkbox", checked: !!s[k], onchange: (e) => set(k, e.target.checked) }),
    h("span", {}, label, hint && h("span", { class: "hint block", text: hint })));
  const radio = (k, value, label, hint) => h("label", { class: "check" },
    h("input", { type: "radio", name: k, value, checked: s[k] === value, onchange: () => { set(k, value); preview(() => (k === "timbre" ? feedback.play("triple") : cellClick(d, d.cells[0].id))); renderSettings(); } }),
    h("span", {}, label, hint && h("span", { class: "hint block", text: hint })));
  const slider = (k, label, onTest) => {
    const lbl = h("span", { class: "lbl", text: `${label} ${Math.round(s[k] * 100)} %` });
    return h("label", { class: "field" }, lbl,
      h("input", { type: "range", min: "0", max: "1", step: "0.05", value: s[k], oninput: (e) => { set(k, Number(e.target.value)); lbl.textContent = `${label} ${Math.round(s[k] * 100)} %`; }, onchange: () => preview(onTest) }));
  };
  const changed = () => { commitDraft(); drawSchedule(); };
  const structural = () => { commitDraft(); renderSettings(); };
  const addRule = (every, once = false) => {
    if (d.milestones.some((m) => m.every === every && !!m.once === once)) { toast(`${ruleLabel({ every, once })} is already there`); return; }
    d.milestones.push({ every, sound: once ? "long" : every <= 10 ? "blip" : every < 100 ? "double" : "triple", once });
    structural();
  };
  const eventSounds = [
    ["complete", "Count complete"], ["warning", "Warning before the end"], ["undo", "Undo"],
    ["rejected", "Key refused (count finished or cell at its limit)"], ["cellLimit", "A cell reaches its own limit"],
    ["unmapped", "Key with no cell pressed"],
  ];
  const clicksOn = s.keyTick !== "off";

  return h("div", { class: "settings" },
    h("section", { class: "card wide" },
      h("h2", { text: `Count sounds — ${d.name}` }),
      h("p", { class: "hint", text: "Choose at which counts a sound plays: every N cells (for example every 10 or every 50), or only once at an exact count. When an \"only at\" rule and an \"every\" rule meet, the \"only at\" sound plays; when two \"every\" rules meet (50 and 100 at 100) the larger one plays. The last cell always plays the completion sound." }),
      h("div", { class: "stack" },
        d.milestones.map((m, i) => h("div", { class: "row rule" },
          h("select", { "aria-label": "When", onchange: (e) => { m.once = e.target.value === "at"; changed(); } },
            h("option", { value: "every", selected: !m.once, text: "Every" }),
            h("option", { value: "at", selected: !!m.once, text: "Only at" })),
          h("input", { type: "number", min: "1", class: "short", value: m.every || "", "aria-label": "Count", oninput: (e) => { m.every = e.target.value === "" ? 0 : Number(e.target.value); changed(); } }),
          h("span", { text: "cells →" }),
          soundSelect(m.sound, (v) => { m.sound = v; changed(); }),
          h("button", { class: "icon danger", title: "Remove", "aria-label": "Remove this count sound", onclick: () => { d.milestones.splice(i, 1); structural(); }, text: "✕" }))),
        d.milestones.length ? null : h("p", { class: "hint", text: "No count sounds: only the end of the count makes a sound." })),
      h("div", { class: "row wrap quickadd" },
        h("span", { class: "lbl", text: "Add:" }),
        [10, 25, 50, 100].map((n) => h("button", { onclick: () => addRule(n), text: `Every ${n}` })),
        h("button", { onclick: () => addRule(d.limit ? Math.max(1, Math.round(d.limit / 2)) : 50, true), text: "Only at a count…" })),
      h("label", { class: "field narrow" }, h("span", { class: "lbl", text: "Warning when this many cells are left" }),
        h("input", { type: "number", min: "0", class: "short", value: d.warnBefore || "", placeholder: "off", oninput: (e) => { d.warnBefore = Number(e.target.value) || 0; changed(); } }),
        h("span", { class: "hint", text: `Plays "${SOUND_LABELS[d.sounds.warning]}" once (set it under Event sounds). Empty = off.` })),
      h("p", { id: "schedule", class: "schedule" }),
      h("div", { id: "editstatus" })),
    h("section", { class: "card" },
      h("h2", { text: "Sound on every key press" }),
      h("label", { class: "check big" },
        h("input", { type: "checkbox", checked: clicksOn, onchange: (e) => { set("keyTick", e.target.checked ? "same" : "off"); if (e.target.checked) preview(() => cellClick(d, d.cells[0].id)); renderSettings(); } }),
        h("span", {}, "Play a short click for every key press", h("span", { class: "hint block", text: "Off: you hear only the count sounds, the end and errors. On: each press also clicks." }))),
      clicksOn ? h("fieldset", {}, h("legend", { text: "Click" }),
        radio("keyTick", "same", "Same click for every key"),
        radio("keyTick", "pitch", "Different tone per cell type", "You hear which key you pressed. Choose the tones in Cells & keys.")) : null,
      clicksOn ? slider("clickVolume", "Click volume", () => cellClick(d, d.cells[0].id)) : null),
    h("section", { class: "card" },
      h("h2", { text: "Volume" }),
      slider("volume", "Master", () => feedback.play("double")),
      slider("alertVolume", "Count sounds, end and alarms", () => feedback.play("triple")),
      check("keepAwake", "Keep headphones awake", "Wireless and USB headsets switch off after a few seconds of silence and then cut off or delay the next sound. This plays an inaudible signal to keep them on. Leave on unless you hear a faint hum.")),
    h("section", { class: "card" },
      h("h2", { text: "Tone and voice" }),
      h("fieldset", {}, h("legend", { text: "Sound character" }),
        radio("timbre", "soft", "Soft tones (sine)", "Pleasant through headphones."),
        radio("timbre", "buzzer", "Buzzer style (square wave)", "Sounds like a motherboard beeper. A web page cannot drive the PC's internal buzzer itself (browsers give no access to it, and most PCs today have none fitted), so this plays the buzzer sound through your speakers or headphones.")),
      h("fieldset", {}, h("legend", { text: "Spoken announcements" }),
        check("voiceUndo", "Say which cell an undo removed"),
        check("voiceMilestones", "Say the total at each count sound"),
        check("voiceComplete", "Say \"Count complete\" at the end"))),
    h("section", { class: "card" },
      h("h2", { text: "Learn and check the sounds" }),
      h("p", { class: "hint", text: "Plays every sound of this profile in order, with its name on screen. Do this with the headphones you count with." }),
      h("div", { class: "row" },
        h("button", { class: "primary", onclick: soundTour, text: "▶ Play sound tour" }),
        h("button", { onclick: stopTour, text: "Stop" })),
      h("p", { id: "tour", class: "tour", "aria-live": "polite" }),
      h("div", { class: "row wrap" }, h("span", { class: "lbl", text: "Single sounds:" }),
        core.SOUND_IDS.filter((id) => id !== "none").concat("ready").map((id) => h("button", { class: "small", onclick: () => preview(() => feedback.play(id)), text: SOUND_LABELS[id] })))),
    h("section", { class: "card wide" },
      h("h2", { text: "Event sounds" }),
      h("div", { class: "evgrid" }, eventSounds.map(([k, label]) => h("div", { class: "row" },
        h("span", { class: "evlabel", text: label }), soundSelect(d.sounds[k], (v) => { d.sounds[k] = v; commitDraft(); }))))));
}

// ---------------------------------------------------------------- settings: general

function renderGeneralTab() {
  const s = state.settings;
  const set = (k, v) => { s[k] = v; saveSettings(); applyTheme(); };
  const check = (k, label, hint) => h("label", { class: "check" },
    h("input", { type: "checkbox", checked: !!s[k], onchange: (e) => set(k, e.target.checked) }),
    h("span", {}, label, hint && h("span", { class: "hint block", text: hint })));
  const radio = (k, value, label) => h("label", { class: "check" },
    h("input", { type: "radio", name: k, value, checked: s[k] === value, onchange: () => set(k, value) }), h("span", { text: label }));
  return h("div", { class: "settings" },
    h("section", { class: "card" },
      h("h2", { text: "Key behaviour" }),
      check("ignoreRepeat", "A key held down counts only once", "Recommended."),
      h("label", { class: "field" }, h("span", { class: "lbl", text: "Ignore a repeated press of the same key within (ms)" }),
        h("input", { type: "number", min: "0", max: "500", step: "10", value: s.debounceMs, oninput: (e) => set("debounceMs", Math.max(0, Math.min(500, Number(e.target.value) || 0))) }),
        h("span", { class: "hint", text: "0 = off. 40–80 ms helps with a worn keyboard that sometimes registers one press twice." })),
      check("focusAlarm", "Alarm when the window stops receiving keys during a count", "For example when another program takes focus. Keys pressed then are not counted.")),
    h("section", { class: "card" },
      h("h2", { text: "Display" }),
      h("fieldset", {}, h("legend", { text: "Theme" }),
        radio("theme", "auto", "Follow the system"), radio("theme", "dark", "Dark (best next to a microscope)"), radio("theme", "light", "Light"))),
    h("section", { class: "card" },
      h("h2", { text: "Your data" }),
      h("p", { class: "hint", text: `Profiles (cell types and keys) and settings are saved to your account "${state.user}", so they follow you to any computer you sign in on. The count in progress and finished results stay only in this browser on this computer.` }),
      h("button", {
        class: "danger",
        onclick: () => {
          if (inProgress() && !confirm("This discards the current count. Continue?")) return;
          if (!confirm("Replace all your profiles and settings with the presets? This also changes them in your account.")) return;
          const d = store.defaultData();
          state.profiles = d.profiles;
          state.settings = { ...d.settings, settingsTab: "general" };
          state.session = null;
          state.draft = null;
          saveProfiles();
          saveSettings();
          applyTheme();
          populateProfileSelect();
          renderSettings();
          toast("Presets restored");
        },
        text: "Restore presets",
      })));
}

function renderSettings() {
  const tab = state.settings.settingsTab || "cells";
  if (tab !== "cells") { state.capture = null; state.testing = false; }
  if (tab !== "sound") stopTour();
  const tabs = [["cells", "Cells & keys"], ["sound", "Sound"], ["general", "General"]];
  const bar = h("div", { class: "tabs", role: "tablist" }, tabs.map(([id, label]) => h("button", {
    role: "tab", "aria-selected": String(id === tab), class: id === tab ? "current" : "",
    onclick: () => { state.settings.settingsTab = id; saveSettings(); renderSettings(); },
    text: label,
  })));
  const body = tab === "sound" ? renderSoundTab() : tab === "general" ? renderGeneralTab() : renderCellsTab();
  $("view-settings").replaceChildren(bar, body);
  drawEditStatus();
  drawTestLog();
  drawSchedule();
  const cap = document.querySelector(".record.capturing");
  if (cap) cap.focus();
}

// ---------------------------------------------------------------- history view

function renderHistory() {
  const root = $("view-history");
  if (state.historyView) {
    const e = state.history.find((x) => x.id === state.historyView);
    if (e) {
      root.replaceChildren(
        h("div", { class: "row noprint" }, h("button", { onclick: () => { state.historyView = null; renderHistory(); }, text: "← All results" })),
        renderResults(e, false));
      return;
    }
    state.historyView = null;
  }
  const items = state.history;
  root.replaceChildren(
    h("div", { class: "editor-head" },
      h("h2", { text: "Saved results" }),
      h("div", { class: "row" },
        h("button", { disabled: !items.length, onclick: () => download(`cellcounter-results-${new Date().toISOString().slice(0, 10)}.csv`, "text/csv", core.reportCsv(items)), text: "Export all as CSV" }),
        h("button", { class: "danger", disabled: !items.length, onclick: () => { if (confirm(`Delete all ${items.length} saved results from this browser? This cannot be undone.`)) { state.history = []; store.saveHistory([]); renderHistory(); } }, text: "Delete all" }))),
    h("p", { class: "hint", text: `Results are kept only in this browser (the latest ${store.HISTORY_MAX}). Copy or export them to your lab system; do not rely on this list as a record.` }),
    items.length
      ? h("div", { class: "scrollx" }, h("table", { class: "restable" },
        h("thead", {}, h("tr", {}, ["Finished", "Profile", "Sample", "Total", ""].map((t) => h("th", { text: t })))),
        h("tbody", {}, items.map((e) => h("tr", {},
          h("td", { text: new Date(e.finishedAt).toLocaleString() }),
          h("td", { text: e.profile.name }),
          h("td", { text: e.sampleId || "—" }),
          h("td", { class: "num", text: `${core.totalOf(e.profile, e.counts)}${e.finishedEarly ? " (early)" : ""}` }),
          h("td", { class: "rowtools" },
            h("button", { onclick: () => { state.historyView = e.id; renderHistory(); }, text: "Open" }),
            h("button", { class: "icon danger", "aria-label": "Delete result", onclick: () => { if (confirm("Delete this result?")) { dropEntry(e.id); renderHistory(); } }, text: "✕" })))))))
      : h("p", { class: "empty", text: "No finished counts yet." }));
}

// ---------------------------------------------------------------- help view

function renderHelp() {
  const p = activeProfile();
  const sound = (id) => h("button", { class: "linkish", onclick: () => preview(() => feedback.play(id)), text: `▶ ${SOUND_LABELS[id]}` });
  $("view-help").replaceChildren(h("div", { class: "help card" },
    h("h2", { text: "Counting without looking" }),
    h("ol", {},
      h("li", { text: "Set up once in Settings → Cells & keys: for each cell type click Record and press its key. Use Start key test to check every key by ear." }),
      h("li", { text: "In Settings → Sound, play the sound tour with your headphones so you know every sound." }),
      h("li", { text: "On the Count page click Start; a short chime confirms sound is on (the header shows \"Sound on\"). Keep the window in front." }),
      h("li", { text: "Press the key for each cell. Count sounds (for example every 10 or every 50 cells, set in Settings → Sound), the warning and the end of the count have their own sounds; keys after the end are refused with a buzz, so you cannot over-count. A click on every key press can be turned on in Settings → Sound." }),
      h("li", { text: "Undo removes the last cell (and reopens a finished count). Unassigned keys give a low blip. If the window loses focus, an alarm sounds and counting pauses." }),
      h("li", { text: "At the end, enter the WBC for absolute counts and the NRBC-corrected WBC, then copy, export or print the result." })),
    h("h3", { text: `Keys and sounds — ${p.name}` }),
    h("div", { class: "scrollx" }, h("table", { class: "restable" },
      h("tbody", {},
        p.cells.map((c) => h("tr", {}, h("td", {}, h("kbd", { text: core.keyLabel(c.key) })), h("td", { text: c.name }),
          h("td", {}, state.settings.keyTick !== "off" ? h("button", { class: "linkish", onclick: () => preview(() => cellClick(p, c.id)), text: "▶ click" }) : null), h("td", { text: c.inTotal ? "" : "not in total" }))),
        h("tr", {}, h("td", {}, p.undoKeys.map((k) => h("kbd", { text: core.keyLabel(k) }))), h("td", { text: "Undo last" }), h("td", {}, sound(p.sounds.undo)), h("td", {}))))),
    h("ul", { class: "legend" },
      [...p.milestones].sort((a, b) => a.every - b.every).map((m) => h("li", {}, `${ruleLabel(m)}: `, sound(m.sound))),
      p.warnBefore ? h("li", {}, `${p.warnBefore} left: `, sound(p.sounds.warning)) : null,
      h("li", {}, `Count complete${p.limit ? ` (${p.limit})` : ""}: `, sound(p.sounds.complete)),
      h("li", {}, "Key refused: ", sound(p.sounds.rejected)),
      h("li", {}, "Cell reaches its own limit: ", sound(p.sounds.cellLimit)),
      h("li", {}, "Window lost focus: ", sound("alarm"))),
    h("h3", { text: "Good practice" }),
    h("ul", {},
      h("li", { text: "Do not enter patient names or other identifiers; use the slide or accession number." }),
      h("li", { text: "This tool helps you count. The result entered in the laboratory information system is the record." }),
      h("li", { text: "Use headphones in a shared lab so the sounds stay clear and do not disturb others." }))));
}


// ---------------------------------------------------------------- account and sync

async function request(path, method = "GET", body) {
  const res = await fetch(`api/${path}`, {
    method,
    credentials: "same-origin",
    cache: "no-store",
    headers: method === "GET" ? {} : { "X-Requested-With": "cellcounter", "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

const SYNC_TEXT = {
  saved: ["ok", "✓ Saved to your account"],
  pending: ["busy", "Saving…"],
  saving: ["busy", "Saving…"],
  offline: ["warn", "Offline — kept on this computer, will upload"],
  signedout: ["bad", "Not saved — sign in again"],
  error: ["bad", "Not saved"],
};

function setSync(status, message) {
  state.sync.status = status;
  const el = $("syncstate");
  if (!el) return;
  const [cls, text] = SYNC_TEXT[status] || SYNC_TEXT.error;
  el.className = `syncstate appctl ${cls}`;
  el.textContent = message ? `${text}: ${message}` : text;
}

/** Profiles and settings changed: save them to the account shortly. */
function scheduleSync() {
  if (!state.user) return;
  store.setDirty(true);
  state.sync.rev++;
  setSync("pending");
  clearTimeout(state.sync.timer);
  state.sync.timer = setTimeout(pushNow, 700);
}

async function pushNow() {
  if (!state.user) return false;
  clearTimeout(state.sync.timer);
  const rev = state.sync.rev;
  setSync("saving");
  try {
    await request("data", "PUT", { profiles: state.profiles, settings: state.settings });
    if (rev === state.sync.rev) {
      store.setDirty(false);
      setSync("saved");
    }
    return true;
  } catch (e) {
    if (e.status === 401) {
      setSync("signedout");
      showAuth({ reason: "Your sign-in has expired. Sign in again; your changes are kept on this computer and will be saved." });
    } else if (e.status) {
      setSync("error", e.message);
    } else {
      setSync("offline");
    }
    return false;
  }
}

/** Load this user's profiles and settings (account first, then this computer) and open the app. */
async function afterLogin(username, { offline = false } = {}) {
  state.user = username;
  store.setUser(username);
  let profiles = store.loadProfiles();
  let settings = store.loadSettings();
  let push = false;
  if (!offline) {
    try {
      if (profiles && store.isDirty()) {
        push = true; // changes made offline or before the sign-in expired are newer
      } else {
        const r = await request("data");
        const server = r.data && store.cleanProfiles(r.data.profiles);
        if (server) {
          profiles = server;
          settings = store.cleanSettings(r.data.settings);
        } else {
          // New account: start from what this computer had, or the presets.
          const seed = profiles ? { profiles, settings } : (store.legacyData() || store.defaultData());
          profiles = seed.profiles;
          settings = seed.settings;
          push = true;
        }
      }
    } catch (e) {
      if (e.status === 401) { showAuth(); return; }
      offline = true;
    }
  }
  if (!profiles) {
    const seed = store.legacyData() || store.defaultData();
    profiles = seed.profiles;
    settings = seed.settings;
    push = true;
  }
  state.profiles = profiles;
  state.settings = settings;
  store.saveProfiles(profiles);
  store.saveSettings(settings);
  state.history = store.loadHistory();
  state.session = null;
  state.draft = null;
  const saved = store.loadSession();
  if (saved && saved.profileId === activeProfile().id) state.session = saved;
  state.authed = true;
  document.body.dataset.auth = "in";
  $("auth").hidden = true;
  $("auth").replaceChildren();
  $("userbtn").textContent = username;
  applyTheme();
  applyAudioSettings();
  populateProfileSelect();
  show(location.hash.slice(1) || "count");
  if (push || store.isDirty()) {
    if (offline) { store.setDirty(true); setSync("offline"); } else { await pushNow(); }
  } else {
    setSync(offline ? "offline" : "saved");
  }
  if (offline) toast("Working offline with the copy on this computer. Changes upload when the server is reachable.");
}

function showAuth({ reason = "", mode } = {}) {
  state.authed = false;
  state.capture = null;
  state.testing = false;
  document.body.dataset.auth = "out";
  const signup = state.config.signup;
  let tab = mode || (signup && !store.lastUser() ? "create" : "signin");
  const root = $("auth");
  root.hidden = false;
  const draw = (error = "") => {
    const creating = tab === "create";
    const user = h("input", { id: "au", type: "text", required: true, autocomplete: "username", autocapitalize: "none", spellcheck: "false", maxlength: "32", value: (root.querySelector("#au") || {}).value || store.lastUser() || "" });
    const pass = h("input", { id: "ap", type: "password", required: true, autocomplete: creating ? "new-password" : "current-password", maxlength: "128", minlength: creating ? "8" : null });
    const pass2 = creating ? h("input", { type: "password", required: true, autocomplete: "new-password", maxlength: "128" }) : null;
    const code = creating && state.config.codeRequired ? h("input", { type: "password", required: true, autocomplete: "off" }) : null;
    const submit = h("button", { class: "primary big", type: "submit", text: creating ? "Create account" : "Sign in" });
    const err = h("p", { class: "autherror", role: "alert", text: error });
    const form = h("form", {
      class: "stack",
      onsubmit: async (e) => {
        e.preventDefault();
        if (creating && pass.value !== pass2.value) { err.textContent = "The two passwords are different."; return; }
        submit.disabled = true;
        err.textContent = "";
        try {
          const body = { username: user.value, password: pass.value };
          if (code) body.code = code.value;
          const r = await request(creating ? "register" : "login", "POST", body);
          await afterLogin(r.username);
          if (creating) toast(`Account ${r.username} created. Your keys and settings are now saved to it.`);
        } catch (ex) {
          submit.disabled = false;
          err.textContent = ex.status ? ex.message : "Cannot reach the server. Check the connection.";
        }
      },
    },
    h("label", { class: "field" }, h("span", { class: "lbl", text: "Username" }), user,
      creating ? h("span", { class: "hint", text: "3–32 characters: letters, digits, dot, dash or underscore." }) : null),
    h("label", { class: "field" }, h("span", { class: "lbl", text: "Password" }), pass,
      creating ? h("span", { class: "hint", text: "At least 8 characters." }) : null),
    pass2 && h("label", { class: "field" }, h("span", { class: "lbl", text: "Password again" }), pass2),
    code && h("label", { class: "field" }, h("span", { class: "lbl", text: "Lab code" }), code, h("span", { class: "hint", text: "Ask your administrator." })),
    err,
    submit);
    root.replaceChildren(h("div", { class: "authcard" },
      h("div", { class: "brand authbrand" }, h("img", { src: "icon.svg", alt: "", width: "40", height: "40" }), h("span", { text: "Cell Counter" })),
      reason ? h("p", { class: "editstatus bad", text: reason }) : null,
      signup ? h("div", { class: "tabs", role: "tablist" },
        [["signin", "Sign in"], ["create", "Create account"]].map(([id, label]) => h("button", {
          role: "tab", type: "button", "aria-selected": String(id === tab), class: id === tab ? "current" : "",
          onclick: () => { tab = id; draw(); }, text: label,
        }))) : h("h2", { text: "Sign in" }),
      form,
      h("p", { class: "hint", text: "Your cell types, keys, sounds and settings are saved to your account, so they follow you to any computer. Counts and results stay on the computer where you count." })));
    (user.value ? pass : user).focus();
  };
  draw();
}

function showAccount() {
  const dlg = $("dialog");
  const close = () => { dlg.hidden = true; dlg.replaceChildren(); };
  const cur = h("input", { type: "password", autocomplete: "current-password", required: true });
  const nw = h("input", { type: "password", autocomplete: "new-password", minlength: "8", required: true });
  const nw2 = h("input", { type: "password", autocomplete: "new-password", required: true });
  const msg = h("p", { class: "autherror", role: "alert" });
  dlg.replaceChildren(h("div", { class: "overlay-card left" },
    h("h2", { text: `Account: ${state.user}` }),
    h("p", { id: "dlgsync", class: "hint", text: (SYNC_TEXT[state.sync.status] || SYNC_TEXT.error)[1] }),
    h("form", {
      class: "stack",
      onsubmit: async (e) => {
        e.preventDefault();
        if (nw.value !== nw2.value) { msg.textContent = "The two new passwords are different."; return; }
        try {
          await request("password", "POST", { current: cur.value, password: nw.value });
          close();
          toast("Password changed. You were signed out on your other computers.");
        } catch (ex) { msg.textContent = ex.status ? ex.message : "Cannot reach the server."; }
      },
    },
    h("h3", { text: "Change password" }),
    h("label", { class: "field" }, h("span", { class: "lbl", text: "Current password" }), cur),
    h("label", { class: "field" }, h("span", { class: "lbl", text: "New password (at least 8 characters)" }), nw),
    h("label", { class: "field" }, h("span", { class: "lbl", text: "New password again" }), nw2),
    msg,
    h("div", { class: "row" }, h("button", { type: "submit", class: "primary", text: "Change password" }))),
    h("hr", {}),
    h("div", { class: "row" },
      h("button", {
        class: "danger",
        onclick: async () => {
          if (inProgress() && !confirm("A count is in progress. It stays on this computer for your next sign-in. Sign out?")) return;
          if (store.isDirty() && !(await pushNow()) && !confirm("Some changes could not be saved to your account yet. They stay on this computer. Sign out anyway?")) return;
          try { await request("logout", "POST", {}); } catch { /* signed out locally anyway */ }
          location.reload();
        },
        text: "Sign out",
      }),
      h("span", { class: "spacer" }),
      h("button", { onclick: close, text: "Close" }))));
  dlg.hidden = false;
}

// ---------------------------------------------------------------- shell

function populateProfileSelect() {
  const sel = $("profile");
  sel.replaceChildren(...state.profiles.map((p) => h("option", { value: p.id, selected: p.id === activeProfile().id, text: p.name })));
}

function show(view) {
  if (!["count", "history", "settings", "help"].includes(view)) view = view === "profiles" ? "settings" : "count";
  if (view !== "settings") { state.capture = null; state.testing = false; stopTour(); }
  state.view = view;
  for (const v of document.querySelectorAll(".view")) v.hidden = v.id !== `view-${view}`;
  for (const b of document.querySelectorAll("nav [data-view]")) b.setAttribute("aria-current", b.dataset.view === view ? "page" : "false");
  if (view === "count") renderCount();
  if (view === "history") renderHistory();
  if (view === "settings") renderSettings();
  if (view === "help") renderHelp();
  updateOverlay();
  if (location.hash !== `#${view}`) history.replaceState(null, "", `#${view}`);
}

async function boot() {
  document.body.dataset.auth = "out";
  $("profile").addEventListener("change", (e) => {
    if (!setActiveProfile(e.target.value)) e.target.value = activeProfile().id;
    e.target.blur();
    show(state.view);
  });
  $("sound").addEventListener("click", async (e) => {
    e.currentTarget.blur();
    await feedback.unlock();
    applyAudioSettings();
    feedback.play("ready");
  });
  $("userbtn").addEventListener("click", (e) => { e.currentTarget.blur(); showAccount(); });
  $("syncstate").addEventListener("click", () => { if (state.user && store.isDirty()) pushNow(); });
  for (const b of document.querySelectorAll("nav [data-view]")) {
    b.addEventListener("click", () => { show(b.dataset.view); b.blur(); });
  }
  document.addEventListener("keydown", onKeyDown, true);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("dialog").hidden) { $("dialog").hidden = true; } });
  window.addEventListener("blur", onBlur);
  window.addEventListener("focus", onFocus);
  window.addEventListener("hashchange", () => { if (state.authed) show(location.hash.slice(1)); });
  window.addEventListener("online", () => { if (state.user && store.isDirty()) pushNow(); });
  setInterval(() => { if (state.user && state.authed && store.isDirty() && state.sync.status !== "saving") pushNow(); }, 30000);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && state.armed) { requestWakeLock(); feedback.unlock(); }
  });
  window.addEventListener("beforeunload", (e) => {
    if (inProgress() || (state.user && store.isDirty())) { e.preventDefault(); e.returnValue = ""; }
  });
  if (!feedback.supported) toast("This browser cannot play sounds; use a current Chrome, Edge or Firefox.");
  updateSoundStatus();

  const ingress = location.pathname.includes("/api/hassio_ingress/");
  if ("serviceWorker" in navigator && !ingress && window.isSecureContext) {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }

  try { state.config = await request("config"); } catch { /* defaults */ }
  try {
    const me = await request("me");
    await afterLogin(me.username);
  } catch (e) {
    if (e.status) { showAuth(); return; }
    const last = store.lastUser();
    if (last) await afterLogin(last, { offline: true });
    else showAuth({ reason: "Cannot reach the server. Check the connection and reload the page." });
  }
}

boot();
