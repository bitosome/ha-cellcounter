// Counting rules, validation and reporting. Pure functions with no DOM or audio,
// so they are covered by `node --test` (see tests/core.test.mjs).

export const SCHEMA_VERSION = 1;
export const MAX_LIMIT = 10000;
export const TONE_MAX = 14; // tones 0..14, see audio.js TONE_COUNT

/** Sound ids a profile may name. The audio module defines how each one sounds. */
export const SOUND_IDS = [
  "none", "tick", "blip", "double", "triple", "quad", "long", "warble",
  "chord", "fanfare", "buzz", "undo", "low", "alarm",
];

export const DEFAULT_SOUNDS = Object.freeze({
  complete: "fanfare",   // the limit was reached
  undo: "undo",          // the last count was removed
  rejected: "buzz",      // a key was pressed after the count finished, or a cell is at its own limit
  cellLimit: "warble",   // one cell reached its own limit
  warning: "long",       // "N cells left" warning before the end
  unmapped: "low",       // a key with no cell assigned was pressed while counting
});

const COLORS = ["#4f8cff", "#ff7a59", "#2fbf71", "#c86bfa", "#f5b700", "#00b8d9",
  "#ff5c8a", "#8bc34a", "#ff9800", "#9e9e9e", "#26a69a", "#e57373", "#7986cb", "#a1887f"];

export function defaultColor(index) {
  return COLORS[index % COLORS.length];
}

// ---------------------------------------------------------------- keys

const NAMED = {
  NumpadAdd: "Num +", NumpadSubtract: "Num −", NumpadMultiply: "Num *", NumpadDivide: "Num /",
  NumpadDecimal: "Num .", NumpadEnter: "Num Enter", NumpadComma: "Num ,", NumpadEqual: "Num =",
  Backspace: "Backspace", Space: "Space", Enter: "Enter", Escape: "Esc", Tab: "Tab",
  ArrowUp: "↑", ArrowDown: "↓", ArrowLeft: "←", ArrowRight: "→",
  Minus: "-", Equal: "=", BracketLeft: "[", BracketRight: "]", Semicolon: ";", Quote: "'",
  Backquote: "`", Backslash: "\\", Comma: ",", Period: ".", Slash: "/", IntlBackslash: "\\ (ISO)",
};

/**
 * Human label for a `KeyboardEvent.code`. Codes name the physical key, so a
 * mapping keeps working whatever the keyboard layout or Num Lock state is.
 */
export function keyLabel(code) {
  if (!code) return "—";
  if (NAMED[code]) return NAMED[code];
  let m = /^Numpad(\d)$/.exec(code);
  if (m) return `Num ${m[1]}`;
  m = /^Key([A-Z])$/.exec(code);
  if (m) return m[1];
  m = /^Digit(\d)$/.exec(code);
  if (m) return m[1];
  return code;
}

/** Keys that must never become a counting key (they are needed to use the page). */
export const RESERVED_KEYS = new Set(["Tab", "Escape", "ShiftLeft", "ShiftRight", "ControlLeft",
  "ControlRight", "AltLeft", "AltRight", "MetaLeft", "MetaRight", "CapsLock", "NumLock",
  "ContextMenu", "F5", "F11", "F12"]);

// ---------------------------------------------------------------- presets

function cell(id, name, abbr, key, extra = {}) {
  return { id, name, abbr, key, inTotal: true, nrbc: false, limit: null, color: null, tone: null, ...extra };
}

function baseProfile(id, name, limit, cells, extra = {}) {
  return normalizeProfile({
    id, name, limit, warnBefore: 0,
    cells,
    undoKeys: ["Backspace", "NumpadSubtract"],
    milestones: [{ every: 50, sound: "double" }, { every: 100, sound: "triple" }],
    sounds: { ...DEFAULT_SOUNDS },
    ...extra,
  });
}

const PRESET_ET = {
  "WBC differential (100)": "Leukogramm (100)", "WBC differential (200)": "Leukogramm (200)",
  "Bone marrow differential (500)": "Luuüdi müelogramm (500)",
  "Neutrophil (segmented)": "Segmenttuumne neutrofiil", "Band neutrophil": "Kepptuumne neutrofiil",
  Lymphocyte: "Lümfotsüüt", Monocyte: "Monotsüüt", Eosinophil: "Eosinofiil", Basophil: "Basofiil",
  Metamyelocyte: "Metamüelotsüüt", Myelocyte: "Müelotsüüt", Promyelocyte: "Promüelotsüüt", Blast: "Blast",
  "Reactive lymphocyte": "Reaktiivne lümfotsüüt", Other: "Muu", "Nucleated RBC": "Tuumaga erütrotsüüt",
  "Smudge cell": "Purunenud rakk (Gumprechti vari)", "Band + segmented neutrophil": "Kepp- ja segmenttuumne neutrofiil",
  "Eosinophil (all stages)": "Eosinofiil (kõik astmed)", "Plasma cell": "Plasmarakk",
  "Pro/basophilic erythroblast": "Pro-/basofiilne erütroblast", "Poly/orthochromatic erythroblast": "Polü-/ortokromaatne erütroblast",
};
const PRESET_ABBR_ET = { Seg: "Seg", Band: "Kepp", Lym: "Lü", Mono: "Mono", Eos: "Eo", Baso: "Ba", Meta: "Meta", Myelo: "Müelo", Pro: "Pro", Blast: "Blast", RL: "RL", Oth: "Muu", NRBC: "NRBC", Smudge: "Pur", Neut: "Neut", Plasma: "Plasma", EryE: "EryV", EryL: "EryH" };

/** Built-in profiles; `lang` "et" gives Estonian names. */
export function presetProfiles(lang = "en") {
  const list = presetProfilesEn();
  if (lang !== "et") return list;
  return list.map((p) => ({
    ...p,
    name: PRESET_ET[p.name] || p.name,
    cells: p.cells.map((c) => ({ ...c, name: PRESET_ET[c.name] || c.name, abbr: PRESET_ABBR_ET[c.abbr] || c.abbr })),
  }));
}

function presetProfilesEn() {
  const wbc = [
    cell("neut", "Neutrophil (segmented)", "Seg", "Numpad7"),
    cell("band", "Band neutrophil", "Band", "Numpad8"),
    cell("lymph", "Lymphocyte", "Lym", "Numpad9"),
    cell("mono", "Monocyte", "Mono", "Numpad4"),
    cell("eos", "Eosinophil", "Eos", "Numpad5"),
    cell("baso", "Basophil", "Baso", "Numpad6"),
    cell("meta", "Metamyelocyte", "Meta", "Numpad1"),
    cell("myelo", "Myelocyte", "Myelo", "Numpad2"),
    cell("pro", "Promyelocyte", "Pro", "Numpad3"),
    cell("blast", "Blast", "Blast", "Numpad0"),
    cell("rl", "Reactive lymphocyte", "RL", "NumpadDecimal"),
    cell("other", "Other", "Oth", "NumpadMultiply"),
    cell("nrbc", "Nucleated RBC", "NRBC", "NumpadAdd", { inTotal: false, nrbc: true }),
    cell("smudge", "Smudge cell", "Smudge", "NumpadDivide", { inTotal: false }),
  ];
  const marrow = [
    cell("blast", "Blast", "Blast", "Numpad0"),
    cell("pro", "Promyelocyte", "Pro", "Numpad1"),
    cell("myelo", "Myelocyte", "Myelo", "Numpad2"),
    cell("meta", "Metamyelocyte", "Meta", "Numpad3"),
    cell("neut", "Band + segmented neutrophil", "Neut", "Numpad4"),
    cell("eos", "Eosinophil (all stages)", "Eos", "Numpad5"),
    cell("baso", "Basophil", "Baso", "Numpad6"),
    cell("mono", "Monocyte", "Mono", "Numpad7"),
    cell("lymph", "Lymphocyte", "Lym", "Numpad8"),
    cell("plasma", "Plasma cell", "Plasma", "Numpad9"),
    cell("ery_early", "Pro/basophilic erythroblast", "EryE", "NumpadDecimal"),
    cell("ery_late", "Poly/orthochromatic erythroblast", "EryL", "NumpadAdd"),
    cell("other", "Other", "Oth", "NumpadMultiply"),
  ];
  return [
    baseProfile("wbc100", "WBC differential (100)", 100, wbc),
    baseProfile("wbc200", "WBC differential (200)", 200, wbc.map((c) => ({ ...c }))),
    baseProfile("marrow500", "Bone marrow differential (500)", 500, marrow, {
      milestones: [{ every: 50, sound: "double" }, { every: 100, sound: "triple" }, { every: 250, sound: "quad" }],
    }),
  ];
}

// ---------------------------------------------------------------- normalisation and validation

const intOrNull = (v, min, max) => {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  if (!Number.isFinite(n)) return null;
  return Math.min(max, Math.max(min, Math.round(n)));
};
const str = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const slug = (v) => str(v, 40).replace(/[^A-Za-z0-9_-]/g, "_");

/** Fill defaults and clamp values, e.g. for an imported or older stored profile. */
export function normalizeProfile(raw, index = 0) {
  const p = raw && typeof raw === "object" ? raw : {};
  const cells = Array.isArray(p.cells) ? p.cells : [];
  const seen = new Set();
  const normCells = cells.slice(0, 40).map((c, i) => {
    const o = c && typeof c === "object" ? c : {};
    let id = slug(o.id) || `cell${i + 1}`;
    while (seen.has(id)) id = `${id}_${i}`;
    seen.add(id);
    const name = str(o.name, 60) || `Cell ${i + 1}`;
    return {
      id,
      name,
      abbr: str(o.abbr, 10) || name.slice(0, 5),
      key: str(o.key, 40),
      inTotal: o.inTotal !== false,
      nrbc: o.nrbc === true,
      limit: intOrNull(o.limit, 1, MAX_LIMIT),
      color: /^#[0-9a-fA-F]{6}$/.test(o.color || "") ? o.color : defaultColor(i),
      tone: intOrNull(o.tone, 0, TONE_MAX), // null = by position in the list
    };
  });
  const sounds = { ...DEFAULT_SOUNDS };
  if (p.sounds && typeof p.sounds === "object") {
    for (const k of Object.keys(DEFAULT_SOUNDS)) {
      if (SOUND_IDS.includes(p.sounds[k])) sounds[k] = p.sounds[k];
    }
  }
  const milestones = (Array.isArray(p.milestones) ? p.milestones : [])
    .slice(0, 12)
    .map((m) => ({
      every: intOrNull(m && m.every, 1, MAX_LIMIT) || 0,
      sound: SOUND_IDS.includes(m && m.sound) ? m.sound : "double",
      once: !!(m && m.once === true), // true: only at exactly this count; false: at every multiple
    }));
  return {
    id: slug(p.id) || `profile${index + 1}`,
    name: str(p.name, 80) || `Profile ${index + 1}`,
    limit: intOrNull(p.limit, 1, MAX_LIMIT),
    warnBefore: intOrNull(p.warnBefore, 0, MAX_LIMIT) || 0,
    cells: normCells,
    undoKeys: (Array.isArray(p.undoKeys) ? p.undoKeys : []).map((k) => str(k, 40)).filter(Boolean).slice(0, 4),
    milestones,
    sounds,
  };
}

/** Fill {placeholders}; the default translator for messages in this module. */
export function fill(text, vars) {
  return vars ? text.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m)) : text;
}

/**
 * Problems that stop a profile being saved. An empty list means it is valid.
 * `tr(key, vars)` translates the English message key (see i18n.js).
 */
export function validateProfile(p, tr = fill) {
  const errors = [];
  if (!p.name) errors.push(tr("The profile needs a name."));
  if (p.limit !== null && !(Number.isInteger(p.limit) && p.limit >= 1 && p.limit <= MAX_LIMIT)) {
    errors.push(tr("The total limit must be a whole number from 1 to {max}, or empty for no limit.", { max: MAX_LIMIT }));
  }
  if (!p.cells.length) errors.push(tr("Add at least one cell type."));
  if (!p.cells.some((c) => c.inTotal)) errors.push(tr("At least one cell type must count toward the total."));
  if (p.cells.filter((c) => c.nrbc).length > 1) errors.push(tr("Only one cell type can be marked as NRBC."));
  const owner = new Map();
  const claim = (code, who) => {
    if (!code) return;
    if (RESERVED_KEYS.has(code)) errors.push(tr("{name}: {key} is reserved and cannot be used.", { name: who, key: keyLabel(code) }));
    if (owner.has(code)) errors.push(tr("{key} is assigned to both {a} and {b}.", { key: keyLabel(code), a: owner.get(code), b: who }));
    else owner.set(code, who);
  };
  p.cells.forEach((c) => {
    if (!c.name) errors.push(tr("Every cell type needs a name."));
    if (!c.key) errors.push(tr("{name} has no key assigned.", { name: c.name || tr("A cell") }));
    claim(c.key, c.name);
    if (c.nrbc && c.inTotal) errors.push(tr("{name}: NRBC are reported per 100 WBC, so they must not count toward the total.", { name: c.name }));
    if (c.limit !== null && p.limit !== null && c.limit > p.limit) errors.push(tr("{name}: its own limit is above the total limit.", { name: c.name }));
  });
  p.undoKeys.forEach((k) => claim(k, tr("Undo")));
  if (!p.undoKeys.length) errors.push(tr("Assign at least one undo key."));
  const everies = new Set();
  p.milestones.forEach((m) => {
    if (m.once) {
      if (!(Number.isInteger(m.every) && m.every >= 1)) errors.push(tr("\"Only at\" counts must be whole numbers of 1 or more."));
    } else if (!(Number.isInteger(m.every) && m.every >= 2)) {
      errors.push(tr("\"Every\" intervals must be whole numbers of 2 or more."));
    }
    const k = `${m.once ? "at" : "every"} ${m.every}`;
    if (everies.has(k)) errors.push(tr("There are two count sounds for \"{rule}\".", { rule: k }));
    everies.add(k);
  });
  if (p.limit !== null && p.warnBefore >= p.limit) errors.push(tr("The warning must come before the end of the count."));
  return [...new Set(errors)];
}

/** "total" (counts toward the limit), "extra" (reported per 100 counted) or "nrbc" (extra, and corrects the WBC). */
export function cellRole(c) {
  return c.nrbc ? "nrbc" : c.inTotal ? "total" : "extra";
}

/** Set a cell's role; only one cell can be NRBC, so a previous one becomes "extra". Returns the name it took NRBC from. */
export function setCellRole(profile, cellId, role) {
  let movedFrom = null;
  for (const c of profile.cells) {
    if (c.id === cellId) {
      c.inTotal = role === "total";
      c.nrbc = role === "nrbc";
    } else if (role === "nrbc" && c.nrbc) {
      c.nrbc = false;
      movedFrom = c.name;
    }
  }
  return movedFrom;
}

/** The click tone of a cell: its chosen tone, or one picked by its position. */
export function toneOf(profile, cellId) {
  const i = profile.cells.findIndex((c) => c.id === cellId);
  if (i < 0) return 0;
  const t = profile.cells[i].tone;
  return t === null || t === undefined ? i % (TONE_MAX + 1) : t;
}

/**
 * Assign a key to a cell (`{ cell: id }`) or an undo slot (`{ undo: index }`).
 * If another cell already uses the key, the two swap keys, so a mapping never
 * ends up with one key on two cells. Returns the new profile and what moved.
 */
export function assignKey(profile, target, code) {
  const p = { ...profile, cells: profile.cells.map((c) => ({ ...c })), undoKeys: [...profile.undoKeys] };
  const oldKey = target.cell !== undefined
    ? (p.cells.find((c) => c.id === target.cell) || {}).key || ""
    : p.undoKeys[target.undo] || "";
  if (oldKey === code) return { profile: p, moved: null };
  let moved = null;
  const other = p.cells.find((c) => c.key === code && c.id !== target.cell);
  if (other) {
    other.key = oldKey;
    moved = { name: other.name, to: oldKey };
  }
  const u = p.undoKeys.findIndex((k, i) => k === code && i !== target.undo);
  if (u >= 0) {
    p.undoKeys[u] = oldKey; // an emptied undo slot is dropped by normalizeProfile
    moved = { name: "Undo", to: oldKey };
  }
  if (target.cell !== undefined) {
    const c = p.cells.find((x) => x.id === target.cell);
    if (c) c.key = code;
  } else {
    p.undoKeys[target.undo] = code;
  }
  return { profile: p, moved };
}

// ---------------------------------------------------------------- counting

export function totalOf(profile, counts) {
  let t = 0;
  for (const c of profile.cells) if (c.inTotal) t += counts[c.id] || 0;
  return t;
}

export function newSession(profile, now = Date.now()) {
  return {
    v: SCHEMA_VERSION,
    profileId: profile.id,
    counts: Object.fromEntries(profile.cells.map((c) => [c.id, 0])),
    log: [],
    startedAt: now,
    finishedAt: null,
    finishedEarly: false,
  };
}

export function cellForKey(profile, code) {
  return profile.cells.find((c) => c.key === code) || null;
}

/**
 * The count sound for this total. An "only at" rule for exactly this count wins;
 * otherwise, when several "every" rules match (50 and 100 at 100), the largest interval wins.
 */
export function milestoneFor(milestones, total) {
  if (total <= 0) return null;
  const hits = milestones.filter((m) => (m.once ? total === m.every : m.every >= 2 && total % m.every === 0));
  hits.sort((a, b) => (b.once ? 1 : 0) - (a.once ? 1 : 0) || b.every - a.every);
  return hits[0] || null;
}

/**
 * Which totals make a sound while counting, for the settings preview:
 * [{ total, sound, kind: "milestone" | "warning" | "complete" }], up to `upTo`.
 */
export function soundSchedule(profile, upTo = 200) {
  const end = profile.limit !== null ? Math.min(profile.limit, upTo) : upTo;
  const out = [];
  for (let t = 1; t <= end; t++) {
    if (profile.limit !== null && t === profile.limit) { out.push({ total: t, sound: profile.sounds.complete, kind: "complete" }); break; }
    const m = milestoneFor(profile.milestones, t);
    if (m) out.push({ total: t, sound: m.sound, kind: "milestone" });
    else if (profile.limit !== null && profile.warnBefore > 0 && t === profile.limit - profile.warnBefore) {
      out.push({ total: t, sound: profile.sounds.warning, kind: "warning" });
    }
  }
  return out;
}

/**
 * Count one cell. Returns the next session (the input is not changed) and the
 * events the interface turns into sound, speech and display.
 */
export function countCell(profile, session, cellId, now = Date.now()) {
  const cellDef = profile.cells.find((c) => c.id === cellId);
  if (!cellDef) return { session, events: [{ type: "unmapped" }] };
  if (session.finishedAt) return { session, events: [{ type: "rejected", reason: "complete", cellId }] };
  const n = session.counts[cellId] || 0;
  if (cellDef.limit !== null && n >= cellDef.limit) {
    return { session, events: [{ type: "rejected", reason: "cellLimit", cellId }] };
  }
  const counts = { ...session.counts, [cellId]: n + 1 };
  const next = { ...session, counts, log: [...session.log, cellId] };
  const total = totalOf(profile, counts);
  const events = [{ type: "count", cellId, n: n + 1, total, counted: cellDef.inTotal }];
  if (cellDef.inTotal) {
    if (profile.limit !== null && total >= profile.limit) {
      next.finishedAt = now;
      events.push({ type: "complete", total });
    } else {
      const m = milestoneFor(profile.milestones, total);
      if (m) events.push({ type: "milestone", every: m.every, sound: m.sound, total });
      else if (profile.limit !== null && profile.warnBefore > 0 && total === profile.limit - profile.warnBefore) {
        events.push({ type: "warning", remaining: profile.warnBefore, total });
      }
    }
  }
  if (cellDef.limit !== null && n + 1 === cellDef.limit) events.push({ type: "cellLimit", cellId });
  return { session: next, events };
}

/** Remove the most recent count. Reopens a finished count. */
export function undo(profile, session) {
  if (!session.log.length) return { session, events: [{ type: "rejected", reason: "empty" }] };
  const cellId = session.log[session.log.length - 1];
  const counts = { ...session.counts, [cellId]: Math.max(0, (session.counts[cellId] || 0) - 1) };
  const next = { ...session, counts, log: session.log.slice(0, -1), finishedAt: null, finishedEarly: false };
  return { session: next, events: [{ type: "undo", cellId, n: counts[cellId], total: totalOf(profile, counts) }] };
}

/** Stop a count before its limit (or end a count that has no limit). */
export function finishEarly(session, now = Date.now()) {
  if (session.finishedAt || !session.log.length) return session;
  return { ...session, finishedAt: now, finishedEarly: true };
}

/** Process one key press. Codes that are neither a cell nor undo give `null`. */
export function handleKey(profile, session, code, now = Date.now()) {
  if (profile.undoKeys.includes(code)) return undo(profile, session);
  const c = cellForKey(profile, code);
  if (c) return countCell(profile, session, c.id, now);
  return null;
}

// ---------------------------------------------------------------- results

const round = (v, d = 1) => (v === null ? null : Math.round(v * 10 ** d) / 10 ** d);

/**
 * Report rows. Cells in the total get a percentage (and an absolute count when
 * the WBC is given, in ×10⁹/L). Cells outside the total are given per 100
 * counted cells, and NRBC also give the NRBC-corrected WBC.
 */
export const DEFAULT_UNIT = "×10⁹/L";

/** Common units for the WBC; the counts are unit-free, so any unit works (absolute = WBC × % / 100). */
export const WBC_UNITS = ["×10⁹/L", "×10⁶/L", "×10³/µL", "×10⁶/mL", "/µL", "/mm³"];

export const UNIT_VOLUMES = ["L", "mL", "µL", "mm³"];
const SUP = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹", "-": "⁻" };
const UNSUP = Object.fromEntries(Object.entries(SUP).map(([k, v]) => [v, k]));

/** Unit text from a power of ten and a volume: (6, "L") → "×10⁶/L"; (0, "µL") → "/µL". */
export function formatUnit(exp, per) {
  const n = Number.isInteger(exp) ? exp : 0;
  const vol = UNIT_VOLUMES.includes(per) ? per : "L";
  return n ? `×10${String(n).split("").map((c) => SUP[c] || c).join("")}/${vol}` : `/${vol}`;
}

/** The reverse of formatUnit, or null for a custom unit. Accepts ×10^6/L and x10^6/L too. */
export function parseUnit(unit) {
  const m = /^\s*(?:[×x]\s*10(?:\^?(-?\d+)|([⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+)))?\s*\/\s*(L|mL|µL|uL|mm³|mm3)\s*$/.exec(String(unit || ""));
  if (!m) return null;
  const exp = m[1] !== undefined ? Number(m[1]) : m[2] ? Number(m[2].split("").map((c) => UNSUP[c]).join("")) : 0;
  const per = { uL: "µL", mm3: "mm³" }[m[3]] || m[3];
  return { exp, per };
}

export function results(profile, counts, wbc = null, decimals = 2) {
  const total = totalOf(profile, counts);
  const w = Number.isFinite(wbc) && wbc > 0 ? wbc : null;
  let nrbcPer100 = null;
  const rows = profile.cells.map((c) => {
    const count = counts[c.id] || 0;
    if (c.inTotal) {
      const pct = total ? (count / total) * 100 : 0;
      return { id: c.id, name: c.name, abbr: c.abbr, count, inTotal: true, pct: round(pct), per100: null, absolute: w === null ? null : round((w * pct) / 100, decimals) };
    }
    const per100 = total ? (count / total) * 100 : 0;
    if (c.nrbc) nrbcPer100 = per100;
    return { id: c.id, name: c.name, abbr: c.abbr, count, inTotal: false, nrbc: c.nrbc, pct: null, per100: round(per100), absolute: null };
  });
  const correctedWbc = w !== null && nrbcPer100 !== null && nrbcPer100 > 0 ? round((w * 100) / (100 + nrbcPer100), decimals) : null;
  return { total, rows, wbc: w, nrbcPer100: round(nrbcPer100), correctedWbc };
}

const fmt = (v) => (v === null || v === undefined ? "" : String(v));

export function reportText({ profileName, sampleId, finishedAt, finishedEarly, limit, unit = DEFAULT_UNIT }, res) {
  const lines = [];
  lines.push(`${profileName}${sampleId ? ` — sample ${sampleId}` : ""}`);
  if (finishedAt) lines.push(new Date(finishedAt).toLocaleString());
  lines.push(`Counted: ${res.total}${limit ? ` of ${limit}` : ""}${finishedEarly ? " (stopped early)" : ""}`);
  lines.push("");
  const width = Math.max(...res.rows.map((r) => r.name.length), 10);
  for (const r of res.rows) {
    if (r.inTotal) {
      const abs = r.absolute === null ? "" : `   ${r.absolute} ${unit}`;
      lines.push(`${r.name.padEnd(width)}  ${String(r.count).padStart(4)}  ${r.pct.toFixed(1).padStart(5)} %${abs}`);
    }
  }
  const extra = res.rows.filter((r) => !r.inTotal);
  if (extra.length) {
    lines.push("");
    for (const r of extra) lines.push(`${r.name.padEnd(width)}  ${String(r.count).padStart(4)}  ${r.per100.toFixed(1).padStart(5)} /100 counted`);
  }
  if (res.wbc !== null) {
    lines.push("");
    lines.push(`WBC: ${res.wbc} ${unit}`);
    if (res.correctedWbc !== null) lines.push(`NRBC-corrected WBC: ${res.correctedWbc} ${unit}`);
  }
  return lines.join("\n");
}

const csvCell = (v) => {
  const s = fmt(v);
  // Quote everything that could break a row, and neutralise spreadsheet formulas.
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return /[",\n;]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

export function reportCsv(entries) {
  const header = ["finished", "profile", "sample", "cell", "count", "percent", "per_100_counted", "absolute", "total", "limit", "wbc", "corrected_wbc", "unit", "stopped_early"];
  const out = [header.join(",")];
  for (const e of entries) {
    const res = results(e.profile, e.counts, e.wbc, e.decimals ?? 2);
    for (const r of res.rows) {
      out.push([
        e.finishedAt ? new Date(e.finishedAt).toISOString() : "", e.profile.name, e.sampleId || "", r.name, r.count,
        r.pct, r.per100, r.absolute, res.total, e.profile.limit, res.wbc, res.correctedWbc, e.unit || DEFAULT_UNIT, e.finishedEarly ? "yes" : "no",
      ].map(csvCell).join(","));
    }
  }
  return out.join("\r\n") + "\r\n";
}
