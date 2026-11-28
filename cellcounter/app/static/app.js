// Cell Counter interface. Counting rules live in core.js, sounds in audio.js,
// persistence in storage.js. All user text is inserted as text nodes, never HTML.
import * as core from "./core.js";
import { Feedback, SOUND_LABELS, cellPitch } from "./audio.js";
import * as store from "./storage.js";

const feedback = new Feedback();

const state = {
  profiles: store.loadProfiles(),
  settings: store.loadSettings(),
  history: store.loadHistory(),
  session: null,
  view: "count",
  armed: false,
  paused: false,
  lastKeyAt: Object.create(null),
  lastCell: null,
  draft: null,
  editId: null,
  editErrors: [],
  capture: null,
  captureId: null,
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
  toast.timer = setTimeout(() => { t.hidden = true; }, 2600);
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

// ---------------------------------------------------------------- session

function ensureSession() {
  const p = activeProfile();
  if (!state.session || state.session.profileId !== p.id) {
    state.session = core.newSession(p);
    store.saveSession(state.session);
  }
}

function newCount() {
  const p = activeProfile();
  state.session = core.newSession(p);
  state.lastCell = null;
  store.saveSession(state.session);
  renderCount();
}

async function arm() {
  await feedback.unlock();
  feedback.setVolume(state.settings.volume);
  feedback.setTimbre(state.settings.timbre);
  if (!state.armed) {
    state.armed = true;
    requestWakeLock();
  }
  state.paused = false;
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

function historyEntryFromSession(profile, session) {
  return {
    id: uid(),
    finishedAt: session.finishedAt,
    finishedEarly: session.finishedEarly,
    profile: clone(profile),
    counts: { ...session.counts },
    sampleId: session.sampleId || "",
    wbc: session.wbc ?? null,
  };
}

function recordFinished(profile) {
  const entry = historyEntryFromSession(profile, state.session);
  state.session = { ...state.session, entryId: entry.id };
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
  const loud = evs.some((e) => e.type !== "count");
  for (const ev of evs) {
    const c = ev.cellId ? profile.cells.find((x) => x.id === ev.cellId) : null;
    switch (ev.type) {
      case "count":
        state.lastCell = ev.cellId;
        if (!loud && s.keyTick !== "off") {
          feedback.tick(s.keyTick === "pitch" ? cellPitch(profile.cells.indexOf(c)) : 1200);
        }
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
  if (state.capture) {
    captureKey(e);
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

function captureKey(e) {
  e.preventDefault();
  e.stopPropagation();
  if (e.repeat || MODIFIER_CODES.test(e.code)) return;
  const cap = state.capture;
  state.capture = null;
  state.captureId = null;
  if (e.code === "Escape") {
    renderProfiles();
    return;
  }
  if (core.RESERVED_KEYS.has(e.code)) {
    toast(`${core.keyLabel(e.code)} is reserved; choose another key`);
    renderProfiles();
    return;
  }
  cap(e.code);
  renderProfiles();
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
  const show = state.view === "count" && (state.paused || !state.armed);
  o.hidden = !show;
  if (!show) return;
  o.replaceChildren(
    h("div", { class: "overlay-card" },
      state.paused
        ? [h("h2", { text: "Counting paused" }),
          h("p", { text: "This window stopped receiving key presses (another window or field took focus). Keys pressed meanwhile were not counted." }),
          h("button", { class: "primary big", onclick: () => { arm(); releaseFocus(); }, text: "Click to resume" })]
        : [h("h2", { text: p.name }),
          h("p", { text: "Click Start, or press any counting key, to turn on sound. Keep this window in front while you count." }),
          h("button", { class: "primary big", onclick: () => { arm(); releaseFocus(); }, text: "Start" })]),
  );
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
    placeholder: "Sample / slide ID (optional, no patient names)", value: s.sampleId || "",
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

// ---------------------------------------------------------------- profiles view

function soundSelect(value, onchange) {
  return h("span", { class: "soundpick" },
    h("select", { onchange: (e) => onchange(e.target.value) },
      core.SOUND_IDS.map((id) => h("option", { value: id, selected: id === value, text: SOUND_LABELS[id] }))),
    h("button", { class: "icon", title: "Play", "aria-label": "Play sound", onclick: async (e) => { await feedback.unlock(); feedback.setVolume(state.settings.volume); feedback.setTimbre(state.settings.timbre); feedback.play(e.currentTarget.previousSibling.value); }, text: "▶" }));
}

function keyButton(code, capId, onset) {
  const capturing = !!state.capture && state.captureId === capId;
  return h("button", {
    class: `keycap ${capturing ? "capturing" : ""}`,
    onclick: () => {
      state.capture = onset;
      state.captureId = capId;
      renderProfiles();
    },
    title: "Click, then press the key to assign",
    text: capturing ? "Press a key…" : core.keyLabel(code),
  });
}

function startEdit(id) {
  const p = state.profiles.find((x) => x.id === id) || activeProfile();
  state.editId = p.id;
  state.draft = clone(p);
  state.editErrors = [];
}

function uniqueId(base) {
  let id = base.replace(/[^A-Za-z0-9_-]/g, "_").slice(0, 32) || "profile";
  let i = 2;
  while (state.profiles.some((p) => p.id === id)) id = `${base.slice(0, 28)}_${i++}`;
  return id;
}

function saveDraft() {
  const norm = core.normalizeProfile(state.draft);
  const errors = core.validateProfile(norm);
  state.editErrors = errors;
  if (errors.length) {
    renderProfiles();
    toast("Not saved: fix the problems listed");
    return;
  }
  const i = state.profiles.findIndex((p) => p.id === state.editId);
  if (i >= 0) state.profiles[i] = norm;
  else state.profiles.push(norm);
  state.editId = norm.id;
  state.draft = clone(norm);
  store.saveProfiles(state.profiles);
  populateProfileSelect();
  toast("Profile saved");
  renderProfiles();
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
    store.saveProfiles(state.profiles);
    populateProfileSelect();
    toast(`Imported ${ok} profile${ok === 1 ? "" : "s"}${bad.length ? `, skipped ${bad.length}` : ""}`);
    if (bad.length) state.editErrors = bad;
    renderProfiles();
  };
  reader.readAsText(file);
}

function renderProfiles() {
  const root = $("view-profiles");
  if (!state.draft) startEdit(activeProfile().id);
  const d = state.draft;
  const rerender = () => renderProfiles();
  const dirty = JSON.stringify(core.normalizeProfile(d)) !== JSON.stringify(state.profiles.find((p) => p.id === state.editId) || {});

  const fileInput = h("input", { type: "file", accept: "application/json,.json", hidden: true, onchange: (e) => { if (e.target.files[0]) importProfiles(e.target.files[0]); e.target.value = ""; } });
  const presetSel = h("select", { "aria-label": "Preset" }, core.presetProfiles().map((p) => h("option", { value: p.id, text: p.name })));

  const list = h("aside", { class: "plist" },
    h("h2", { text: "Profiles" }),
    h("ul", {}, state.profiles.map((p) => h("li", {},
      h("button", {
        class: `plink ${p.id === state.editId ? "current" : ""}`,
        onclick: () => {
          if (dirty && !confirm("Discard unsaved changes to this profile?")) return;
          startEdit(p.id);
          rerender();
        },
      }, p.name, p.id === state.settings.activeProfile ? h("span", { class: "badge", text: "in use" }) : "")))),
    h("div", { class: "stack" },
      h("label", { class: "lbl", text: "Add from preset" }),
      h("div", { class: "row" }, presetSel, h("button", {
        onclick: () => {
          const src = core.presetProfiles().find((p) => p.id === presetSel.value);
          const p = { ...clone(src), id: uniqueId(src.id) };
          state.profiles.push(p);
          store.saveProfiles(state.profiles);
          populateProfileSelect();
          startEdit(p.id);
          rerender();
        },
        text: "Add",
      })),
      h("button", { onclick: () => fileInput.click(), text: "Import JSON…" }),
      h("button", { onclick: () => download("cellcounter-profiles.json", "application/json", JSON.stringify({ app: "cellcounter", version: core.SCHEMA_VERSION, profiles: state.profiles }, null, 2)), text: "Export all profiles" }),
      fileInput));

  const field = (label, input, hint) => h("label", { class: "field" }, h("span", { class: "lbl", text: label }), input, hint && h("span", { class: "hint", text: hint }));
  const num = (value, set, attrs = {}) => h("input", { type: "number", value: value ?? "", ...attrs, oninput: (e) => set(e.target.value === "" ? null : Number(e.target.value)) });

  const cellsTable = h("table", { class: "celltable" },
    h("thead", {}, h("tr", {},
      ["Colour", "Name", "Short", "Key", "In total", "NRBC", "Own limit", ""].map((t) => h("th", { text: t })))),
    h("tbody", {}, d.cells.map((c, i) => h("tr", {},
      h("td", {}, h("input", { type: "color", value: c.color || core.defaultColor(i), "aria-label": "Colour", oninput: (e) => { c.color = e.target.value; } })),
      h("td", {}, h("input", { type: "text", value: c.name, maxlength: "60", "aria-label": "Name", oninput: (e) => { c.name = e.target.value; } })),
      h("td", {}, h("input", { type: "text", class: "short", value: c.abbr, maxlength: "10", "aria-label": "Short name", oninput: (e) => { c.abbr = e.target.value; } })),
      h("td", {}, keyButton(c.key, `cell:${i}`, (code) => { c.key = code; })),
      h("td", { class: "center" }, h("input", { type: "checkbox", checked: c.inTotal, "aria-label": "Counts toward total", onchange: (e) => { c.inTotal = e.target.checked; if (c.inTotal) c.nrbc = false; rerender(); } })),
      h("td", { class: "center" }, h("input", { type: "checkbox", checked: c.nrbc, "aria-label": "Nucleated RBC", onchange: (e) => { c.nrbc = e.target.checked; if (c.nrbc) c.inTotal = false; rerender(); } })),
      h("td", {}, num(c.limit, (v) => { c.limit = v; }, { min: "1", class: "short", placeholder: "none", "aria-label": "Own limit" })),
      h("td", { class: "rowtools" },
        h("button", { class: "icon", title: "Move up", "aria-label": "Move up", disabled: i === 0, onclick: () => { [d.cells[i - 1], d.cells[i]] = [d.cells[i], d.cells[i - 1]]; rerender(); }, text: "↑" }),
        h("button", { class: "icon", title: "Move down", "aria-label": "Move down", disabled: i === d.cells.length - 1, onclick: () => { [d.cells[i + 1], d.cells[i]] = [d.cells[i], d.cells[i + 1]]; rerender(); }, text: "↓" }),
        h("button", { class: "icon danger", title: "Remove", "aria-label": "Remove", onclick: () => { d.cells.splice(i, 1); rerender(); }, text: "✕" }))))));

  const milestones = h("div", { class: "stack" },
    d.milestones.map((m, i) => h("div", { class: "row" },
      h("span", { text: "Every" }),
      num(m.every, (v) => { m.every = v; }, { min: "2", class: "short", "aria-label": "Interval" }),
      h("span", { text: "cells:" }),
      soundSelect(m.sound, (v) => { m.sound = v; }),
      h("button", { class: "icon danger", "aria-label": "Remove milestone", onclick: () => { d.milestones.splice(i, 1); rerender(); }, text: "✕" }))),
    h("div", {}, h("button", { onclick: () => { d.milestones.push({ every: 10, sound: "blip" }); rerender(); }, text: "Add milestone" })));

  const eventSounds = [
    ["complete", "Count complete"], ["warning", "Warning before the end"], ["undo", "Undo"],
    ["rejected", "Key refused (count finished or cell at its limit)"], ["cellLimit", "A cell reaches its own limit"],
    ["unmapped", "Key with no cell pressed"],
  ];

  const editor = h("section", { class: "editor" },
    h("div", { class: "editor-head" },
      h("h2", { text: d.name || "Untitled profile" }),
      h("div", { class: "row" },
        h("button", { class: "primary", onclick: saveDraft, text: dirty ? "Save changes" : "Save" }),
        dirty && h("button", { onclick: () => { startEdit(state.editId); rerender(); }, text: "Revert" }),
        h("button", {
          onclick: () => {
            const p = { ...core.normalizeProfile(clone(d)), id: uniqueId(`${d.id}_copy`), name: `Copy of ${d.name}`.slice(0, 80) };
            state.profiles.push(p);
            store.saveProfiles(state.profiles);
            populateProfileSelect();
            startEdit(p.id);
            rerender();
          },
          text: "Duplicate",
        }),
        h("button", { onclick: () => download(`${d.id}.cellprofile.json`, "application/json", JSON.stringify({ app: "cellcounter", version: core.SCHEMA_VERSION, profiles: [core.normalizeProfile(d)] }, null, 2)), text: "Export" }),
        h("button", {
          class: "danger", disabled: state.profiles.length < 2,
          onclick: () => {
            if (!confirm(`Delete the profile "${d.name}"? Saved results keep their own copy.`)) return;
            state.profiles = state.profiles.filter((p) => p.id !== state.editId);
            if (state.settings.activeProfile === state.editId) { state.settings.activeProfile = state.profiles[0].id; saveSettings(); state.session = null; }
            store.saveProfiles(state.profiles);
            populateProfileSelect();
            startEdit(state.profiles[0].id);
            rerender();
          },
          text: "Delete",
        }))),
    state.editErrors.length ? h("ul", { class: "errors", role: "alert" }, state.editErrors.map((e) => h("li", { text: e }))) : null,
    h("div", { class: "fields" },
      field("Name", h("input", { type: "text", value: d.name, maxlength: "80", oninput: (e) => { d.name = e.target.value; } })),
      field("Total limit", num(d.limit, (v) => { d.limit = v; }, { min: "1", max: String(core.MAX_LIMIT), placeholder: "no limit" }), "Counting stops here. Only cells marked \"In total\" count."),
      field("Warn when this many are left", num(d.warnBefore, (v) => { d.warnBefore = v || 0; }, { min: "0", placeholder: "0 = off" }), "Plays the warning sound once, e.g. 10 before the end.")),
    h("h3", { text: "Cell types and keys" }),
    h("p", { class: "hint", text: "Click a key, then press the key on your keyboard. Keys are physical positions, so they work the same with Num Lock on or off. Cells not in the total (NRBC, smudge cells) are reported per 100 counted cells." }),
    h("div", { class: "scrollx" }, cellsTable),
    h("div", { class: "row" },
      h("button", { onclick: () => { d.cells.push({ id: `cell${Date.now().toString(36)}`, name: "", abbr: "", key: "", inTotal: true, nrbc: false, limit: null, color: core.defaultColor(d.cells.length) }); rerender(); }, text: "Add cell type" })),
    h("h3", { text: "Undo keys" }),
    h("div", { class: "row" },
      d.undoKeys.map((k, i) => h("span", { class: "row tight" },
        keyButton(k, `undo:${i}`, (code) => { d.undoKeys[i] = code; }),
        h("button", { class: "icon danger", "aria-label": "Remove undo key", onclick: () => { d.undoKeys.splice(i, 1); rerender(); }, text: "✕" }))),
      d.undoKeys.length < 4 && h("button", { onclick: () => { d.undoKeys.push(""); rerender(); }, text: "Add undo key" })),
    h("h3", { text: "Milestone sounds" }),
    h("p", { class: "hint", text: "When several match (50 and 100 at 100), the larger interval's sound plays. The last cell plays the completion sound instead." }),
    milestones,
    h("h3", { text: "Event sounds" }),
    h("div", { class: "stack" }, eventSounds.map(([k, label]) => h("div", { class: "row" },
      h("span", { class: "evlabel", text: label }), soundSelect(d.sounds[k], (v) => { d.sounds[k] = v; })))));

  root.replaceChildren(h("div", { class: "profiles" }, list, editor));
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

// ---------------------------------------------------------------- settings view

function renderSettings() {
  const s = state.settings;
  const root = $("view-settings");
  const set = (k, v) => { s[k] = v; saveSettings(); feedback.setVolume(s.volume); feedback.setTimbre(s.timbre); applyTheme(); };
  const check = (k, label, hint) => h("label", { class: "check" },
    h("input", { type: "checkbox", checked: !!s[k], onchange: (e) => set(k, e.target.checked) }),
    h("span", {}, label, hint && h("span", { class: "hint block", text: hint })));
  const radio = (k, value, label, hint) => h("label", { class: "check" },
    h("input", { type: "radio", name: k, value, checked: s[k] === value, onchange: () => set(k, value) }),
    h("span", {}, label, hint && h("span", { class: "hint block", text: hint })));
  const test = async (id) => { await feedback.unlock(); feedback.setVolume(s.volume); feedback.setTimbre(s.timbre); feedback.play(id); };

  root.replaceChildren(h("div", { class: "settings" },
    h("section", {},
      h("h2", { text: "Sound" }),
      h("label", { class: "field" }, h("span", { class: "lbl", text: `Volume ${Math.round(s.volume * 100)} %` }),
        h("input", { type: "range", min: "0", max: "1", step: "0.05", value: s.volume, oninput: (e) => { set("volume", Number(e.target.value)); e.target.previousSibling.textContent = `Volume ${Math.round(s.volume * 100)} %`; }, onchange: () => test("double") })),
      h("fieldset", {}, h("legend", { text: "Tone" }),
        radio("timbre", "soft", "Soft tones (sine)", "Pleasant through headphones."),
        radio("timbre", "buzzer", "Buzzer style (square wave)", "Sounds like a motherboard beeper. A web page cannot drive the PC's internal buzzer itself (browsers give no access to it, and most PCs today have none fitted), so this plays the buzzer sound through your speakers or headphones.")),
      h("fieldset", {}, h("legend", { text: "Click on every key press" }),
        radio("keyTick", "pitch", "Different pitch per cell type", "Lets you hear which key you pressed without looking."),
        radio("keyTick", "same", "Same click for every cell"),
        radio("keyTick", "off", "No click (milestones only)")),
      h("fieldset", {}, h("legend", { text: "Spoken announcements" }),
        check("voiceUndo", "Say which cell an undo removed"),
        check("voiceMilestones", "Say the total at each milestone"),
        check("voiceComplete", "Say \"Count complete\" at the end")),
      h("div", { class: "row wrap" }, h("span", { class: "lbl", text: "Try sounds:" }),
        core.SOUND_IDS.filter((id) => id !== "none").map((id) => h("button", { onclick: () => test(id), text: SOUND_LABELS[id] })))),
    h("section", {},
      h("h2", { text: "Keys" }),
      check("ignoreRepeat", "A key held down counts only once", "Recommended. Turn off only if you count by holding a key."),
      h("label", { class: "field" }, h("span", { class: "lbl", text: "Ignore a repeated press of the same key within (ms)" }),
        h("input", { type: "number", min: "0", max: "500", step: "10", value: s.debounceMs, oninput: (e) => set("debounceMs", Math.max(0, Math.min(500, Number(e.target.value) || 0))) }),
        h("span", { class: "hint", text: "0 = off. 40–80 ms helps with a worn keyboard that sometimes registers one press twice." })),
      check("focusAlarm", "Sound an alarm when the window stops receiving keys during a count", "For example when another program takes focus. Keys pressed then are not counted.")),
    h("section", {},
      h("h2", { text: "Display" }),
      h("fieldset", {}, h("legend", { text: "Theme" }),
        radio("theme", "auto", "Follow the system"), radio("theme", "dark", "Dark (best next to a microscope)"), radio("theme", "light", "Light"))),
    h("section", {},
      h("h2", { text: "Data in this browser" }),
      h("p", { class: "hint", text: "Profiles, settings, the count in progress and saved results are stored only in this browser on this computer. The server stores nothing. Use Export on the Profiles page to copy profiles to another computer." }),
      h("button", {
        class: "danger",
        onclick: () => {
          if (!confirm("Delete all profiles, settings and saved results from this browser and restore the presets?")) return;
          try { Object.keys(localStorage).filter((k) => k.startsWith("cellcounter.")).forEach((k) => localStorage.removeItem(k)); } catch { /* ignore */ }
          location.reload();
        },
        text: "Reset everything",
      }))));
}

// ---------------------------------------------------------------- help view

function renderHelp() {
  const p = activeProfile();
  const sound = (id) => h("button", { class: "linkish", onclick: async () => { await feedback.unlock(); feedback.setVolume(state.settings.volume); feedback.setTimbre(state.settings.timbre); feedback.play(id); }, text: `▶ ${SOUND_LABELS[id]}` });
  $("view-help").replaceChildren(h("div", { class: "help" },
    h("h2", { text: "Counting without looking" }),
    h("ol", {},
      h("li", { text: "Choose a profile at the top. Each cell type has a key, normally on the number pad." }),
      h("li", { text: "Click Start once (browsers only play sound after a click or key press). Keep this window in front." }),
      h("li", { text: "Press the key for each cell. Every press clicks; with \"different pitch per cell\" you can hear which key you hit." }),
      h("li", { text: "Milestones, the warning and the end of the count each have their own sound. Keys pressed after the end are refused with a buzz, so you cannot over-count." }),
      h("li", { text: "Undo removes the last cell (and reopens a finished count). Unassigned keys give a low blip." }),
      h("li", { text: "When the count is complete, enter the WBC to get absolute counts and the NRBC-corrected WBC, then copy, export or print the result." })),
    h("h3", { text: `Keys and sounds — ${p.name}` }),
    h("div", { class: "scrollx" }, h("table", { class: "restable" },
      h("tbody", {},
        p.cells.map((c) => h("tr", {}, h("td", {}, h("kbd", { text: core.keyLabel(c.key) })), h("td", { text: c.name }), h("td", { text: c.inTotal ? "" : "not in total" }))),
        h("tr", {}, h("td", {}, p.undoKeys.map((k) => h("kbd", { text: core.keyLabel(k) }))), h("td", { text: "Undo last" }), h("td", {}, sound(p.sounds.undo)))))),
    h("ul", { class: "legend" },
      [...p.milestones].sort((a, b) => a.every - b.every).map((m) => h("li", {}, `Every ${m.every}: `, sound(m.sound))),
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

// ---------------------------------------------------------------- shell

function populateProfileSelect() {
  const sel = $("profile");
  sel.replaceChildren(...state.profiles.map((p) => h("option", { value: p.id, selected: p.id === activeProfile().id, text: p.name })));
}

function show(view) {
  if (!["count", "profiles", "history", "settings", "help"].includes(view)) view = "count";
  if (state.view === "profiles" && view !== "profiles") state.capture = null;
  state.view = view;
  for (const v of document.querySelectorAll(".view")) v.hidden = v.id !== `view-${view}`;
  for (const b of document.querySelectorAll("nav [data-view]")) b.setAttribute("aria-current", b.dataset.view === view ? "page" : "false");
  if (view === "count") renderCount();
  if (view === "profiles") renderProfiles();
  if (view === "history") renderHistory();
  if (view === "settings") renderSettings();
  if (view === "help") renderHelp();
  updateOverlay();
  if (location.hash !== `#${view}`) history.replaceState(null, "", `#${view}`);
}

function init() {
  applyTheme();
  feedback.volume = state.settings.volume;
  feedback.setTimbre(state.settings.timbre);
  const saved = store.loadSession();
  if (saved && saved.profileId === activeProfile().id) state.session = saved;
  populateProfileSelect();
  $("profile").addEventListener("change", (e) => {
    if (inProgress() && !confirm("Switching profile discards the current count. Continue?")) {
      e.target.value = activeProfile().id;
      return;
    }
    state.settings.activeProfile = e.target.value;
    saveSettings();
    state.session = null;
    state.lastCell = null;
    state.draft = null;
    e.target.blur();
    show(state.view);
  });
  for (const b of document.querySelectorAll("nav [data-view]")) {
    b.addEventListener("click", () => { show(b.dataset.view); b.blur(); });
  }
  document.addEventListener("keydown", onKeyDown, true);
  window.addEventListener("blur", onBlur);
  window.addEventListener("focus", onFocus);
  window.addEventListener("hashchange", () => show(location.hash.slice(1)));
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && state.armed) { requestWakeLock(); feedback.unlock(); }
  });
  window.addEventListener("beforeunload", (e) => { if (inProgress()) { e.preventDefault(); e.returnValue = ""; } });
  if (!feedback.supported) toast("This browser cannot play sounds; use a current Chrome, Edge or Firefox.");
  show(location.hash.slice(1) || "count");

  const ingress = location.pathname.includes("/api/hassio_ingress/");
  if ("serviceWorker" in navigator && !ingress && window.isSecureContext) {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }
}

init();
