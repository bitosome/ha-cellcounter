// Cell Counter interface. Counting rules live in core.js, sounds in audio.js,
// browser storage in storage.js. All user text is inserted as text nodes, never HTML.
import * as core from "./core.js";
import { Feedback, SOUND_LABELS, TONE_COUNT, cellPitch, toneName } from "./audio.js";
import * as store from "./storage.js";
import { t, setLang, getLang, detectLang, translatePage, LANGS } from "./i18n.js";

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
  expanded: new Set(), // cell rows showing their extra options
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
  for (const c of children.flat(Infinity)) {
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
  const el = $("toast");
  el.textContent = text;
  el.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => { el.hidden = true; }, 3200);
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
  toast(t("Copied"));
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

const unitOf = (entry) => entry.unit || state.settings.wbcUnit || core.DEFAULT_UNIT;
const decimalsOf = (entry) => entry.decimals ?? state.settings.wbcDecimals ?? 2;

/** Switch the interface language and redraw what is on screen. */
function applyLang(lang) {
  setLang(detectLang(lang));
  store.setDeviceLang(getLang());
  translatePage();
  updateSoundStatus();
  setSync(state.sync.status);
}

function langSwitch(onchange) {
  return seg(LANGS, getLang(), onchange, t("Language"));
}

// ---------------------------------------------------------------- small UI components

function section(title, desc, ...children) {
  return h("section", { class: "sec" },
    title || desc ? h("header", { class: "sec-head" }, title ? h("h2", { text: title }) : null, desc ? h("p", { class: "sec-desc", text: desc }) : null) : null,
    ...children);
}

/** A settings row: label (and hint) on the left, control on the right. */
function srow(label, hint, control, cls = "") {
  return h("div", { class: `srow ${cls}` },
    h("div", { class: "srow-text" }, h("div", { class: "srow-label", text: label }), hint ? h("div", { class: "srow-hint", text: hint }) : null),
    h("div", { class: "srow-ctl" }, control));
}

function toggle(checked, onchange, label) {
  return h("label", { class: "switch" },
    h("input", { type: "checkbox", role: "switch", checked, "aria-label": label, onchange: (e) => onchange(e.target.checked) }),
    h("span", { class: "track", "aria-hidden": "true" }));
}

function seg(options, value, onchange, label) {
  return h("div", { class: "seg", role: "radiogroup", "aria-label": label },
    options.map(([v, text]) => h("button", {
      type: "button", role: "radio", "aria-checked": String(v === value), class: v === value ? "on" : "",
      onclick: () => onchange(v), text,
    })));
}

function range(value, oninput, onchange, label) {
  return h("input", { type: "range", min: "0", max: "1", step: "0.05", value, "aria-label": label, oninput: (e) => oninput(Number(e.target.value)), onchange });
}

function soundSelect(value, onchange) {
  const sel = h("select", { "aria-label": t("Sound"), onchange: (e) => { onchange(e.target.value); preview(() => feedback.play(e.target.value)); } },
    core.SOUND_IDS.map((id) => h("option", { value: id, selected: id === value, text: t(SOUND_LABELS[id]) })));
  return h("span", { class: "soundpick" }, sel,
    h("button", { class: "icon", type: "button", title: t("Play"), "aria-label": t("Play sound"), onclick: () => preview(() => feedback.play(sel.value)), text: "▶" }));
}

function profileSelect(onchange) {
  return h("select", { class: "profile-select", "aria-label": t("Profile"), onchange },
    state.profiles.map((p) => h("option", { value: p.id, selected: p.id === activeProfile().id, text: p.name })));
}

function refreshProfileSelects() {
  for (const sel of document.querySelectorAll(".profile-select")) {
    sel.replaceChildren(...state.profiles.map((p) => h("option", { value: p.id, selected: p.id === activeProfile().id, text: p.name })));
  }
}

// ---------------------------------------------------------------- sound status

function updateSoundStatus(st = feedback.state) {
  const b = $("sound");
  if (!b) return;
  const on = st === "running";
  b.className = `soundpill ${on ? "on" : "off"}`;
  b.textContent = on ? t("Sound") : t("Sound off");
  b.title = on ? t("Sound is on. Click for a test chime.") : t("Click to turn sound on (browsers need a click first)");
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
  if (inProgress() && !confirm(t("Switching profile discards the current count. Continue?"))) return false;
  state.settings.activeProfile = id;
  saveSettings();
  state.session = null;
  state.lastCell = null;
  state.draft = null;
  state.capture = null;
  state.expanded.clear();
  refreshProfileSelects();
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
    unit: state.settings.wbcUnit || core.DEFAULT_UNIT,
    decimals: state.settings.wbcDecimals ?? 2,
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
        // A count sound or the completion sound replaces the click, so it is never masked.
        if (!alert) cellClick(profile, ev.cellId);
        flashTile(ev.cellId);
        break;
      case "milestone":
        feedback.play(ev.sound);
        if (s.voiceMilestones) feedback.speak(getLang(), String(ev.total));
        announce(t("{n} counted", { n: ev.total }));
        break;
      case "warning":
        feedback.play(sounds.warning);
        if (s.voiceMilestones) feedback.speak(getLang(), t("{n} left", { n: ev.remaining }));
        break;
      case "complete":
        feedback.play(sounds.complete);
        if (s.voiceComplete) feedback.speak(getLang(), t("Count complete"));
        announce(t("Count complete, {n} cells", { n: ev.total }));
        break;
      case "cellLimit":
        feedback.play(sounds.cellLimit);
        if (s.voiceMilestones && c) feedback.speak(getLang(), t("{name} limit", { name: c.abbr }));
        break;
      case "rejected":
        feedback.play(sounds.rejected);
        if (ev.reason === "cellLimit" && c) announce(t("{name} is at its limit", { name: c.name }));
        break;
      case "unmapped":
        feedback.play(sounds.unmapped);
        break;
      case "undo":
        state.lastCell = ev.cellId;
        feedback.play(sounds.undo);
        if (s.voiceUndo && c) feedback.speak(getLang(), t("Undo {name}", { name: c.name }));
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
  const target = e.target;
  if (target && (target.isContentEditable || FORM_TAGS.test(target.tagName))) {
    if (e.key === "Escape" || e.key === "Enter") target.blur();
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

/** Settings → Cells & keys → key button: the next key press becomes the mapping. */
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
    toast(t("{key} is reserved. Choose another key.", { key: core.keyLabel(e.code) }));
    renderSettings();
    return;
  }
  const { profile, moved } = core.assignKey(state.draft, target, e.code);
  state.draft = profile;
  const saved = commitDraft();
  if (target.cell !== undefined) {
    if (state.settings.keyTick !== "off") cellClick(state.draft, target.cell);
    else feedback.play("tick");
  } else {
    feedback.play(state.draft.sounds.undo);
  }
  const name = target.cell !== undefined ? (state.draft.cells.find((c) => c.id === target.cell) || {}).name : t("Undo");
  let msg = `${core.keyLabel(e.code)} → ${name || t("cell")}`;
  if (moved) msg += ` · ${t("{name} moved to {key}", { name: moved.name, key: moved.to ? core.keyLabel(moved.to) : t("no key") })}`;
  if (!saved) msg += " · not saved yet";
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
    if (state.settings.keyTick !== "off") cellClick(p, c.id);
    else feedback.play("tick");
    text = c.name;
    kind = "cell";
  } else if (p.undoKeys.includes(e.code)) {
    feedback.play(p.sounds.undo);
    text = t("Undo last cell");
    kind = "undo";
  } else {
    feedback.play(p.sounds.unmapped);
    text = t("Not assigned");
    kind = "none";
  }
  state.testLog.unshift({ key: core.keyLabel(e.code), text, kind });
  state.testLog = state.testLog.slice(0, 6);
  for (const row of document.querySelectorAll("[data-cellrow]")) {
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
  renderSettings();
}

function drawTestLog() {
  const box = $("testlog");
  if (!box) return;
  box.replaceChildren(...(state.testLog.length
    ? state.testLog.map((row, i) => h("div", { class: `testrow ${row.kind} ${i === 0 ? "latest" : ""}` }, h("kbd", { text: row.key }), h("span", { text: row.text })))
    : [h("div", { class: "muted", text: t("Press any key. Nothing is counted. Esc stops.") })]));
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
  const show = state.authed && state.view === "count" && (state.paused || state.audioLost || !state.armed);
  o.hidden = !show;
  if (!show) return;
  const p = activeProfile();
  const go = (label) => h("button", { class: "primary big", onclick: () => { arm({ chime: true }); releaseFocus(); }, text: label });
  let card;
  if (state.paused) {
    card = [h("h2", { text: t("Counting paused") }),
      h("p", { text: t("The window lost focus. Keys pressed meanwhile were not counted.") }), go(t("Resume"))];
  } else if (state.audioLost) {
    card = [h("h2", { text: t("Sound stopped") }),
      h("p", { text: t("The audio output paused (for example headphones unplugged). Counts are kept.") }), go(t("Turn sound on"))];
  } else {
    card = [h("div", { class: "eyebrow", text: p.name }), h("h2", { text: t("Ready to count") }),
      h("p", { text: t("Start turns on sound; you will hear a short chime. Keep this window in front.") }), go(t("Start"))];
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
  const finished = !!s.finishedAt;
  const ghost = (text, onclick, cls = "") => h("button", { class: `ghost ${cls}`, onclick: () => { releaseFocus(); onclick(); }, text });

  const head = h("section", { class: "counthead noprint" },
    h("div", { class: "ch-left" },
      profileSelect((e) => {
        if (!setActiveProfile(e.target.value)) e.target.value = activeProfile().id;
        e.target.blur();
        renderCount();
      }),
      h("input", {
        class: "sample", type: "text", maxlength: "40", autocomplete: "off", spellcheck: "false",
        placeholder: t("Sample ID"), "aria-label": t("Sample or slide ID (no patient names)"), value: s.sampleId || "",
        oninput: (e) => { state.session.sampleId = e.target.value.slice(0, 40); store.saveSession(state.session); syncEntry(); },
      })),
    h("div", { class: "ch-total" },
      h("span", { id: "total", class: "total-n" }),
      h("span", { class: "total-of", text: p.limit ? `/ ${p.limit}` : "" })),
    h("div", { class: "ch-actions" },
      ghost(t("Undo"), () => applyResult(core.undo(p, state.session), p)),
      !finished && ghost(p.limit ? t("Stop") : t("Finish"), () => {
        if (!state.session.log.length) return;
        if (!p.limit || confirm(t("Stop this count before reaching the limit?"))) {
          state.session = core.finishEarly(state.session);
          recordFinished(p);
          store.saveSession(state.session);
          feedback.play(p.sounds.complete);
          renderCount();
        }
      }),
      finished
        ? h("button", { class: "primary", onclick: () => { releaseFocus(); newCount(); }, text: t("New count") })
        : ghost(t("Reset"), () => { if (!inProgress() || confirm(t("Discard the current count?"))) newCount(); }, "danger")));

  const bar = h("div", { class: "progressline noprint" },
    h("div", { class: "progress" }, h("div", { id: "progress", class: "progress-fill" })),
    h("div", { class: "status-line" }, h("span", { id: "status", class: "status" }), h("span", { id: "last", class: "muted" })));

  const roleTag = { extra: t("extra"), nrbc: "NRBC" };
  const grid = h("section", { class: "grid noprint", "aria-label": t("Cell types") },
    p.cells.map((c) => h("div", { class: `tile ${c.inTotal ? "" : "excluded"}`, "data-cell": c.id, style: { "--cell": c.color } },
      h("div", { class: "tile-top" }, h("kbd", { text: core.keyLabel(c.key) }), h("span", { class: "tile-pct", "data-pct": "" })),
      h("div", { class: "tile-count", "data-count": "" }),
      h("div", { class: "tile-name" }, h("i", { class: "dot", "aria-hidden": "true" }), c.name,
        c.inTotal ? null : h("span", { class: "tag", text: roleTag[core.cellRole(c)] })))));

  root.replaceChildren(head, bar, grid);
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
  const totalEl = $("total");
  if (!totalEl) return;
  totalEl.textContent = total;
  $("progress").style.width = `${p.limit ? Math.min(100, (total / p.limit) * 100) : 0}%`;
  const st = $("status");
  st.textContent = s.finishedAt
    ? (s.finishedEarly ? t("Stopped early") : t("Complete"))
    : (s.log.length ? (p.limit ? t("{n} to go", { n: p.limit - total }) : t("Counting")) : t("Ready"));
  st.classList.toggle("done", !!s.finishedAt);
  const last = p.cells.find((c) => c.id === state.lastCell);
  $("last").textContent = last ? t("Last: {name}", { name: last.name }) : "";
  for (const c of p.cells) {
    const tile = document.querySelector(`.tile[data-cell="${CSS.escape(c.id)}"]`);
    if (!tile) continue;
    const n = s.counts[c.id] || 0;
    tile.querySelector("[data-count]").textContent = c.limit ? `${n}/${c.limit}` : n;
    tile.querySelector("[data-pct]").textContent = total ? `${((n / total) * 100).toFixed(1)}%` : "";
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
  const unit = unitOf(entry);
  const dec = decimalsOf(entry);
  const wrap = h("section", { class: "results sec", "aria-label": t("Results") });
  const fmtAbs = (v) => (v === null ? "" : v.toFixed(dec));
  const draw = () => {
    const res = core.results(entry.profile, entry.counts, entry.wbc, dec);
    const rows = res.rows;
    const table = h("table", { class: "table" },
      h("thead", {}, h("tr", {}, h("th", { text: t("Cell") }), h("th", { class: "num", text: t("Count") }), h("th", { class: "num", text: "%" }), h("th", { class: "num", text: unit }))),
      h("tbody", {},
        rows.filter((r) => r.inTotal).map((r) => h("tr", {},
          h("td", { text: r.name }), h("td", { class: "num", text: r.count }), h("td", { class: "num", text: r.pct.toFixed(1) }), h("td", { class: "num", text: fmtAbs(r.absolute) }))),
        h("tr", { class: "sum" }, h("td", { text: t("Total") }), h("td", { class: "num", text: res.total }), h("td", { class: "num", text: res.total ? "100.0" : "" }), h("td", { class: "num", text: res.wbc === null ? "" : res.wbc })),
        rows.filter((r) => !r.inTotal).map((r) => h("tr", { class: "extra" },
          h("td", { text: r.name }), h("td", { class: "num", text: r.count }), h("td", { class: "num", text: `${r.per100.toFixed(1)}/100` }), h("td", {})))));
    const meta = h("p", { class: "muted" },
      `${entry.profile.name} · ${new Date(entry.finishedAt).toLocaleString()}`,
      entry.finishedEarly ? " · stopped early" : "");
    const corrected = res.correctedWbc !== null
      ? h("div", { class: "callout" }, h("span", { text: t("NRBC-corrected WBC") }), h("strong", { text: `${res.correctedWbc.toFixed(dec)} ${unit}` }))
      : null;
    return [meta, corrected, table];
  };

  const body = h("div", {});
  const redraw = () => body.replaceChildren(...draw());
  const wbcInput = h("input", {
    type: "number", min: "0", step: "any", inputmode: "decimal", class: "wbc", placeholder: t("WBC"),
    "aria-label": t("WBC in {unit}", { unit }), value: entry.wbc ?? "",
    oninput: (e) => {
      const v = parseFloat(e.target.value);
      entry.wbc = Number.isFinite(v) && v > 0 ? v : null;
      if (live) { state.session.wbc = entry.wbc; store.saveSession(state.session); }
      store.saveHistory(state.history);
      redraw();
    },
  });
  const sampleInput = live ? null : h("input", {
    type: "text", maxlength: "40", value: entry.sampleId || "", placeholder: t("Sample ID"), "aria-label": t("Sample ID"),
    oninput: (e) => { entry.sampleId = e.target.value.slice(0, 40); store.saveHistory(state.history); },
  });
  const metaText = () => ({ profileName: entry.profile.name, sampleId: entry.sampleId, finishedAt: entry.finishedAt, finishedEarly: entry.finishedEarly, limit: entry.profile.limit, unit });

  wrap.append(
    h("header", { class: "sec-head row-between" },
      h("h2", { text: entry.sampleId ? `${t("Results")} · ${entry.sampleId}` : t("Results") }),
      h("div", { class: "toolbar noprint" },
        sampleInput,
        h("label", { class: "inline-field" }, wbcInput, h("span", { class: "unit", text: unit })),
        h("button", { class: "ghost", onclick: () => copyText(core.reportText(metaText(), core.results(entry.profile, entry.counts, entry.wbc, dec))), text: t("Copy") }),
        h("button", { class: "ghost", onclick: () => download(`cellcount-${(entry.sampleId || "result").replace(/[^\w-]+/g, "_")}.csv`, "text/csv", core.reportCsv([{ ...entry, unit, decimals: dec }])), text: t("CSV") }),
        h("button", { class: "ghost", onclick: () => window.print(), text: t("Print") }))),
    body);
  redraw();
  return wrap;
}

// ---------------------------------------------------------------- settings: editing the active profile

function ensureDraft() {
  const p = activeProfile();
  if (!state.draft || state.editId !== p.id) {
    state.editId = p.id;
    state.draft = clone(p);
    state.editErrors = core.validateProfile(p, t);
  }
}

/** Validate the working copy and save it when valid. Changes apply at once. */
function commitDraft({ names = false } = {}) {
  const norm = core.normalizeProfile(state.draft);
  norm.id = state.editId;
  const errs = core.validateProfile(norm, t);
  state.editErrors = errs;
  drawEditStatus();
  if (errs.length) return false;
  const i = state.profiles.findIndex((p) => p.id === state.editId);
  if (i >= 0) state.profiles[i] = norm;
  saveProfiles();
  if (names) refreshProfileSelects();
  return true;
}

function drawEditStatus() {
  const box = $("editstatus");
  if (!box) return;
  const errs = state.editErrors;
  box.hidden = !errs.length;
  box.replaceChildren(...(errs.length
    ? [h("strong", { text: t("Not saved until fixed") }), h("ul", {}, errs.map((e) => h("li", { text: e })))]
    : []));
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
  if (!setActiveProfile(p.id)) refreshProfileSelects();
  renderSettings();
}

function importProfiles(file) {
  const reader = new FileReader();
  reader.onload = () => {
    let data;
    try { data = JSON.parse(reader.result); } catch { toast(t("That file is not valid JSON")); return; }
    const list = Array.isArray(data) ? data : Array.isArray(data.profiles) ? data.profiles : [data];
    let ok = 0;
    const bad = [];
    for (const raw of list) {
      const p = core.normalizeProfile(raw);
      p.id = uniqueId(p.id);
      const errs = core.validateProfile(p, t);
      if (errs.length) bad.push(`${p.name}: ${errs[0]}`);
      else { state.profiles.push(p); ok++; }
    }
    saveProfiles();
    refreshProfileSelects();
    toast(`${t("Imported: {n}", { n: ok })}${bad.length ? ` · ${t("skipped")}: ${bad.join("; ")}` : ""}`);
    renderSettings();
  };
  reader.readAsText(file);
}

// ---------------------------------------------------------------- settings: cells & keys

function keyButton(code, target) {
  const cap = state.capture;
  const capturing = !!cap && cap.cell === target.cell && cap.undo === target.undo;
  return h("button", {
    type: "button",
    class: `keybtn ${capturing ? "capturing" : ""} ${code ? "" : "missing"}`,
    title: capturing ? t("Press the key now (Esc cancels)") : t("Click, then press a key"),
    "aria-label": capturing ? t("Press the key to assign, Esc to cancel") : t("Key {key}. Click to change", { key: core.keyLabel(code) }),
    onclick: () => {
      state.testing = false;
      state.capture = capturing ? null : target;
      preview(() => {});
      renderSettings();
    },
    text: capturing ? t("Press a key…") : (code ? core.keyLabel(code) : t("Set key")),
  });
}

const ROLE_OPTIONS = [["total", "Total"], ["extra", "Extra /100"], ["nrbc", "NRBC"]];

function renderCellsPanel() {
  ensureDraft();
  const d = state.draft;
  const tones = state.settings.keyTick === "pitch";
  const later = (fn, opts) => (e) => { fn(e); commitDraft(opts); };
  const now = (fn) => () => { fn(); commitDraft(); renderSettings(); };
  const fileInput = h("input", { type: "file", accept: "application/json,.json", hidden: true, onchange: (e) => { if (e.target.files[0]) importProfiles(e.target.files[0]); e.target.value = ""; } });
  const presetSel = h("select", { "aria-label": t("Preset") }, core.presetProfiles(getLang()).map((p) => h("option", { value: p.id, text: p.name })));

  const profileSec = section(t("Profile"), null,
    srow(t("Profile"), null, profileSelect((e) => { if (!setActiveProfile(e.target.value)) e.target.value = activeProfile().id; renderSettings(); })),
    srow(t("Name"), null, h("input", { type: "text", value: d.name, maxlength: "80", "aria-label": t("Profile name"), oninput: later((e) => { d.name = e.target.value; }, { names: true }) })),
    srow(t("Total limit"), t("Counting stops at this many cells."), h("input", {
      type: "number", class: "num-input", min: "1", max: String(core.MAX_LIMIT), placeholder: t("none"), value: d.limit ?? "", "aria-label": t("Total limit"),
      oninput: later((e) => { d.limit = e.target.value === "" ? null : Number(e.target.value); }),
    })),
    h("details", { class: "more" }, h("summary", { text: t("Manage profiles") }),
      h("div", { class: "toolbar wrap" },
        h("button", { class: "ghost", onclick: () => { const p = { ...core.normalizeProfile(clone(d)), name: t("Copy of {name}", { name: d.name }).slice(0, 80) }; p.id = uniqueId(`${d.id}_copy`); addProfile(p); toast(t("Copy created")); }, text: t("Duplicate") }),
        h("button", { class: "ghost", onclick: () => download(`${d.id}.cellprofile.json`, "application/json", JSON.stringify({ app: "cellcounter", version: core.SCHEMA_VERSION, profiles: [core.normalizeProfile(d)] }, null, 2)), text: t("Export") }),
        h("button", { class: "ghost", onclick: () => download("cellcounter-profiles.json", "application/json", JSON.stringify({ app: "cellcounter", version: core.SCHEMA_VERSION, profiles: state.profiles }, null, 2)), text: t("Export all") }),
        h("button", { class: "ghost", onclick: () => fileInput.click(), text: t("Import…") }),
        h("button", {
          class: "ghost danger", disabled: state.profiles.length < 2,
          onclick: () => {
            if (!confirm(t("Delete the profile \"{name}\"? Saved results keep their own copy.", { name: d.name }))) return;
            if (inProgress() && !confirm(t("This discards the current count. Continue?"))) return;
            state.profiles = state.profiles.filter((p) => p.id !== state.editId);
            saveProfiles();
            state.settings.activeProfile = state.profiles[0].id;
            saveSettings();
            state.session = null;
            state.draft = null;
            renderSettings();
          },
          text: t("Delete"),
        }),
        fileInput),
      h("div", { class: "toolbar" }, presetSel,
        h("button", { class: "ghost", onclick: () => { const src = core.presetProfiles(getLang()).find((p) => p.id === presetSel.value); addProfile({ ...clone(src), id: uniqueId(src.id) }); }, text: t("Add preset") }))));

  const toneUse = new Map();
  d.cells.forEach((c) => { const tone = core.toneOf(d, c.id); toneUse.set(tone, (toneUse.get(tone) || 0) + 1); });

  const cellRow = (c, i) => {
    const open = state.expanded.has(c.id);
    const row = h("div", { class: `cellrow ${!c.key ? "nokey" : ""}`, "data-cellrow": c.id },
      h("input", { type: "color", class: "swatch", value: c.color || core.defaultColor(i), "aria-label": t("Colour"), oninput: later((e) => { c.color = e.target.value; }) }),
      h("input", { type: "text", class: "cname", value: c.name, maxlength: "60", placeholder: t("Cell type"), "aria-label": t("Cell type"), oninput: later((e) => { c.name = e.target.value; }) }),
      h("input", { type: "text", class: "cabbr", value: c.abbr, maxlength: "10", placeholder: t("Short"), "aria-label": t("Short name"), oninput: later((e) => { c.abbr = e.target.value; }) }),
      keyButton(c.key, { cell: c.id }),
      h("select", {
        class: "crole", "aria-label": t("Counted as"), title: t("Total: counts toward the limit. Extra: reported per 100 counted cells. NRBC: extra, and corrects the WBC."),
        onchange: (e) => { const from = core.setCellRole(d, c.id, e.target.value); if (from) toast(t("NRBC moved from {name}", { name: from })); commitDraft(); renderSettings(); },
      }, ROLE_OPTIONS.map(([v, label]) => h("option", { value: v, selected: core.cellRole(c) === v, text: t(label) }))),
      h("button", { class: `icon ${open ? "on" : ""}`, type: "button", "aria-expanded": String(open), "aria-label": t("More options"), title: t("More options"), onclick: () => { if (open) state.expanded.delete(c.id); else state.expanded.add(c.id); renderSettings(); }, text: "⋯" }));
    if (!open) return row;
    return [row, h("div", { class: "cellmore" },
      h("label", { class: "inline-field" }, h("span", { text: t("Own limit") }),
        h("input", { type: "number", class: "num-input", min: "1", placeholder: t("none"), value: c.limit ?? "", oninput: later((e) => { c.limit = e.target.value === "" ? null : Number(e.target.value); }) })),
      tones ? h("label", { class: "inline-field" }, h("span", { text: t("Click tone") }),
        h("select", { onchange: (e) => { c.tone = e.target.value === "" ? null : Number(e.target.value); commitDraft(); preview(() => cellClick(state.draft, c.id)); } },
          h("option", { value: "", selected: c.tone === null || c.tone === undefined, text: `${t("Auto")} (${toneName(i % TONE_COUNT)})` }),
          Array.from({ length: TONE_COUNT }, (_, n) => h("option", { value: String(n), selected: c.tone === n, text: toneName(n) }))),
        h("button", { class: "icon", type: "button", "aria-label": t("Play"), onclick: () => preview(() => cellClick(state.draft, c.id)), text: "▶" }),
        toneUse.get(core.toneOf(d, c.id)) > 1 ? h("span", { class: "warn", text: t("shared tone") }) : null) : null,
      h("span", { class: "spacer" }),
      h("button", { class: "ghost", disabled: i === 0, onclick: now(() => { [d.cells[i - 1], d.cells[i]] = [d.cells[i], d.cells[i - 1]]; }), text: t("↑ Up") }),
      h("button", { class: "ghost", disabled: i === d.cells.length - 1, onclick: now(() => { [d.cells[i + 1], d.cells[i]] = [d.cells[i], d.cells[i + 1]]; }), text: t("↓ Down") }),
      h("button", { class: "ghost danger", onclick: now(() => { if (confirm(t("Remove {name}?", { name: c.name || t("this cell type") }))) { d.cells.splice(i, 1); state.expanded.delete(c.id); } }), text: t("Remove") }))];
  };

  const addCell = () => {
    const id = `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
    d.cells.push({ id, name: "", abbr: "", key: "", inTotal: true, nrbc: false, limit: null, color: core.defaultColor(d.cells.length), tone: null });
    commitDraft();
    state.capture = { cell: id };
    state.testing = false;
    renderSettings();
    toast(t("Press the key for the new cell type, then type its name"));
  };

  const cellsSec = h("section", { class: "sec" },
    h("header", { class: "sec-head row-between" },
      h("div", {}, h("h2", { text: t("Cells and keys") }),
        h("p", { class: "sec-desc", text: t("Click a key, then press the key to use. A key already in use swaps.") })),
      h("button", { class: state.testing ? "primary" : "ghost", onclick: () => (state.testing ? stopTest() : startTest()), text: state.testing ? t("Stop test") : t("Test keys") })),
    state.testing ? h("div", { id: "testlog", class: "testlog", "aria-live": "polite" }) : null,
    h("div", { class: "cellhead", "aria-hidden": "true" }, h("span", {}), h("span", { text: t("Cell type") }), h("span", { text: t("Short") }), h("span", { text: t("Key") }), h("span", { text: t("Counted as") }), h("span", {})),
    h("div", { class: "celllist" }, d.cells.map(cellRow)),
    h("div", { class: "toolbar" }, h("button", { class: "ghost", onclick: addCell, text: t("+ Add cell type") })),
    h("p", { class: "sec-foot", text: t("Counted as — Total: counts toward the limit. Extra /100: counted alongside, reported per 100 counted cells (e.g. smudge cells). NRBC: like extra, and gives the NRBC-corrected WBC in the results.") }));

  const undoSec = section(t("Undo"), t("Removes the last counted cell."),
    h("div", { class: "toolbar wrap" },
      d.undoKeys.map((k, i) => h("span", { class: "chipgroup" },
        keyButton(k, { undo: i }),
        d.undoKeys.length > 1 ? h("button", { class: "icon", "aria-label": t("Remove undo key"), onclick: now(() => { d.undoKeys.splice(i, 1); }), text: "✕" }) : null)),
      d.undoKeys.length < 4 ? h("button", { class: "ghost", onclick: () => { d.undoKeys.push(""); state.capture = { undo: d.undoKeys.length - 1 }; state.testing = false; renderSettings(); }, text: t("+ Add") }) : null));

  return [profileSec, cellsSec, undoSec];
}

// ---------------------------------------------------------------- settings: sounds

const ruleLabel = (m) => (m.once ? t("At {n}", { n: m.every }) : t("Every {n}", { n: m.every }));

function drawSchedule() {
  const box = $("schedule");
  if (!box || !state.draft) return;
  const p = core.normalizeProfile(state.draft);
  const list = core.soundSchedule(p, 1000);
  const shown = list.length > 16 ? [...list.slice(0, 13), null, ...list.slice(-2)] : list;
  box.replaceChildren(
    h("span", { class: "muted", text: p.limit ? t("Sounds while counting to {n}:", { n: p.limit }) : t("Sounds at:") }),
    ...(list.length
      ? shown.map((x) => (x ? h("span", { class: `chip ${x.kind}`, title: t(SOUND_LABELS[x.sound] || x.sound), text: x.kind === "complete" ? `${x.total} ${t("end")}` : x.kind === "warning" ? `${x.total} ${t("warning")}` : String(x.total) }) : h("span", { class: "muted", text: "…" })))
      : [h("span", { class: "muted", text: t("none") })]));
}

async function soundTour() {
  stopTour();
  await feedback.unlock();
  const p = state.draft || activeProfile();
  const steps = [];
  if (state.settings.keyTick !== "off") {
    const cells = p.cells.slice(0, 4);
    steps.push([`${t("Key clicks")}: ${cells.map((c) => c.abbr).join(", ")}`, () => cells.forEach((c, i) => state.tourTimers.push(setTimeout(() => cellClick(p, c.id), i * 280)))]);
  }
  [...p.milestones].sort((a, b) => a.every - b.every).forEach((m) => steps.push([t("{rule} cells", { rule: ruleLabel(m) }), () => feedback.play(m.sound)]));
  if (p.warnBefore) steps.push([t("{n} cells left", { n: p.warnBefore }), () => feedback.play(p.sounds.warning)]);
  steps.push([`${t("Count complete")}${p.limit ? ` (${p.limit})` : ""}`, () => feedback.play(p.sounds.complete)]);
  steps.push([t("Undo"), () => feedback.play(p.sounds.undo)]);
  steps.push([t("Key refused after the end"), () => feedback.play(p.sounds.rejected)]);
  steps.push([t("A cell reached its own limit"), () => feedback.play(p.sounds.cellLimit)]);
  steps.push([t("Key with no cell"), () => feedback.play(p.sounds.unmapped)]);
  steps.push([t("Window lost focus"), () => feedback.play("alarm")]);
  let at = 0;
  steps.forEach(([label, fn], i) => {
    state.tourTimers.push(setTimeout(() => {
      const box = $("tour");
      if (box) box.textContent = `${i + 1}/${steps.length} · ${label}`;
      if (state.settings.voiceMilestones) feedback.speak(getLang(), label);
      fn();
    }, at));
    at += 1700;
  });
  state.tourTimers.push(setTimeout(() => { const box = $("tour"); if (box) box.textContent = t("Done."); }, at));
}

function stopTour() {
  state.tourTimers.forEach(clearTimeout);
  state.tourTimers = [];
  const box = $("tour");
  if (box) box.textContent = "";
}

function renderSoundsPanel() {
  ensureDraft();
  const s = state.settings;
  const d = state.draft;
  const set = (k, v, rerender = false) => { s[k] = v; saveSettings(); if (rerender) renderSettings(); };
  const changed = () => { commitDraft(); drawSchedule(); };
  const structural = () => { commitDraft(); renderSettings(); };
  const addRule = (every, once = false) => {
    if (d.milestones.some((m) => m.every === every && !!m.once === once)) { toast(t("{rule} is already there", { rule: ruleLabel({ every, once }) })); return; }
    d.milestones.push({ every, sound: once ? "long" : every <= 10 ? "blip" : every < 100 ? "double" : "triple", once });
    structural();
  };
  const clicksOn = s.keyTick !== "off";
  const eventSounds = [
    ["complete", t("Count complete")], ["warning", t("Warning before the end")], ["undo", t("Undo")],
    ["rejected", t("Key refused")], ["cellLimit", t("Cell reaches its own limit")], ["unmapped", t("Key with no cell")],
  ];

  const countSec = section(t("Count sounds"), t("When a sound plays while counting with \"{name}\".", { name: d.name }),
    h("div", { class: "rules" },
      d.milestones.map((m, i) => h("div", { class: "rule" },
        h("select", { "aria-label": t("When"), onchange: (e) => { m.once = e.target.value === "at"; changed(); } },
          h("option", { value: "every", selected: !m.once, text: t("Every") }),
          h("option", { value: "at", selected: !!m.once, text: t("Only at") })),
        h("input", { type: "number", min: "1", class: "num-input", value: m.every || "", "aria-label": t("Count"), oninput: (e) => { m.every = e.target.value === "" ? 0 : Number(e.target.value); changed(); } }),
        h("span", { class: "muted", text: t("cells") }),
        soundSelect(m.sound, (v) => { m.sound = v; changed(); }),
        h("button", { class: "icon", title: t("Remove"), "aria-label": t("Remove this count sound"), onclick: () => { d.milestones.splice(i, 1); structural(); }, text: "✕" }))),
      d.milestones.length ? null : h("p", { class: "muted", text: t("No count sounds. Only the end of the count makes a sound.") })),
    h("div", { class: "toolbar wrap" },
      [10, 25, 50, 100].map((n) => h("button", { class: "chipbtn", onclick: () => addRule(n), text: `+ ${t("Every {n}", { n })}` })),
      h("button", { class: "chipbtn", onclick: () => addRule(d.limit ? Math.max(1, Math.round(d.limit / 2)) : 50, true), text: t("+ Only at…") })),
    h("div", { id: "schedule", class: "schedule" }),
    srow(t("Warning before the end"), t("Cells left when the warning sounds."), h("input", {
      type: "number", min: "0", class: "num-input", value: d.warnBefore || "", placeholder: t("off"), "aria-label": t("Warning before the end"),
      oninput: (e) => { d.warnBefore = Number(e.target.value) || 0; changed(); },
    })));

  const clickSec = section(t("Key clicks"), null,
    srow(t("Click on every key press"), t("Off: only count sounds, the end and errors."), toggle(clicksOn, (on) => { set("keyTick", on ? "same" : "off", true); if (on) preview(() => cellClick(d, d.cells[0].id)); }, t("Click on every key press"))),
    clicksOn ? srow(t("Click"), null, seg([["same", t("Same for all")], ["pitch", t("Tone per cell")]], s.keyTick, (v) => { set("keyTick", v, true); preview(() => cellClick(d, d.cells[0].id)); }, t("Click"))) : null,
    clicksOn ? srow(t("Click volume"), null, range(s.clickVolume, (v) => set("clickVolume", v), () => preview(() => cellClick(d, d.cells[0].id)), t("Click volume"))) : null);

  const outSec = section(t("Output"), null,
    srow(t("Volume"), null, range(s.volume, (v) => set("volume", v), () => preview(() => feedback.play("double")), t("Volume"))),
    srow(t("Tone"), t("Buzzer imitates a PC beeper through your speakers; a web page cannot use the motherboard buzzer itself."), seg([["soft", t("Soft")], ["buzzer", t("Buzzer")]], s.timbre, (v) => { set("timbre", v, true); preview(() => feedback.play("triple")); }, t("Tone"))),
    srow(t("Keep headphones awake"), t("Stops wireless headsets cutting off the first sound after silence."), toggle(!!s.keepAwake, (v) => set("keepAwake", v), t("Keep headphones awake"))));

  const voiceSec = section(t("Voice"), null,
    srow(t("Say which cell an undo removed"), null, toggle(!!s.voiceUndo, (v) => set("voiceUndo", v), t("Say which cell an undo removed"))),
    srow(t("Say the total at count sounds"), null, toggle(!!s.voiceMilestones, (v) => set("voiceMilestones", v), t("Say the total"))),
    srow(t("Say \"Count complete\""), null, toggle(!!s.voiceComplete, (v) => set("voiceComplete", v), t("Say count complete"))));

  const learnSec = section(t("Learn the sounds"), t("Plays every sound of this profile in order, with its name."),
    h("div", { class: "toolbar" },
      h("button", { class: "primary", onclick: soundTour, text: t("▶ Sound tour") }),
      h("button", { class: "ghost", onclick: stopTour, text: t("Stop") }),
      h("span", { id: "tour", class: "tour", "aria-live": "polite" })),
    h("details", { class: "more" }, h("summary", { text: t("Event sounds") }),
      eventSounds.map(([k, label]) => srow(label, null, soundSelect(d.sounds[k], (v) => { d.sounds[k] = v; commitDraft(); })))));

  return [countSec, clickSec, outSec, voiceSec, learnSec];
}

// ---------------------------------------------------------------- settings: results

function renderResultsPanel() {
  const s = state.settings;
  const preset = core.WBC_UNITS.includes(s.wbcUnit);
  const set = (k, v) => { s[k] = v; saveSettings(); renderSettings(); };
  const custom = h("input", {
    type: "text", maxlength: "16", value: preset ? "" : s.wbcUnit, placeholder: t("e.g. ×10⁹/L"), "aria-label": t("Custom unit"),
    oninput: (e) => { s.wbcUnit = e.target.value.trim() || core.DEFAULT_UNIT; saveSettings(); drawExample(); },
  });
  const example = h("p", { class: "example" });
  const drawExample = () => {
    const unit = s.wbcUnit || core.DEFAULT_UNIT;
    const big = /µL|mm³/.test(unit) && !/×10/.test(unit);
    const wbc = big ? 7400 : 7.4;
    const dec = s.wbcDecimals ?? 2;
    example.textContent = t("Example: WBC {wbc} {unit}, neutrophils 60% → {abs} {unit}", { wbc, unit, abs: (wbc * 0.6).toFixed(dec) });
  };
  drawExample();
  return [section(t("Results"), t("Enter the WBC from the analyser after a count to get absolute counts and the NRBC-corrected WBC."),
    srow(t("WBC unit"), t("Absolute counts use the same unit as the WBC you enter; the formula is the same for every unit."), h("select", {
      "aria-label": t("WBC unit"),
      onchange: (e) => { if (e.target.value === "custom") { s.wbcUnit = ""; saveSettings(); renderSettings(); } else set("wbcUnit", e.target.value); },
    }, core.WBC_UNITS.map((u) => h("option", { value: u, selected: u === s.wbcUnit, text: u })), h("option", { value: "custom", selected: !preset, text: t("Custom…") }))),
    preset ? null : srow(t("Custom unit"), null, custom),
    srow(t("Decimals"), t("For absolute counts and the corrected WBC."), seg([[0, "0"], [1, "1"], [2, "2"], [3, "3"]], s.wbcDecimals ?? 2, (v) => set("wbcDecimals", v), t("Decimals"))),
    example,
    h("p", { class: "sec-foot", text: t("Finished results keep the unit they were counted with.") }))];
}

// ---------------------------------------------------------------- settings: general

function renderGeneralPanel() {
  const s = state.settings;
  const set = (k, v, rerender = false) => { s[k] = v; saveSettings(); applyTheme(); if (rerender) renderSettings(); };
  return [
    section(t("Keys"), null,
      srow(t("Count a held key once"), t("Recommended."), toggle(!!s.ignoreRepeat, (v) => set("ignoreRepeat", v), t("Count a held key once"))),
      srow(t("Ignore double presses within"), t("Milliseconds; helps with a worn keyboard. 0 = off."), h("input", {
        type: "number", min: "0", max: "500", step: "10", class: "num-input", value: s.debounceMs, "aria-label": t("Debounce in milliseconds"),
        oninput: (e) => set("debounceMs", Math.max(0, Math.min(500, Number(e.target.value) || 0))),
      })),
      srow(t("Alarm if the window loses focus"), t("Keys pressed while another window is in front are not counted."), toggle(!!s.focusAlarm, (v) => set("focusAlarm", v), t("Alarm if the window loses focus")))),
    section(t("Appearance"), null,
      srow(t("Language"), null, langSwitch((v) => { s.lang = v; saveSettings(); applyLang(v); renderSettings(); })),
      srow(t("Theme"), null, seg([["auto", t("Auto")], ["dark", t("Dark")], ["light", t("Light")]], s.theme, (v) => set("theme", v, true), t("Theme")))),
    section(t("Reset"), null,
      srow(t("Restore presets"), t("Replaces your profiles and settings in your account."), h("button", {
        class: "ghost danger",
        onclick: () => {
          if (inProgress() && !confirm(t("This discards the current count. Continue?"))) return;
          if (!confirm(t("Replace all your profiles and settings with the presets?"))) return;
          const d = store.defaultData(getLang());
          state.profiles = d.profiles;
          state.settings = { ...d.settings, settingsTab: "general" };
          state.session = null;
          state.draft = null;
          saveProfiles();
          saveSettings();
          applyTheme();
          renderSettings();
          toast(t("Presets restored"));
        },
        text: t("Restore"),
      }))),
  ];
}

const SETTINGS_TABS = [["cells", "Cells & keys"], ["sound", "Sounds"], ["results", "Results"], ["general", "General"]];

function renderSettings() {
  let tab = state.settings.settingsTab;
  if (!SETTINGS_TABS.some(([id]) => id === tab)) tab = "cells";
  if (tab !== "cells") { state.capture = null; state.testing = false; }
  if (tab !== "sound") stopTour();
  const nav = h("nav", { class: "snav", "aria-label": t("Settings") }, SETTINGS_TABS.map(([id, label]) => h("button", {
    class: id === tab ? "on" : "", "aria-current": id === tab ? "page" : "false",
    onclick: () => { state.settings.settingsTab = id; store.saveSettings(state.settings); renderSettings(); },
    text: t(label),
  })));
  const panel = tab === "sound" ? renderSoundsPanel() : tab === "results" ? renderResultsPanel() : tab === "general" ? renderGeneralPanel() : renderCellsPanel();
  const status = h("div", { id: "editstatus", class: "errors", role: "alert", hidden: true });
  $("view-settings").replaceChildren(h("div", { class: "settings-layout" }, nav, h("div", { class: "spanel" }, status, ...panel)));
  drawEditStatus();
  drawTestLog();
  drawSchedule();
  const cap = document.querySelector(".keybtn.capturing");
  if (cap) cap.focus();
}

// ---------------------------------------------------------------- history view

function renderHistory() {
  const root = $("view-history");
  if (state.historyView) {
    const e = state.history.find((x) => x.id === state.historyView);
    if (e) {
      root.replaceChildren(
        h("div", { class: "toolbar noprint" }, h("button", { class: "ghost", onclick: () => { state.historyView = null; renderHistory(); }, text: t("← All results") })),
        renderResults(e, false));
      return;
    }
    state.historyView = null;
  }
  const items = state.history;
  root.replaceChildren(h("section", { class: "sec" },
    h("header", { class: "sec-head row-between" },
      h("div", {}, h("h2", { text: t("Results") }), h("p", { class: "sec-desc", text: t("Finished counts on this computer (latest {n}). Copy them into your lab system.", { n: store.HISTORY_MAX }) })),
      h("div", { class: "toolbar" },
        h("button", { class: "ghost", disabled: !items.length, onclick: () => download(`cellcounter-results-${new Date().toISOString().slice(0, 10)}.csv`, "text/csv", core.reportCsv(items.map((e) => ({ ...e, unit: unitOf(e), decimals: decimalsOf(e) })))), text: t("Export CSV") }),
        h("button", { class: "ghost danger", disabled: !items.length, onclick: () => { if (confirm(t("Delete all {n} results from this computer? This cannot be undone.", { n: items.length }))) { state.history = []; store.saveHistory([]); renderHistory(); } }, text: t("Delete all") }))),
    items.length
      ? h("div", { class: "scrollx" }, h("table", { class: "table hover" },
        h("thead", {}, h("tr", {}, [t("Finished"), t("Profile"), t("Sample"), t("Total"), ""].map((label) => h("th", { text: label })))),
        h("tbody", {}, items.map((e) => h("tr", { class: "clickable", onclick: (ev) => { if (ev.target.closest("button")) return; state.historyView = e.id; renderHistory(); } },
          h("td", { text: new Date(e.finishedAt).toLocaleString() }),
          h("td", { text: e.profile.name }),
          h("td", { text: e.sampleId || "—" }),
          h("td", { class: "num", text: `${core.totalOf(e.profile, e.counts)}${e.finishedEarly ? ` (${t("early")})` : ""}` }),
          h("td", { class: "right" },
            h("button", { class: "icon", "aria-label": t("Delete result"), title: t("Delete"), onclick: () => { if (confirm(t("Delete this result?"))) { dropEntry(e.id); renderHistory(); } }, text: "✕" })))))))
      : h("p", { class: "empty", text: t("No finished counts yet.") })));
}

// ---------------------------------------------------------------- help view

function renderHelp() {
  const p = activeProfile();
  const sound = (id) => h("button", { class: "linkish", onclick: () => preview(() => feedback.play(id)), text: `▶ ${t(SOUND_LABELS[id])}` });
  $("view-help").replaceChildren(h("div", { class: "help" },
    section(t("Counting without looking"), null,
      h("ol", { class: "steps" },
        h("li", { text: t("Settings → Cells & keys: click each cell's key and press the key to use. Test keys checks them by ear.") }),
        h("li", { text: t("Settings → Sounds: choose when sounds play (every 10, every 50, only at 75…), then play the sound tour with your headphones.") }),
        h("li", { text: t("Count: click Start (a chime confirms sound) and keep the window in front.") }),
        h("li", { text: t("Press a key per cell. Keys after the end are refused with a buzz, so you cannot over-count. Undo removes the last cell.") }),
        h("li", { text: t("At the end, enter the analyser's WBC for absolute counts and the NRBC-corrected WBC, then copy, export or print.") }))),
    section(`${t("Keys")} — ${p.name}`, null,
      h("div", { class: "scrollx" }, h("table", { class: "table" },
        h("tbody", {},
          p.cells.map((c) => h("tr", {}, h("td", {}, h("kbd", { text: core.keyLabel(c.key) })), h("td", { text: c.name }), h("td", { class: "muted", text: { total: "", extra: t("extra /100"), nrbc: "NRBC" }[core.cellRole(c)] }))),
          h("tr", {}, h("td", {}, p.undoKeys.map((k) => h("kbd", { text: core.keyLabel(k) }))), h("td", { text: t("Undo last") }), h("td", {})))))),
    section(t("Sounds"), null,
      h("ul", { class: "legend" },
        [...p.milestones].sort((a, b) => a.every - b.every).map((m) => h("li", {}, `${t("{rule} cells", { rule: ruleLabel(m) })} `, sound(m.sound))),
        p.warnBefore ? h("li", {}, `${t("{n} left", { n: p.warnBefore })} `, sound(p.sounds.warning)) : null,
        h("li", {}, `${t("Count complete")} `, sound(p.sounds.complete)),
        h("li", {}, `${t("Key refused")} `, sound(p.sounds.rejected)),
        h("li", {}, `${t("Window lost focus")} `, sound("alarm")))),
    section(t("Good practice"), null,
      h("ul", {},
        h("li", { text: t("Use slide or accession numbers, never patient names.") }),
        h("li", { text: t("The result in the laboratory information system is the record.") }),
        h("li", { text: t("Use headphones in a shared lab.") })))));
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
  saved: ["ok", "Saved", "Profiles and settings are saved to your account"],
  pending: ["busy", "Saving…", "Saving to your account"],
  saving: ["busy", "Saving…", "Saving to your account"],
  offline: ["warn", "Offline", "Kept on this computer; uploads when the server is reachable"],
  signedout: ["bad", "Not saved", "Sign in again to save"],
  error: ["bad", "Not saved", "Could not save"],
};

function setSync(status, message) {
  state.sync.status = status;
  const el = $("syncstate");
  if (!el) return;
  const [cls, text, title] = SYNC_TEXT[status] || SYNC_TEXT.error;
  el.className = `syncstate ${cls}`;
  el.textContent = t(text);
  el.title = message ? `${t(title)}: ${message}` : t(title);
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
      showAuth({ reason: t("Your sign-in has expired. Sign in again; your changes are kept and will be saved.") });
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
          const seed = profiles ? { profiles, settings } : (store.legacyData() || store.defaultData(getLang()));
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
    const seed = store.legacyData() || store.defaultData(getLang());
    profiles = seed.profiles;
    settings = seed.settings;
    push = true;
  }
  if (!settings.lang) settings.lang = getLang();
  state.profiles = profiles;
  state.settings = settings;
  applyLang(settings.lang);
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
  const ub = $("userbtn");
  ub.textContent = username.slice(0, 1).toUpperCase();
  ub.title = t("Account: {name}", { name: username });
  applyTheme();
  applyAudioSettings();
  show(location.hash.slice(1) || "count");
  if (push || store.isDirty()) {
    if (offline) { store.setDirty(true); setSync("offline"); } else { await pushNow(); }
  } else {
    setSync(offline ? "offline" : "saved");
  }
  if (offline) toast(t("Offline: using the copy on this computer. Changes upload later."));
}

function showAuth({ reason = "", mode } = {}) {
  state.authed = false;
  state.capture = null;
  state.testing = false;
  document.body.dataset.auth = "out";
  $("overlay").hidden = true;
  const signup = state.config.signup;
  let tab = mode || (signup && !store.lastUser() ? "create" : "signin");
  const root = $("auth");
  root.hidden = false;
  const draw = (error = "") => {
    const creating = tab === "create";
    const user = h("input", { id: "au", type: "text", required: true, autocomplete: "username", autocapitalize: "none", spellcheck: "false", maxlength: "32", placeholder: t("Username"), "aria-label": t("Username"), value: (root.querySelector("#au") || {}).value || store.lastUser() || "" });
    const pass = h("input", { id: "ap", type: "password", required: true, autocomplete: creating ? "new-password" : "current-password", maxlength: "128", minlength: creating ? "8" : null, placeholder: creating ? t("Password (8+ characters)") : t("Password"), "aria-label": t("Password") });
    const pass2 = creating ? h("input", { type: "password", required: true, autocomplete: "new-password", maxlength: "128", placeholder: t("Repeat password"), "aria-label": t("Repeat password") }) : null;
    const code = creating && state.config.codeRequired ? h("input", { type: "password", required: true, autocomplete: "off", placeholder: t("Lab code"), "aria-label": t("Lab code") }) : null;
    const submit = h("button", { class: "primary big", type: "submit", text: creating ? t("Create account") : t("Sign in") });
    const err = h("p", { class: "autherror", role: "alert", text: error });
    const form = h("form", {
      class: "stack",
      onsubmit: async (e) => {
        e.preventDefault();
        if (creating && pass.value !== pass2.value) { err.textContent = t("The two passwords are different."); return; }
        submit.disabled = true;
        err.textContent = "";
        try {
          const body = { username: user.value, password: pass.value };
          if (code) body.code = code.value;
          const r = await request(creating ? "register" : "login", "POST", body);
          await afterLogin(r.username);
          if (creating) toast(t("Welcome, {name}. Your settings are saved to your account.", { name: r.username }));
        } catch (ex) {
          if (!ex.status) console.error(ex);
          submit.disabled = false;
          err.textContent = ex.status ? t(ex.message) : t("Cannot reach the server. Check the connection.");
        }
      },
    }, user, pass, pass2, code, err, submit);
    root.replaceChildren(h("div", { class: "authcard" },
      h("img", { src: "icon.svg", alt: "", width: "44", height: "44", class: "authlogo" }),
      h("h1", { text: creating ? t("Create your account") : t("Sign in to Cell Counter") }),
      reason ? h("p", { class: "notice", text: reason }) : null,
      form,
      signup ? h("p", { class: "muted center" }, creating ? t("Have an account? ") : t("New here? "),
        h("button", { type: "button", class: "linkish", onclick: () => { tab = creating ? "signin" : "create"; draw(); }, text: creating ? t("Sign in") : t("Create an account") })) : null,
      h("p", { class: "muted center small", text: t("Your keys, sounds and settings follow you to any computer. Results stay on the computer where you count.") }),
      h("div", { class: "center" }, langSwitch((v) => { applyLang(v); draw(); }))));
    (user.value ? pass : user).focus();
  };
  draw();
}

function showFeedback() {
  const dlg = $("dialog");
  const close = () => { dlg.hidden = true; dlg.replaceChildren(); };
  const MAX = 4000;
  const msg = h("textarea", { maxlength: String(MAX), required: true, placeholder: t("Your message"), "aria-label": t("Your message") });
  const left = h("span", { class: "muted small", text: t("{n} characters left", { n: MAX }) });
  msg.addEventListener("input", () => { left.textContent = t("{n} characters left", { n: MAX - msg.value.length }); });
  const err = h("p", { class: "autherror", role: "alert" });
  const send = h("button", { type: "submit", class: "primary", text: t("Send") });
  dlg.replaceChildren(h("form", {
    class: "overlay-card left",
    onsubmit: async (e) => {
      e.preventDefault();
      send.disabled = true;
      err.textContent = "";
      try {
        await request("feedback", "POST", {
          message: msg.value,
          context: { view: state.view, profile: activeProfile() ? activeProfile().name : "", lang: getLang() },
        });
        close();
        toast(t("Thank you! Your feedback was sent."));
      } catch (ex) {
        send.disabled = false;
        err.textContent = ex.status ? t(ex.message) : t("Cannot reach the server.");
      }
    },
  },
  h("div", { class: "row-between" },
    h("div", {}, h("div", { class: "eyebrow", text: t("Feedback") }), h("h2", { text: t("What could be better?") })),
    h("button", { type: "button", class: "icon", "aria-label": t("Close"), onclick: close, text: "✕" })),
  h("p", { class: "muted", text: t("Describe a problem or an idea. Your message goes to the administrator with your username and the page you are on.") }),
  msg,
  h("div", { class: "row-between" }, left, h("div", { class: "toolbar" }, h("button", { type: "button", class: "ghost", onclick: close, text: t("Cancel") }), send)),
  err));
  dlg.hidden = false;
  msg.focus();
}

function showAccount() {
  const dlg = $("dialog");
  const close = () => { dlg.hidden = true; dlg.replaceChildren(); };
  const cur = h("input", { type: "password", autocomplete: "current-password", required: true, placeholder: t("Current password"), "aria-label": t("Current password") });
  const nw = h("input", { type: "password", autocomplete: "new-password", minlength: "8", required: true, placeholder: t("New password (8+)"), "aria-label": t("New password") });
  const nw2 = h("input", { type: "password", autocomplete: "new-password", required: true, placeholder: t("Repeat new password"), "aria-label": t("Repeat new password") });
  const msg = h("p", { class: "autherror", role: "alert" });
  dlg.replaceChildren(h("div", { class: "overlay-card left" },
    h("div", { class: "row-between" },
      h("div", {}, h("div", { class: "eyebrow", text: t("Account") }), h("h2", { text: state.user })),
      h("button", { class: "icon", "aria-label": t("Close"), onclick: close, text: "✕" })),
    h("p", { class: "muted", text: t((SYNC_TEXT[state.sync.status] || SYNC_TEXT.error)[2]) }),
    h("details", { class: "more" }, h("summary", { text: t("Change password") }),
      h("form", {
        class: "stack",
        onsubmit: async (e) => {
          e.preventDefault();
          if (nw.value !== nw2.value) { msg.textContent = t("The two new passwords are different."); return; }
          try {
            await request("password", "POST", { current: cur.value, password: nw.value });
            close();
            toast(t("Password changed. Other computers were signed out."));
          } catch (ex) { msg.textContent = ex.status ? t(ex.message) : t("Cannot reach the server."); }
        },
      }, cur, nw, nw2, msg, h("button", { type: "submit", class: "primary", text: t("Change password") }))),
    h("div", { class: "toolbar" },
      h("button", { class: "ghost", onclick: () => { close(); show("help"); }, text: t("Help") }),
      h("span", { class: "spacer" }),
      h("button", {
        class: "ghost danger",
        onclick: async () => {
          if (inProgress() && !confirm(t("A count is in progress. It stays on this computer for your next sign-in. Sign out?"))) return;
          if (store.isDirty() && !(await pushNow()) && !confirm(t("Some changes are not saved to your account yet. They stay on this computer. Sign out anyway?"))) return;
          try { await request("logout", "POST", {}); } catch { /* signed out locally anyway */ }
          location.reload();
        },
        text: t("Sign out"),
      }))));
  dlg.hidden = false;
}

// ---------------------------------------------------------------- shell

function show(view) {
  if (!["count", "history", "settings", "help"].includes(view)) view = view === "profiles" ? "settings" : "count";
  if (view !== "settings") { state.capture = null; state.testing = false; stopTour(); }
  state.view = view;
  for (const v of document.querySelectorAll(".view")) v.hidden = v.id !== `view-${view}`;
  for (const b of document.querySelectorAll("nav.mainnav [data-view]")) b.setAttribute("aria-current", b.dataset.view === view ? "page" : "false");
  if (view === "count") renderCount();
  if (view === "history") renderHistory();
  if (view === "settings") renderSettings();
  if (view === "help") renderHelp();
  updateOverlay();
  if (location.hash !== `#${view}`) history.replaceState(null, "", `#${view}`);
}

async function boot() {
  document.body.dataset.auth = "out";
  applyLang(store.deviceLang());
  $("feedbackbtn").addEventListener("click", (e) => { e.currentTarget.blur(); showFeedback(); });
  $("sound").addEventListener("click", async (e) => {
    e.currentTarget.blur();
    await feedback.unlock();
    applyAudioSettings();
    feedback.play("ready");
  });
  $("userbtn").addEventListener("click", (e) => { e.currentTarget.blur(); showAccount(); });
  $("helpbtn").addEventListener("click", (e) => { e.currentTarget.blur(); show("help"); });
  $("syncstate").addEventListener("click", () => { if (state.user && store.isDirty()) pushNow(); });
  for (const b of document.querySelectorAll("nav.mainnav [data-view]")) {
    b.addEventListener("click", () => { show(b.dataset.view); b.blur(); });
  }
  document.addEventListener("keydown", onKeyDown, true);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("dialog").hidden) { $("dialog").hidden = true; } });
  $("dialog").addEventListener("click", (e) => { if (e.target === e.currentTarget) e.currentTarget.hidden = true; });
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
  if (!feedback.supported) toast(t("This browser cannot play sounds; use a current Chrome, Edge or Firefox."));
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
    else showAuth({ reason: t("Cannot reach the server. Check the connection and reload the page.") });
  }
}

boot();
