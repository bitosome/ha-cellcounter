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
  return { id, name, abbr, key, altKey: "", altStep: 10, inTotal: true, nrbc: false, limit: null, color: null, tone: null, ...extra };
}

function baseProfile(id, name, limit, cells, extra = {}) {
  return normalizeProfile({
    id, name, limit, warnBefore: 0,
    cells,
    undoKeys: ["Backspace", "NumpadSubtract"],
    correctKeys: ["NumpadEnter"],
    milestones: [{ every: 50, sound: "double" }, { every: 100, sound: "triple" }],
    sounds: { ...DEFAULT_SOUNDS },
    groups: [],
    ratios: [],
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
  "Total neutrophils": "Neutrofiilid kokku", "Total lymphocytes": "Lümfotsüüdid kokku",
  "Immature granulocytes (IG)": "Ebaküpsed granulotsüüdid (IG)", "Granulocytic series (myeloid)": "Granulopoees (müeloidne rida)",
  "Erythroid precursors": "Erütropoees (erütroidsed eellased)", "M:E ratio": "M:E suhe",
  "Schistocyte count (1000 RBC)": "Skistotsüütide loendus (1000 erütrotsüüti)", "Reticulocyte count (1000 RBC)": "Retikulotsüütide loendus (1000 erütrotsüüti)",
  "Red cell": "Erütrotsüüt", Schistocyte: "Skistotsüüt", Reticulocyte: "Retikulotsüüt",
};
// Short key labels (mostly one letter, two where letters clash: Mo/Mü/Mt, Ba/Bl), so they fit
// on keypad stickers. Estonian differs only where the word does.
const PRESET_ABBR_ET = { Bd: "K", My: "Mü", Ee: "Ev", El: "Eh", Sc: "Sk" };

// Default short names before 0.6 (English and Estonian) → the short labels, by cell id. Only
// built-in cell types still using an old default are changed; anything typed by a user stays.
const OLD_ABBR = {
  Seg: "S", Band: "Bd", Kepp: "K", Lym: "L", "Lü": "L", Mono: "Mo", Eos: "E", Eo: "E", Baso: "Ba",
  Meta: "Mt", Myelo: "My", "Müelo": "Mü", Pro: "P", Blast: "Bl", RL: "R", Oth: "X", Muu: "X", NRBC: "N",
  Smudge: "G", Pur: "G", Neut: "N", Plasma: "Pl", EryE: "Ee", EryV: "Ev", EryL: "El", EryH: "Eh",
};
const PRESET_CELL_IDS = new Set(["neut", "band", "lymph", "mono", "eos", "baso", "meta", "myelo", "pro", "blast", "rl", "other", "nrbc", "smudge", "plasma", "ery_early", "ery_late"]);

/** Built-in profiles; `lang` "et" gives Estonian names. */
export function presetProfiles(lang = "en") {
  const list = presetProfilesEn();
  if (lang !== "et") return list;
  return list.map((p) => ({
    ...p,
    name: PRESET_ET[p.name] || p.name,
    cells: p.cells.map((c) => ({ ...c, name: PRESET_ET[c.name] || c.name, abbr: PRESET_ABBR_ET[c.abbr] || c.abbr })),
    groups: p.groups.map((g) => ({ ...g, name: PRESET_ET[g.name] || g.name })),
    ratios: p.ratios.map((r) => ({ ...r, name: PRESET_ET[r.name] || r.name })),
  }));
}

// Sum rows reported in addition to the individual cells (common haematology practice):
// total neutrophils (segmented + band), total lymphocytes (incl. reactive/variant) and
// immature granulocytes, IG (promyelocytes + myelocytes + metamyelocytes; blasts are reported on their own).
const WBC_GROUPS = [
  { id: "neut_total", name: "Total neutrophils", cells: ["neut", "band"] },
  { id: "lymph_total", name: "Total lymphocytes", cells: ["lymph", "rl"] },
  { id: "ig", name: "Immature granulocytes (IG)", cells: ["pro", "myelo", "meta"] },
];
// Marrow: granulocytic (myeloid) series and erythroid precursors give the M:E ratio.
const MARROW_GROUPS = [
  { id: "myeloid", name: "Granulocytic series (myeloid)", cells: ["blast", "pro", "myelo", "meta", "neut", "eos", "baso"] },
  { id: "erythroid", name: "Erythroid precursors", cells: ["ery_early", "ery_late"] },
  { id: "ig", name: "Immature granulocytes (IG)", cells: ["pro", "myelo", "meta"] },
];

const RBC_MILESTONES = [{ every: 100, sound: "blip" }, { every: 500, sound: "double" }];

function presetProfilesEn() {
  const wbc = [
    cell("neut", "Neutrophil (segmented)", "S", "Numpad7"),
    cell("band", "Band neutrophil", "Bd", "Numpad8"),
    cell("lymph", "Lymphocyte", "L", "Numpad9"),
    cell("mono", "Monocyte", "Mo", "Numpad4"),
    cell("eos", "Eosinophil", "E", "Numpad5"),
    cell("baso", "Basophil", "Ba", "Numpad6"),
    cell("meta", "Metamyelocyte", "Mt", "Numpad1"),
    cell("myelo", "Myelocyte", "My", "Numpad2"),
    cell("pro", "Promyelocyte", "P", "Numpad3"),
    cell("blast", "Blast", "Bl", "Numpad0"),
    cell("rl", "Reactive lymphocyte", "R", "NumpadDecimal"),
    cell("other", "Other", "X", "NumpadMultiply"),
    cell("nrbc", "Nucleated RBC", "N", "NumpadAdd", { inTotal: false, nrbc: true }),
    cell("smudge", "Smudge cell", "G", "NumpadDivide", { inTotal: false }),
  ];
  const marrow = [
    cell("blast", "Blast", "Bl", "Numpad0"),
    cell("pro", "Promyelocyte", "P", "Numpad1"),
    cell("myelo", "Myelocyte", "My", "Numpad2"),
    cell("meta", "Metamyelocyte", "Mt", "Numpad3"),
    cell("neut", "Band + segmented neutrophil", "N", "Numpad4"),
    cell("eos", "Eosinophil (all stages)", "E", "Numpad5"),
    cell("baso", "Basophil", "Ba", "Numpad6"),
    cell("mono", "Monocyte", "Mo", "Numpad7"),
    cell("lymph", "Lymphocyte", "L", "Numpad8"),
    cell("plasma", "Plasma cell", "Pl", "Numpad9"),
    cell("ery_early", "Pro/basophilic erythroblast", "Ee", "NumpadDecimal"),
    cell("ery_late", "Poly/orthochromatic erythroblast", "El", "NumpadAdd"),
    cell("other", "Other", "X", "NumpadMultiply"),
  ];
  return [
    baseProfile("wbc100", "WBC differential (100)", 100, wbc, { groups: WBC_GROUPS }),
    baseProfile("wbc200", "WBC differential (200)", 200, wbc.map((c) => ({ ...c })), { groups: WBC_GROUPS }),
    baseProfile("marrow500", "Bone marrow differential (500)", 500, marrow, {
      milestones: [{ every: 50, sound: "double" }, { every: 100, sound: "triple" }, { every: 250, sound: "quad" }],
      groups: MARROW_GROUPS,
      ratios: [{ id: "me", name: "M:E ratio", num: "myeloid", den: "erythroid" }],
    }),
    // Per 1000 red cells: one key per cell, and a second key that counts 10 red cells at once.
    baseProfile("schisto1000", "Schistocyte count (1000 RBC)", 1000, [
      cell("rbc", "Red cell", "E", "Numpad0", { altKey: "NumpadDecimal", altStep: 10 }),
      cell("schisto", "Schistocyte", "Sc", "NumpadEnter"),
    ], { measure: "none", milestones: RBC_MILESTONES, correctKeys: ["NumpadDivide"] }),
    baseProfile("retic1000", "Reticulocyte count (1000 RBC)", 1000, [
      cell("rbc", "Red cell", "E", "Numpad0", { altKey: "NumpadDecimal", altStep: 10 }),
      cell("retic", "Reticulocyte", "Rt", "NumpadEnter"),
    ], { measure: "rbc", milestones: RBC_MILESTONES, correctKeys: ["NumpadDivide"] }),
  ];
}

// ---------------------------------------------------------------- normalisation and validation

/**
 * The Correct key for a profile saved before it existed: the preset's, if no cell or undo key of
 * the profile already uses it.
 */
function defaultCorrectKeys(id, cells, undoKeys) {
  const base = presetProfilesEn().find((p) => id === p.id || id.startsWith(`${p.id}_`));
  if (!base) return [];
  const used = new Set([...cells.flatMap((c) => [c.key, c.altKey]), ...(Array.isArray(undoKeys) ? undoKeys : [])]);
  return base.correctKeys.filter((k) => !used.has(k));
}

/**
 * The preset sum rows for a profile saved before they existed: matched by profile id (also
 * copies such as "wbc100_copy"), in the language of its cell names, keeping only rows whose
 * cells all still exist.
 */
function defaultsFor(id, cells) {
  const base = presetProfilesEn().find((p) => id === p.id || id.startsWith(`${p.id}_`));
  if (!base) return null;
  const etOnly = new Set(Object.entries(PRESET_ET).filter(([en, et]) => en !== et).map(([, et]) => et));
  const estonian = cells.some((c) => etOnly.has(c.name));
  const src = estonian ? presetProfiles("et").find((p) => p.id === base.id) : base;
  const have = new Set(cells.map((c) => c.id));
  const groups = src.groups.filter((g) => g.cells.every((c) => have.has(c)));
  const kept = new Set(groups.map((g) => g.id));
  return { groups, ratios: src.ratios.filter((r) => kept.has(r.num) && kept.has(r.den)) };
}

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
    let abbr = str(o.abbr, 10) || name.slice(0, 5);
    if (PRESET_CELL_IDS.has(id) && OLD_ABBR[abbr]) abbr = OLD_ABBR[abbr];
    return {
      id,
      name,
      abbr,
      key: str(o.key, 40),
      altKey: str(o.altKey, 40),                       // optional second key that counts several at once
      altStep: intOrNull(o.altStep, 2, 1000) || 10,    // how many the second key counts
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
  const id = slug(p.id) || `profile${index + 1}`;
  let rawGroups = p.groups;
  let rawRatios = p.ratios;
  if (!Array.isArray(rawGroups)) {
    // Saved before sum rows existed: take them from the preset this profile came from.
    const src = defaultsFor(id, normCells);
    rawGroups = src ? src.groups : [];
    rawRatios = src ? src.ratios : [];
  }
  const cellIds = new Set(normCells.map((c) => c.id));
  const seenG = new Set();
  const groups = rawGroups.slice(0, 12).map((g, i) => {
    const o = g && typeof g === "object" ? g : {};
    let gid = slug(o.id) || `group${i + 1}`;
    while (seenG.has(gid)) gid = `${gid}_${i}`;
    seenG.add(gid);
    return {
      id: gid,
      name: str(o.name, 60),
      cells: [...new Set((Array.isArray(o.cells) ? o.cells : []).map((c) => String(c)))].filter((c) => cellIds.has(c)),
    };
  });
  const ratios = (Array.isArray(rawRatios) ? rawRatios : []).slice(0, 6).map((r, i) => {
    const o = r && typeof r === "object" ? r : {};
    return { id: slug(o.id) || `ratio${i + 1}`, name: str(o.name, 60), num: str(o.num, 40), den: str(o.den, 40) };
  });
  return {
    id,
    measure: ["wbc", "rbc", "none"].includes(p.measure) ? p.measure : "wbc", // what absolute counts are based on
    groups,
    ratios,
    name: str(p.name, 80) || `Profile ${index + 1}`,
    limit: intOrNull(p.limit, 1, MAX_LIMIT),
    warnBefore: intOrNull(p.warnBefore, 0, MAX_LIMIT) || 0,
    cells: normCells,
    undoKeys: (Array.isArray(p.undoKeys) ? p.undoKeys : []).map((k) => str(k, 40)).filter(Boolean).slice(0, 4),
    correctKeys: Array.isArray(p.correctKeys)
      ? p.correctKeys.map((k) => str(k, 40)).filter(Boolean).slice(0, 2)
      : defaultCorrectKeys(id, normCells, p.undoKeys),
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
    claim(c.altKey, `${c.name} ×${c.altStep}`);
    if (c.nrbc && c.inTotal) errors.push(tr("{name}: NRBC are reported per 100 WBC, so they must not count toward the total.", { name: c.name }));
    if (c.limit !== null && p.limit !== null && c.limit > p.limit) errors.push(tr("{name}: its own limit is above the total limit.", { name: c.name }));
  });
  p.undoKeys.forEach((k) => claim(k, tr("Undo")));
  (p.correctKeys || []).forEach((k) => claim(k, tr("Correct")));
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
  const groupIds = new Set();
  (p.groups || []).forEach((g) => {
    if (!g.name) errors.push(tr("Every sum row needs a name."));
    if (!g.cells.length) errors.push(tr("{name}: choose at least one cell type.", { name: g.name || tr("Sum row") }));
    g.cells.forEach((id) => {
      const c = p.cells.find((x) => x.id === id);
      if (c && !c.inTotal) errors.push(tr("{name}: only cell types counted in the total can be added up ({cell} is not).", { name: g.name || tr("Sum row"), cell: c.name }));
    });
    groupIds.add(g.id);
  });
  (p.ratios || []).forEach((r) => {
    if (!r.name) errors.push(tr("Every ratio needs a name."));
    if (!groupIds.has(r.num) || !groupIds.has(r.den) || r.num === r.den) errors.push(tr("{name}: choose two different sum rows.", { name: r.name || tr("Ratio") }));
  });
  return [...new Set(errors)];
}

/** "total" (counts toward the limit), "extra" (reported per 100 counted) or "nrbc" (extra, reported per 100 WBC). */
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
  // Every place a key can live: a cell's key, a cell's second key, an undo slot.
  const slots = [];
  p.cells.forEach((c) => {
    slots.push({ cell: c.id, alt: false, name: c.name, get: () => c.key, set: (v) => { c.key = v; } });
    slots.push({ cell: c.id, alt: true, name: `${c.name} ×${c.altStep}`, get: () => c.altKey || "", set: (v) => { c.altKey = v; } });
  });
  p.undoKeys.forEach((k, i) => slots.push({ undo: i, name: "Undo", get: () => p.undoKeys[i] || "", set: (v) => { p.undoKeys[i] = v; } }));
  p.correctKeys = [...(profile.correctKeys || [])];
  p.correctKeys.forEach((k, i) => slots.push({ correct: i, name: "Correct", get: () => p.correctKeys[i] || "", set: (v) => { p.correctKeys[i] = v; } }));
  const mine = target.cell !== undefined
    ? slots.find((x) => x.cell === target.cell && x.alt === !!target.alt)
    : target.correct !== undefined
      ? slots.find((x) => x.correct === target.correct) || { name: "Correct", get: () => "", set: (v) => { p.correctKeys[target.correct] = v; } }
      : slots.find((x) => x.undo === target.undo) || { name: "Undo", get: () => "", set: (v) => { p.undoKeys[target.undo] = v; } };
  if (!mine) return { profile: p, moved: null };
  const oldKey = mine.get();
  if (oldKey === code) return { profile: p, moved: null };
  let moved = null;
  const other = slots.find((x) => x !== mine && x.get() === code);
  if (other) {
    other.set(oldKey); // an emptied undo slot or second key is simply cleared
    moved = { name: other.name, to: oldKey };
  }
  mine.set(code);
  return { profile: p, moved };
}

/**
 * Display names that tell profiles apart: the second and later profiles with the same name get
 * " (2)", " (3)"… Returns a Map of profile id → label. Stored names are not changed.
 */
export function profileLabels(profiles) {
  const seen = new Map();
  const out = new Map();
  for (const p of profiles) {
    const n = (seen.get(p.name) || 0) + 1;
    seen.set(p.name, n);
    out.set(p.id, n === 1 ? p.name : `${p.name} (${n})`);
  }
  return out;
}

/** A name not used by any of `profiles`: "Name", else "Name (2)", "Name (3)"… */
export function uniqueName(name, profiles) {
  const used = new Set(profiles.map((p) => p.name));
  if (!used.has(name)) return name;
  let i = 2;
  while (used.has(`${name} (${i})`)) i++;
  return `${name} (${i})`;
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

/** What a key counts: { cell, step } for a cell's key (step 1) or its second key (step altStep), else null. */
export function keyAction(profile, code) {
  if (!code) return null;
  const main = profile.cells.find((c) => c.key === code);
  if (main) return { cell: main, step: 1 };
  const alt = profile.cells.find((c) => c.altKey === code);
  return alt ? { cell: alt, step: alt.altStep || 10 } : null;
}

/**
 * The count sound for this total. An "only at" rule for exactly this count wins;
 * otherwise, when several "every" rules match (50 and 100 at 100), the largest interval wins.
 */
export function milestoneFor(milestones, total) {
  return milestoneBetween(milestones, total - 1, total);
}

/** The count sound when the total moves from `prev` to `total` (a key can count several at once). */
export function milestoneBetween(milestones, prev, total) {
  if (total <= 0 || total <= prev) return null;
  const hits = milestones.filter((m) => (m.once
    ? prev < m.every && m.every <= total
    : m.every >= 2 && Math.floor(total / m.every) > Math.floor(prev / m.every)));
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
export function countCell(profile, session, cellId, now = Date.now(), step = 1) {
  const cellDef = profile.cells.find((c) => c.id === cellId);
  if (!cellDef) return { session, events: [{ type: "unmapped" }] };
  if (session.finishedAt) return { session, events: [{ type: "rejected", reason: "complete", cellId }] };
  const n = session.counts[cellId] || 0;
  if (cellDef.limit !== null && n >= cellDef.limit) {
    return { session, events: [{ type: "rejected", reason: "cellLimit", cellId }] };
  }
  const before = totalOf(profile, session.counts);
  const counts = { ...session.counts, [cellId]: n + step };
  // The log remembers how many each press counted, so undo removes exactly that.
  const next = { ...session, counts, log: [...session.log, step === 1 ? cellId : [cellId, step]] };
  const total = totalOf(profile, counts);
  const events = [{ type: "count", cellId, n: n + step, total, counted: cellDef.inTotal }];
  if (cellDef.inTotal) {
    if (profile.limit !== null && total >= profile.limit) {
      next.finishedAt = now;
      events.push({ type: "complete", total });
    } else {
      const m = milestoneBetween(profile.milestones, before, total);
      const warnAt = profile.limit !== null && profile.warnBefore > 0 ? profile.limit - profile.warnBefore : null;
      if (m) events.push({ type: "milestone", every: m.every, sound: m.sound, total });
      else if (warnAt !== null && before < warnAt && warnAt <= total) {
        events.push({ type: "warning", remaining: profile.limit - total, total });
      }
    }
  }
  if (cellDef.limit !== null && n < cellDef.limit && n + step >= cellDef.limit) events.push({ type: "cellLimit", cellId });
  return { session: next, events };
}

/** Remove the most recent count. Reopens a finished count. */
export function undo(profile, session) {
  if (!session.log.length) return { session, events: [{ type: "rejected", reason: "empty" }] };
  const last = session.log[session.log.length - 1];
  const [cellId, step] = Array.isArray(last) ? last : [last, 1];
  const counts = { ...session.counts, [cellId]: Math.max(0, (session.counts[cellId] || 0) - step) };
  const next = { ...session, counts, log: session.log.slice(0, -1), finishedAt: null, finishedEarly: false };
  return { session: next, events: [{ type: "undo", cellId, n: counts[cellId], total: totalOf(profile, counts) }] };
}

/**
 * Remove one counted cell of a given type, however long ago it was counted (the Correct key, or
 * − on a tile). The most recent log entry for that cell is taken back (a ×10 press becomes ×9), so
 * Undo afterwards still removes presses in order. Reopens a finished count.
 */
export function correctCell(profile, session, cellId) {
  if (!profile.cells.some((c) => c.id === cellId)) return { session, events: [{ type: "unmapped" }] };
  if (!(session.counts[cellId] > 0)) return { session, events: [{ type: "rejected", reason: "nothingToCorrect", cellId }] };
  const log = [...session.log];
  for (let i = log.length - 1; i >= 0; i--) {
    const [id, step] = Array.isArray(log[i]) ? log[i] : [log[i], 1];
    if (id !== cellId) continue;
    if (step > 2) log[i] = [id, step - 1];
    else if (step === 2) log[i] = id;
    else log.splice(i, 1);
    break;
  }
  const counts = { ...session.counts, [cellId]: session.counts[cellId] - 1 };
  const total = totalOf(profile, counts);
  const reopen = profile.limit === null || total < profile.limit;
  const next = { ...session, counts, log, ...(reopen ? { finishedAt: null, finishedEarly: false } : {}) };
  return { session: next, events: [{ type: "correct", cellId, n: counts[cellId], total }] };
}

/** Stop a count before its limit (or end a count that has no limit). */
export function finishEarly(session, now = Date.now()) {
  if (session.finishedAt || !session.log.length) return session;
  return { ...session, finishedAt: now, finishedEarly: true };
}

/** Process one key press. Codes that are neither a cell nor undo give `null`. */
export function handleKey(profile, session, code, now = Date.now()) {
  if (profile.undoKeys.includes(code)) return undo(profile, session);
  const a = keyAction(profile, code);
  if (a) return countCell(profile, session, a.cell.id, now, a.step);
  return null;
}

// ---------------------------------------------------------------- results

const round = (v, d = 1) => (v === null ? null : Math.round(v * 10 ** d) / 10 ** d);

/**
 * Report rows. Cells in the total get a percentage (and an absolute count when
 * the WBC is given, in ×10⁹/L). Cells outside the total are given per 100
 * counted cells. The NRBC-corrected WBC is only calculated with `nrbcCorrection`: the WBC from
 * analysers and flow cytometry normally excludes NRBC already, so it is used as entered.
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

export function results(profile, counts, wbc = null, decimals = 2, { nrbcCorrection = false } = {}) {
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
  const correctedWbc = nrbcCorrection && w !== null && nrbcPer100 !== null && nrbcPer100 > 0 ? round((w * 100) / (100 + nrbcPer100), decimals) : null;
  const groups = (profile.groups || []).filter((g) => g.cells.length).map((g) => {
    const count = g.cells.reduce((n, id) => n + (profile.cells.some((c) => c.id === id && c.inTotal) ? counts[id] || 0 : 0), 0);
    const pct = total ? (count / total) * 100 : 0;
    const members = g.cells.map((id) => profile.cells.find((c) => c.id === id)).filter(Boolean);
    const parts = members.map((c) => c.abbr || c.name);
    const partNames = members.map((c) => c.name);
    return { id: g.id, name: g.name, parts, partNames, count, pct: round(pct), absolute: w === null ? null : round((w * pct) / 100, decimals) };
  });
  const ratios = (profile.ratios || []).map((r) => {
    const a = groups.find((g) => g.id === r.num);
    const b = groups.find((g) => g.id === r.den);
    return { id: r.id, name: r.name, numName: a ? a.name : "", denName: b ? b.name : "", value: a && b && b.count > 0 ? round(a.count / b.count, 2) : null };
  }).filter((r) => r.name);
  return { total, rows, groups, ratios, wbc: w, nrbcPer100: round(nrbcPer100), correctedWbc };
}

const fmt = (v) => (v === null || v === undefined ? "" : String(v));

export function reportText({ profileName, sampleId, finishedAt, finishedEarly, limit, unit = DEFAULT_UNIT, decimals = 2, baseText = "", extraLines = [], comment = "" }, res, tr = fill) {
  const lines = [];
  const num = (v) => v.toFixed(decimals);
  lines.push(`${profileName}${sampleId ? ` — ${tr("sample")} ${sampleId}` : ""}`);
  if (finishedAt) lines.push(new Date(finishedAt).toLocaleString());
  lines.push(`${tr("Counted")}: ${res.total}${limit ? ` / ${limit}` : ""}${finishedEarly ? ` (${tr("stopped early")})` : ""}`);
  lines.push("");
  const width = Math.max(...res.rows.map((r) => r.name.length), ...(res.groups || []).map((g) => g.name.length), 10);
  for (const r of res.rows) {
    if (r.inTotal) {
      const abs = r.absolute === null ? "" : `   ${num(r.absolute)} ${unit}`;
      lines.push(`${r.name.padEnd(width)}  ${String(r.count).padStart(4)}  ${r.pct.toFixed(1).padStart(5)} %${abs}`);
    }
  }
  if ((res.groups || []).length) {
    lines.push("");
    for (const g of res.groups) {
      const abs = g.absolute === null ? "" : `   ${num(g.absolute)} ${unit}`;
      lines.push(`${g.name.padEnd(width)}  ${String(g.count).padStart(4)}  ${g.pct.toFixed(1).padStart(5)} %${abs}`);
    }
    for (const r of res.ratios || []) lines.push(`${r.name.padEnd(width)}  ${r.value === null ? "—" : `${r.value.toFixed(2)} : 1`}`);
  }
  const extra = res.rows.filter((r) => !r.inTotal);
  if (extra.length) {
    lines.push("");
    for (const r of extra) lines.push(`${r.name.padEnd(width)}  ${String(r.count).padStart(4)}  ${r.per100.toFixed(1).padStart(5)} /100 ${tr("counted")}`);
  }
  if (extraLines.length) lines.push("", ...extraLines);
  if (comment) lines.push("", `${tr("Comment")}: ${comment}`);
  if (baseText) {
    lines.push("", baseText);
  } else if (res.wbc !== null) {
    lines.push("");
    lines.push(`WBC: ${res.wbc} ${unit}`);
    if (res.correctedWbc !== null) lines.push(`${tr("NRBC-corrected WBC")}: ${num(res.correctedWbc)} ${unit}`);
  }
  return lines.join("\n");
}

const csvCell = (v) => {
  const s = fmt(v);
  // Quote everything that could break a row, and neutralise spreadsheet formulas.
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return /[",\n;]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

/**
 * What a result's absolute counts are based on, from the profile's `measure`:
 * "wbc" — the WBC in the chosen unit; "rbc" — the RBC count (×10¹²/L), giving ×10⁹/L
 * (reticulocytes); "none" — percentages only.
 */
export function absoluteBase(profile, entry, fallbackUnit = DEFAULT_UNIT, fallbackDecimals = 2) {
  if (profile.measure === "rbc") {
    const rbc = Number.isFinite(entry.rbc) && entry.rbc > 0 ? entry.rbc : null;
    return { measure: "rbc", w: rbc === null ? null : rbc * 1000, unit: "×10⁹/L", decimals: 0 };
  }
  if (profile.measure === "none") return { measure: "none", w: null, unit: "", decimals: 0 };
  return { measure: "wbc", w: entry.wbc ?? null, unit: entry.unit || fallbackUnit, decimals: entry.decimals ?? fallbackDecimals };
}

/** CSV of finished counts. `e.morphology` may list [{ name, grade }] rows to include. */
export function reportCsv(entries) {
  const header = ["finished", "profile", "sample", "cell", "count", "percent", "per_100_counted", "absolute", "total", "limit", "wbc", "corrected_wbc", "unit", "stopped_early", "row_type", "rbc_1e12_per_l", "comment"];
  const out = [header.join(",")];
  for (const e of entries) {
    const base = absoluteBase(e.profile, e);
    const res = results(e.profile, e.counts, base.w, base.decimals, { nrbcCorrection: e.nrbcCorrection === true });
    const common = (name, count, pct, per100, absolute, type) => [
      e.finishedAt ? new Date(e.finishedAt).toISOString() : "", e.profile.name, e.sampleId || "", name, count,
      pct, per100, absolute, res.total, e.profile.limit, base.measure === "wbc" ? res.wbc : null, res.correctedWbc, base.unit, e.finishedEarly ? "yes" : "no", type,
      base.measure === "rbc" ? e.rbc ?? null : null, e.comment || "",
    ].map(csvCell).join(",");
    for (const r of res.rows) out.push(common(r.name, r.count, r.pct, r.per100, r.absolute, r.inTotal ? "cell" : r.nrbc ? "nrbc" : "extra"));
    for (const g of res.groups) out.push(common(g.name, g.count, g.pct, null, g.absolute, "sum"));
    for (const r of res.ratios) out.push(common(r.name, r.value, null, null, null, "ratio"));
    for (const m of e.morphology || []) out.push(common(m.name, m.grade, null, null, null, "morphology"));
  }
  return out.join("\r\n") + "\r\n";
}
