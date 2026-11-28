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
  assert.equal(res.correctedWbc, 9.52);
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
  assert.equal(csv.split("\r\n")[0].split(",").length, 13);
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
  assert.equal(toneName(0), "G4");
});
