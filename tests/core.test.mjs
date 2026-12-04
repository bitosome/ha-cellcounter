import test from "node:test";
import assert from "node:assert/strict";
import * as core from "../cellcounter/app/static/core.js";
import { SOUND_NOTES, cellPitch } from "../cellcounter/app/static/audio.js";

const wbc = () => core.presetProfiles().find((p) => p.id === "wbc100");

function press(profile, session, code, times = 1) {
  let s = session;
  let events = [];
  for (let i = 0; i < times; i++) {
    const r = core.handleKey(profile, s, code, 1000 + i);
    s = r.session;
    events = r.events;
  }
  return { session: s, events };
}

test("presets are valid and every sound id has notes", () => {
  for (const p of core.presetProfiles()) assert.deepEqual(core.validateProfile(p), [], p.name);
  for (const id of core.SOUND_IDS) assert.ok(Array.isArray(SOUND_NOTES[id]), id);
});

test("counting, milestones (largest wins) and completion", () => {
  const p = wbc();
  let s = core.newSession(p);
  let r = press(p, s, "Numpad7", 49);
  assert.equal(r.session.counts.neut, 49);
  r = press(p, r.session, "Numpad9");
  assert.deepEqual(r.events.map((e) => e.type), ["count", "milestone"]);
  assert.equal(r.events[1].sound, "double");
  r = press(p, r.session, "Numpad9", 49);
  assert.equal(r.events.at(-1).type, "count");
  r = press(p, r.session, "Numpad4");
  assert.deepEqual(r.events.map((e) => e.type), ["count", "complete"]);
  assert.ok(r.session.finishedAt);
  const after = press(p, r.session, "Numpad7");
  assert.equal(after.events[0].type, "rejected");
  assert.equal(core.totalOf(p, after.session.counts), 100);
});

test("milestoneFor prefers the larger interval", () => {
  const ms = [{ every: 50, sound: "double" }, { every: 100, sound: "triple" }];
  assert.equal(core.milestoneFor(ms, 100).sound, "triple");
  assert.equal(core.milestoneFor(ms, 150).sound, "double");
  assert.equal(core.milestoneFor(ms, 99), null);
});

test("NRBC and smudge cells do not count toward the total", () => {
  const p = wbc();
  let r = press(p, core.newSession(p), "NumpadAdd", 5);
  assert.equal(core.totalOf(p, r.session.counts), 0);
  assert.equal(r.session.counts.nrbc, 5);
  r = press(p, r.session, "Numpad7", 100);
  assert.ok(r.session.finishedAt);
  const res = core.results(p, r.session.counts, 10);
  assert.equal(res.total, 100);
  assert.equal(res.nrbcPer100, 5);
  assert.equal(res.correctedWbc, null, "the WBC entered already excludes NRBC: no correction by default");
  assert.equal(core.results(p, r.session.counts, 10, 2, { nrbcCorrection: true }).correctedWbc, 9.52, "only when switched on");
  assert.equal(res.rows.find((x) => x.id === "neut").pct, 100);
  assert.equal(res.rows.find((x) => x.id === "neut").absolute, 10);
});

test("undo removes the last count and reopens a finished count", () => {
  const p = wbc();
  let r = press(p, core.newSession(p), "Numpad7", 100);
  assert.ok(r.session.finishedAt);
  r = press(p, r.session, "Backspace");
  assert.equal(r.events[0].type, "undo");
  assert.equal(r.session.finishedAt, null);
  assert.equal(r.session.counts.neut, 99);
  const empty = core.undo(p, core.newSession(p));
  assert.equal(empty.events[0].reason, "empty");
});

test("per-cell limit and warning before the end", () => {
  const p = core.normalizeProfile({ ...wbc(), warnBefore: 10 });
  p.cells[1].limit = 3;
  assert.deepEqual(core.validateProfile(p), []);
  let r = press(p, core.newSession(p), "Numpad8", 3);
  assert.equal(r.events.at(-1).type, "cellLimit");
  r = press(p, r.session, "Numpad8");
  assert.equal(r.events[0].reason, "cellLimit");
  assert.equal(r.session.counts.band, 3);
  r = press(p, r.session, "Numpad7", 87);
  assert.equal(r.events.at(-1).type, "warning");
});

test("profile without a limit never completes", () => {
  const p = core.normalizeProfile({ ...wbc(), limit: null });
  const r = press(p, core.newSession(p), "Numpad7", 300);
  assert.equal(r.session.finishedAt, null);
  assert.equal(r.session.counts.neut, 300);
});

test("validation catches duplicate, missing and reserved keys", () => {
  const p = wbc();
  p.cells[1].key = p.cells[0].key;
  p.cells[2].key = "";
  p.cells[3].key = "Tab";
  p.undoKeys = ["Numpad9"];
  const errs = core.validateProfile(p).join("\n");
  assert.match(errs, /assigned to both/);
  assert.match(errs, /no key assigned/);
  assert.match(errs, /reserved/);
});

test("normalizeProfile cleans hostile or broken input", () => {
  const p = core.normalizeProfile({ id: "../x", name: 5, limit: "abc", cells: [{ id: "a" }, { id: "a", color: "red" }], sounds: { complete: "nope" } });
  assert.equal(p.id, "___x");
  assert.equal(p.limit, null);
  assert.notEqual(p.cells[0].id, p.cells[1].id);
  assert.match(p.cells[1].color, /^#/);
  assert.equal(p.sounds.complete, "fanfare");
});

test("CSV neutralises spreadsheet formulas and quotes separators", () => {
  const p = wbc();
  const r = press(p, core.newSession(p), "Numpad7", 100);
  const csv = core.reportCsv([{ profile: p, counts: r.session.counts, finishedAt: 0, sampleId: "=HYPERLINK(1,2)", wbc: null }]);
  assert.match(csv, /"'=HYPERLINK\(1,2\)"/);
  assert.equal(csv.split("\r\n")[0].split(",").length, 17);
});

test("key labels and distinct cell pitches", () => {
  assert.equal(core.keyLabel("Numpad7"), "Num 7");
  assert.equal(core.keyLabel("KeyQ"), "Q");
  assert.equal(core.keyLabel("NumpadAdd"), "Num +");
  const pitches = new Set(Array.from({ length: 14 }, (_, i) => cellPitch(i)));
  assert.equal(pitches.size, 14);
});

test("assignKey swaps with the cell that already uses the key", () => {
  const p = wbc();
  const { profile, moved } = core.assignKey(p, { cell: "band" }, "Numpad7");
  assert.equal(profile.cells.find((c) => c.id === "band").key, "Numpad7");
  assert.equal(profile.cells.find((c) => c.id === "neut").key, "Numpad8");
  assert.deepEqual(moved, { name: "Neutrophil (segmented)", to: "Numpad8" });
  assert.deepEqual(core.validateProfile(profile), []);
  assert.equal(p.cells.find((c) => c.id === "band").key, "Numpad8", "input not changed");
});

test("assignKey moves a key off the undo list and new keys need no swap", () => {
  const p = wbc();
  let r = core.assignKey(p, { cell: "neut" }, "Backspace");
  assert.equal(r.profile.undoKeys[0], "Numpad7");
  r = core.assignKey(p, { cell: "neut" }, "KeyJ");
  assert.equal(r.moved, null);
  assert.equal(r.profile.cells[0].key, "KeyJ");
  r = core.assignKey(p, { undo: 1 }, "Numpad9");
  assert.equal(r.profile.undoKeys[1], "Numpad9");
  assert.equal(r.profile.cells.find((c) => c.id === "lymph").key, "NumpadSubtract");
  const fresh = { ...p, cells: [...p.cells, { id: "x", name: "X", abbr: "X", key: "", inTotal: true, nrbc: false, limit: null, color: null, tone: null }] };
  r = core.assignKey(fresh, { cell: "x" }, "Numpad7");
  assert.equal(r.profile.cells.find((c) => c.id === "neut").key, "");
  assert.match(core.validateProfile(core.normalizeProfile(r.profile)).join(), /no key assigned/);
});

test("tones: chosen or by position, all distinct and named", async () => {
  const { toneName, TONE_COUNT } = await import("../cellcounter/app/static/audio.js");
  const p = wbc();
  assert.equal(core.toneOf(p, "band"), 1);
  p.cells[1].tone = 9;
  assert.equal(core.toneOf(core.normalizeProfile(p), "band"), 9);
  assert.equal(TONE_COUNT, core.TONE_MAX + 1);
  assert.equal(new Set(Array.from({ length: TONE_COUNT }, (_, i) => toneName(i))).size, TONE_COUNT);
  assert.equal(toneName(0), "C5");
});

test("count sounds: every N, only at N, and priorities", () => {
  const ms = core.normalizeProfile({ ...wbc(), milestones: [{ every: 10, sound: "blip" }, { every: 50, sound: "double" }, { every: 30, sound: "long", once: true }] }).milestones;
  assert.equal(core.milestoneFor(ms, 10).sound, "blip");
  assert.equal(core.milestoneFor(ms, 50).sound, "double");
  assert.equal(core.milestoneFor(ms, 30).sound, "long", "only-at beats every 10");
  assert.equal(core.milestoneFor(ms, 60).sound, "blip", "only-at 30 does not repeat");
  assert.equal(core.milestoneFor(ms, 7), null);
});

test("every-10 profile beeps at each ten while counting, completion at the limit", () => {
  const p = core.normalizeProfile({ ...wbc(), milestones: [{ every: 10, sound: "blip" }] });
  assert.deepEqual(core.validateProfile(p), []);
  let s = core.newSession(p);
  const beeps = [];
  for (let i = 1; i <= 100; i++) {
    const r = core.handleKey(p, s, "Numpad7", i);
    s = r.session;
    if (r.events.some((e) => e.type === "milestone")) beeps.push(i);
    if (i === 100) assert.equal(r.events.at(-1).type, "complete");
  }
  assert.deepEqual(beeps, [10, 20, 30, 40, 50, 60, 70, 80, 90]);
});

test("soundSchedule lists what will sound, and validation of rules", () => {
  const p = core.normalizeProfile({ ...wbc(), warnBefore: 5, milestones: [{ every: 25, sound: "blip" }, { every: 3, sound: "long", once: true }] });
  assert.deepEqual(core.soundSchedule(p).map((x) => `${x.total}:${x.kind}`), ["3:milestone", "25:milestone", "50:milestone", "75:milestone", "95:warning", "100:complete"]);
  const bad = core.normalizeProfile({ ...wbc(), milestones: [{ every: 1, sound: "blip" }, { every: 20, sound: "blip" }, { every: 20, sound: "long" }, { every: 1, sound: "low", once: true }] });
  const errs = core.validateProfile(bad).join("\n");
  assert.match(errs, /"Every" intervals/);
  assert.match(errs, /two count sounds for "every 20"/);
  assert.doesNotMatch(errs, /"Only at"/);
});

test("results use the chosen unit and decimals; CSV has a unit column", () => {
  const p = wbc();
  let s = core.newSession(p);
  for (let i = 0; i < 3; i++) s = core.handleKey(p, s, "Numpad7", i).session;
  s = core.handleKey(p, s, "Numpad9", 9).session;
  const res = core.results(p, s.counts, 7300, 0);
  assert.equal(res.rows.find((r) => r.id === "neut").absolute, 5475);
  const txt = core.reportText({ profileName: "x", unit: "/µL" }, res);
  assert.match(txt, /WBC: 7300 \/µL/);
  const csv = core.reportCsv([{ profile: p, counts: s.counts, finishedAt: 0, wbc: 7.3, unit: "×10³/µL", decimals: 1 }]).split("\r\n");
  assert.equal(csv[0].split(",")[12], "unit");
  assert.equal(csv[1].split(",")[12], "×10³/µL");
});

test("cell roles: one NRBC at a time", () => {
  const p = wbc();
  assert.equal(core.cellRole(p.cells.find((c) => c.id === "nrbc")), "nrbc");
  assert.equal(core.cellRole(p.cells.find((c) => c.id === "smudge")), "extra");
  const from = core.setCellRole(p, "smudge", "nrbc");
  assert.equal(from, "Nucleated RBC");
  assert.equal(core.cellRole(p.cells.find((c) => c.id === "nrbc")), "extra");
  core.setCellRole(p, "nrbc", "total");
  assert.deepEqual(core.validateProfile(p), []);
});

test("Estonian presets and translated validation", () => {
  const et = core.presetProfiles("et");
  assert.equal(et[0].name, "Leukogramm (100)");
  assert.equal(et[0].cells[0].name, "Segmenttuumne neutrofiil");
  assert.deepEqual(et[0].cells.map((c) => c.key), core.presetProfiles("en")[0].cells.map((c) => c.key));
  for (const p of et) assert.deepEqual(core.validateProfile(p), []);
  const p = core.presetProfiles("en")[0];
  p.name = "";
  const errs = core.validateProfile(p, (k) => `«${k}»`);
  assert.deepEqual(errs, ["«The profile needs a name.»"]);
});

test("units: build and parse powers of ten", () => {
  assert.equal(core.formatUnit(6, "L"), "×10⁶/L");
  assert.equal(core.formatUnit(12, "mL"), "×10¹²/mL");
  assert.equal(core.formatUnit(-3, "L"), "×10⁻³/L");
  assert.equal(core.formatUnit(0, "µL"), "/µL");
  assert.deepEqual(core.parseUnit("×10⁹/L"), { exp: 9, per: "L" });
  assert.deepEqual(core.parseUnit("x10^6/L"), { exp: 6, per: "L" });
  assert.deepEqual(core.parseUnit("/mm3"), { exp: 0, per: "mm³" });
  assert.equal(core.parseUnit("cells per field"), null);
  for (const u of core.WBC_UNITS) assert.equal(core.formatUnit(core.parseUnit(u).exp, core.parseUnit(u).per), u);
});

test("sum rows: total neutrophils, total lymphocytes and IG next to the cells", () => {
  const p = wbc();
  let s = core.newSession(p);
  const press = (code, n) => { for (let i = 0; i < n; i++) s = core.handleKey(p, s, code, i).session; };
  press("Numpad7", 50); press("Numpad8", 6); press("Numpad9", 25); press("NumpadDecimal", 4);
  press("Numpad1", 2); press("Numpad2", 1); press("Numpad4", 12);
  const res = core.results(p, s.counts, 10);
  const g = Object.fromEntries(res.groups.map((x) => [x.id, x]));
  assert.equal(res.total, 100);
  assert.deepEqual([g.neut_total.count, g.neut_total.pct, g.neut_total.absolute], [56, 56, 5.6]);
  assert.deepEqual([g.lymph_total.count, g.lymph_total.pct], [29, 29]);
  assert.deepEqual([g.ig.count, g.ig.pct], [3, 3]);
  assert.equal(res.rows.length, p.cells.length, "individual rows stay");
  const txt = core.reportText({ profileName: p.name }, res);
  assert.match(txt, /Total neutrophils\s+56\s+56\.0 %/);
  const csv = core.reportCsv([{ profile: p, counts: s.counts, finishedAt: 0 }]);
  assert.match(csv, /Total neutrophils,56,56,,.*,sum,,\r\n/);
});

test("bone marrow: myeloid and erythroid series and the M:E ratio", () => {
  const p = core.presetProfiles("en").find((x) => x.id === "marrow500");
  const counts = { blast: 5, pro: 10, myelo: 40, meta: 45, neut: 150, eos: 20, baso: 2, mono: 10, lymph: 50, plasma: 8, ery_early: 30, ery_late: 120, other: 10 };
  const res = core.results(p, counts);
  const g = Object.fromEntries(res.groups.map((x) => [x.id, x]));
  assert.equal(g.myeloid.count, 272);
  assert.equal(g.erythroid.count, 150);
  assert.equal(res.ratios[0].name, "M:E ratio");
  assert.equal(res.ratios[0].value, 1.81);
  assert.match(core.reportText({ profileName: p.name }, res), /M:E ratio\s+1\.81 : 1/);
});

test("profiles saved before sum rows get the preset rows in their language", () => {
  const old = (lang) => { const p = core.presetProfiles(lang)[1]; delete p.groups; delete p.ratios; return JSON.parse(JSON.stringify({ ...p, id: "wbc200_copy" })); };
  assert.deepEqual(core.normalizeProfile(old("en")).groups.map((g) => g.name), ["Total neutrophils", "Total lymphocytes", "Immature granulocytes (IG)"]);
  assert.deepEqual(core.normalizeProfile(old("et")).groups.map((g) => g.name), ["Neutrofiilid kokku", "Lümfotsüüdid kokku", "Ebaküpsed granulotsüüdid (IG)"]);
  const custom = core.normalizeProfile({ id: "mine", name: "Mine", cells: [{ id: "a", name: "A", key: "KeyA" }], undoKeys: ["Backspace"] });
  assert.deepEqual(custom.groups, []);
  const kept = core.normalizeProfile({ ...core.presetProfiles("en")[0], groups: [] });
  assert.deepEqual(kept.groups, [], "a user who removed all sum rows keeps none");
  const lost = old("en"); lost.cells = lost.cells.filter((c) => c.id !== "rl");
  assert.deepEqual(core.normalizeProfile(lost).groups.map((g) => g.id), ["neut_total", "ig"], "rows with missing cells are skipped");
});

test("sum row validation", () => {
  const p = wbc();
  p.groups.push({ id: "x", name: "", cells: [] }, { id: "y", name: "Bad", cells: ["nrbc"] });
  p.ratios.push({ id: "r", name: "R", num: "neut_total", den: "neut_total" });
  const errs = core.validateProfile(p).join("\n");
  assert.match(errs, /Every sum row needs a name/);
  assert.match(errs, /choose at least one cell type/);
  assert.match(errs, /Bad: only cell types counted in the total/);
  assert.match(errs, /R: choose two different sum rows/);
});

test("sum rows list their parts; duplicate profile names are told apart", () => {
  const et = core.presetProfiles("et")[1];
  const res = core.results(et, {});
  assert.deepEqual(res.groups.map((g) => g.parts.join(" + ")), ["S + K", "L + R", "P + Mü + Mt"]);
  const ps = [{ id: "a", name: "WBC" }, { id: "b", name: "WBC" }, { id: "c", name: "Other" }, { id: "d", name: "WBC" }];
  assert.deepEqual([...core.profileLabels(ps).values()], ["WBC", "WBC (2)", "Other", "WBC (3)"]);
  assert.equal(core.uniqueName("Other", ps), "Other (2)");
  assert.equal(core.uniqueName("New", ps), "New");
});

test("short key labels; older default short names switch over, typed ones stay", () => {
  const labels = (lang) => core.presetProfiles(lang)[0].cells.map((c) => c.abbr).join(" ");
  assert.equal(labels("et"), "S K L Mo E Ba Mt Mü P Bl R X N G");
  assert.equal(labels("en"), "S Bd L Mo E Ba Mt My P Bl R X N G");
  const old = core.normalizeProfile({
    id: "wbc200", name: "Leukogramm (200)", undoKeys: ["Backspace"],
    cells: [
      { id: "neut", name: "Segmenttuumne neutrofiil", abbr: "Seg", key: "Numpad7" },
      { id: "myelo", name: "Müelotsüüt", abbr: "Müelo", key: "Numpad2" },
      { id: "lymph", name: "Lümfotsüüt", abbr: "Lümf", key: "Numpad9" },
      { id: "c1", name: "My own", abbr: "Seg", key: "KeyQ" },
    ],
  });
  assert.deepEqual(old.cells.map((c) => c.abbr), ["S", "Mü", "Lümf", "Seg"]);
  assert.deepEqual(core.normalizeProfile(old).cells.map((c) => c.abbr), ["S", "Mü", "Lümf", "Seg"], "stable");
});

test("second key counts several at once; undo removes the same amount; sounds are not skipped", () => {
  const p = core.presetProfiles("en").find((x) => x.id === "retic1000");
  assert.deepEqual(core.validateProfile(p), []);
  assert.equal(p.measure, "rbc");
  assert.deepEqual(core.keyAction(p, "NumpadDecimal"), { cell: p.cells[0], step: 10 });
  let s = core.newSession(p);
  const press = (code) => { const r = core.handleKey(p, s, code, 1); s = r.session; return r.events.map((e) => e.type); };
  for (let i = 0; i < 9; i++) press("NumpadDecimal");          // 90
  for (let i = 0; i < 5; i++) press("Numpad0");                // 95
  assert.deepEqual(press("NumpadDecimal"), ["count", "milestone"], "95 → 105 crosses 100");
  assert.equal(core.totalOf(p, s.counts), 105);
  press("NumpadEnter");                                          // 1 reticulocyte
  press("Backspace");
  assert.equal(s.counts.retic, 0);
  press("Backspace");
  assert.equal(s.counts.rbc, 95, "undo removes the 10");
  for (let i = 0; i < 90; i++) press("NumpadDecimal");         // 995
  assert.deepEqual(press("NumpadDecimal"), ["count", "complete"], "995 → 1005 completes");
  assert.equal(core.totalOf(p, s.counts), 1005);
  assert.equal(press("Numpad0")[0], "rejected");
});

test("assigning a second key swaps like any other key", () => {
  const p = wbc();
  let r = core.assignKey(p, { cell: "neut", alt: true }, "KeyQ");
  assert.equal(r.profile.cells[0].altKey, "KeyQ");
  assert.equal(r.moved, null);
  r = core.assignKey(r.profile, { cell: "band" }, "KeyQ");
  assert.equal(r.profile.cells[1].key, "KeyQ");
  assert.equal(r.profile.cells[0].altKey, "Numpad8", "the second key took the other key");
  const dup = wbc(); dup.cells[0].altKey = dup.cells[1].key;
  assert.match(core.validateProfile(dup).join(), /assigned to both/);
});

test("absolute base: WBC, RBC (reticulocytes) or none", () => {
  const presets = core.presetProfiles("en");
  const retic = presets.find((x) => x.id === "retic1000");
  const counts = { rbc: 985, retic: 15 };
  const base = core.absoluteBase(retic, { rbc: 4.5 });
  assert.deepEqual([base.w, base.unit, base.decimals], [4500, "×10⁹/L", 0]);
  const res = core.results(retic, counts, base.w, base.decimals);
  assert.equal(res.rows.find((r) => r.id === "retic").pct, 1.5);
  assert.equal(res.rows.find((r) => r.id === "retic").absolute, 68);
  assert.equal(core.absoluteBase(presets.find((x) => x.id === "schisto1000"), { wbc: 5 }).w, null);
  assert.equal(core.absoluteBase(presets[0], { wbc: 7, unit: "/µL", decimals: 0 }).unit, "/µL");
  const csv = core.reportCsv([{ profile: retic, counts, finishedAt: 0, rbc: 4.5, morphology: [{ name: "Polychromasia", grade: "2+" }] }]).split("\r\n");
  assert.match(csv[2], /Reticulocyte,15,1\.5,,68,1000,1000,,,×10⁹\/L,no,cell,4\.5,$/);
  assert.match(csv[3], /Polychromasia,2\+,.*,morphology,4\.5,$/);
  assert.equal(core.presetProfiles("et").find((x) => x.id === "schisto1000").cells[1].name, "Skistotsüüt");
});

test("correcting a cell type removes one of it, however long ago it was counted", () => {
  const p = wbc();
  assert.deepEqual(p.correctKeys, ["NumpadEnter"]);
  assert.deepEqual(core.validateProfile(p), []);
  let s = core.newSession(p);
  const press = (code, n = 1) => { for (let i = 0; i < n; i++) s = core.handleKey(p, s, code, 1).session; };
  press("Numpad4"); press("Numpad7", 5);                       // monocyte, then 5 neutrophils
  let r = core.correctCell(p, s, "mono");
  assert.deepEqual(r.events, [{ type: "correct", cellId: "mono", n: 0, total: 5 }]);
  s = r.session;
  assert.equal(s.counts.mono, 0);
  assert.equal(s.log.length, 5, "only the monocyte entry left the log");
  press("Backspace");
  assert.equal(s.counts.neut, 4, "undo still takes the last press");
  assert.equal(core.correctCell(p, s, "mono").events[0].reason, "nothingToCorrect");
  // a correction below the limit reopens a finished count
  press("Numpad7", 96);
  assert.ok(s.finishedAt);
  s = core.correctCell(p, s, "neut").session;
  assert.equal(s.finishedAt, null);
  assert.equal(core.totalOf(p, s.counts), 99);
  press("Numpad9");
  assert.ok(s.finishedAt);
});

test("correcting a ×10 press takes back one of the ten", () => {
  const p = core.presetProfiles("en").find((x) => x.id === "retic1000");
  assert.deepEqual(p.correctKeys, ["NumpadDivide"]);
  let s = core.newSession(p);
  s = core.handleKey(p, s, "NumpadDecimal", 1).session;     // 10 red cells
  s = core.handleKey(p, s, "NumpadEnter", 1).session;       // 1 reticulocyte
  s = core.correctCell(p, s, "rbc").session;
  assert.equal(s.counts.rbc, 9);
  assert.deepEqual(s.log, [["rbc", 9], "retic"]);
  s = core.handleKey(p, s, "Backspace", 1).session;
  s = core.handleKey(p, s, "Backspace", 1).session;
  assert.equal(s.counts.rbc, 0, "undo removes the remaining nine at once");
});

test("Correct keys: defaults for older profiles, validation, swapping", () => {
  const old = (extra = {}) => { const p = JSON.parse(JSON.stringify(core.presetProfiles("et")[1])); delete p.correctKeys; return core.normalizeProfile({ ...p, ...extra }); };
  assert.deepEqual(old().correctKeys, ["NumpadEnter"]);
  const taken = old({ undoKeys: ["Backspace", "NumpadEnter"] });
  assert.deepEqual(taken.correctKeys, [], "not given when the key is already used");
  const custom = core.normalizeProfile({ id: "mine", name: "Mine", cells: [{ id: "a", name: "A", key: "KeyA" }], undoKeys: ["Backspace"] });
  assert.deepEqual(custom.correctKeys, []);
  const dup = wbc(); dup.correctKeys = ["Numpad7"];
  assert.match(core.validateProfile(dup).join(), /assigned to both/);
  const r = core.assignKey(wbc(), { correct: 0 }, "Numpad7");
  assert.deepEqual(r.profile.correctKeys, ["Numpad7"]);
  assert.equal(r.profile.cells[0].key, "NumpadEnter", "the cell took the old Correct key");
  assert.deepEqual(core.keyAction(r.profile, "NumpadEnter").cell.id, "neut");
});

test("comment is part of the copied text and the CSV", () => {
  const p = wbc();
  const res = core.results(p, { neut: 60, lymph: 40 });
  assert.match(core.reportText({ profileName: p.name, comment: "Hemolüüsitud proov" }, res), /\n\nComment: Hemolüüsitud proov$/);
  const csv = core.reportCsv([{ profile: p, counts: { neut: 60, lymph: 40 }, finishedAt: 0, comment: "Repeat, \"clumps\"" }]).split("\r\n");
  assert.ok(csv[1].endsWith(',"Repeat, ""clumps"""'));
});

test("NRBC correction in copied text and CSV only when the result says so", () => {
  const p = wbc();
  const counts = { neut: 60, lymph: 40, nrbc: 5 };
  const plain = core.reportCsv([{ profile: p, counts, finishedAt: 0, wbc: 10 }]).split("\r\n")[1].split(",");
  assert.equal(plain[11], "", "corrected_wbc empty by default");
  assert.equal(plain[10], "10", "the WBC is used as entered");
  const corrected = core.reportCsv([{ profile: p, counts, finishedAt: 0, wbc: 10, nrbcCorrection: true }]).split("\r\n")[1].split(",");
  assert.equal(corrected[11], "9.52");
  assert.doesNotMatch(core.reportText({ profileName: "x" }, core.results(p, counts, 10)), /corrected/);
});
