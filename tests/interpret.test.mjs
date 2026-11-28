import test from "node:test";
import assert from "node:assert/strict";
import * as core from "../cellcounter/app/static/core.js";
import { interpret, toGigaPerLitre, confidence } from "../cellcounter/app/static/interpret.js";

const wbcProfile = () => core.presetProfiles("en")[0];
const marrowProfile = () => core.presetProfiles("en").find((p) => p.id === "marrow500");
const titles = (r) => r.findings.map((f) => f.title);
const has = (r, re) => titles(r).some((t) => re.test(t));

test("units convert to ×10⁹/L; custom units do not", () => {
  assert.equal(toGigaPerLitre(7.3, "×10⁹/L"), 7.3);
  assert.ok(Math.abs(toGigaPerLitre(7.3, "×10³/µL") - 7.3) < 1e-9);
  assert.ok(Math.abs(toGigaPerLitre(7300, "/µL") - 7.3) < 1e-9);
  assert.ok(Math.abs(toGigaPerLitre(7300, "×10⁶/L") - 7.3) < 1e-9);
  assert.ok(Math.abs(toGigaPerLitre(7.3, "×10⁶/mL") - 7.3) < 1e-9);
  assert.equal(toGigaPerLitre(7.3, "cells per field"), null);
  assert.equal(toGigaPerLitre(null, "×10⁹/L"), null);
});

test("Rümke: 5% of 100 cells is roughly 2–11%, narrower with 500", () => {
  const [lo, hi] = confidence(5, 100);
  assert.ok(lo > 1.5 && lo < 3 && hi > 10 && hi < 12.5);
  const [lo5, hi5] = confidence(5, 500);
  assert.ok(hi5 - lo5 < hi - lo);
});

test("normal blood differential: no abnormality, with reference and precision notes", () => {
  const r = interpret(wbcProfile(), { neut: 58, band: 2, lymph: 30, mono: 6, eos: 3, baso: 1 }, 6.5, "×10⁹/L");
  assert.equal(r.kind, "blood");
  assert.deepEqual(titles(r), ["No abnormality by these rules"]);
  assert.equal(r.notes.length, 2);
  assert.match(r.notes.at(-1), /with 100 cells counted/);
});

test("blood: blasts are urgent, at any percentage", () => {
  const acute = interpret(wbcProfile(), { blast: 30, neut: 40, lymph: 30 });
  assert.equal(acute.findings[0].level, "urgent");
  assert.match(acute.findings[0].title, /Blasts 30\.0% \(≥20%\)/);
  const few = interpret(wbcProfile(), { blast: 2, neut: 60, lymph: 30, mono: 8 });
  assert.equal(few.findings[0].level, "urgent");
  assert.match(few.findings[0].title, /Blasts in peripheral blood \(2\.0%\)/);
});

test("blood: left shift, CML pattern, leukoerythroblastic picture, APL warning", () => {
  const shift = interpret(wbcProfile(), { neut: 60, band: 10, meta: 3, lymph: 20, mono: 7 }, 15);
  assert.ok(has(shift, /^Left shift \(bands 10\.0%, immature granulocytes 3\.0%\)/));
  assert.ok(has(shift, /^Neutrophilia \(10\.50 ×10⁹\/L\)/));
  const cml = interpret(wbcProfile(), { neut: 50, band: 8, meta: 8, myelo: 12, pro: 2, baso: 5, eos: 4, lymph: 8, mono: 3 }, 80);
  assert.ok(has(cml, /compatible with CML/));
  assert.ok(!has(cml, /^Left shift/), "CML pattern replaces the plain left-shift finding");
  const leb = interpret(wbcProfile(), { neut: 70, myelo: 3, lymph: 20, mono: 7, nrbc: 4 });
  assert.ok(has(leb, /Leukoerythroblastic/));
  assert.ok(!has(leb, /^Nucleated red cells/));
  const apl = interpret(wbcProfile(), { pro: 40, blast: 10, neut: 20, lymph: 30 });
  assert.ok(has(apl, /Many promyelocytes \(40\.0%\)/));
  assert.match(apl.findings.find((f) => /promyelocytes/.test(f.title)).text, /ATRA/);
});

test("blood: absolute counts decide when a WBC is given, percentages otherwise", () => {
  const counts = { neut: 30, lymph: 60, mono: 6, eos: 3, baso: 1 };
  const lowWbc = interpret(wbcProfile(), counts, 4.0);          // lymph 2.4: normal; neut 1.2: low
  assert.ok(!has(lowWbc, /Lymphocytosis/));
  assert.ok(has(lowWbc, /^Neutropenia \(1\.20 ×10⁹\/L\)/));
  const highWbc = interpret(wbcProfile(), counts, 20000, "/µL"); // lymph 12.0, neut 6.0
  assert.ok(has(highWbc, /^Lymphocytosis \(12\.00 ×10⁹\/L\)/));
  assert.ok(!has(highWbc, /Neutropenia/));
  const noWbc = interpret(wbcProfile(), counts);
  assert.ok(has(noWbc, /^Lymphocytosis \(60\.0% · relative\)/));
  assert.ok(noWbc.notes.some((x) => /only percentages/.test(x)));
});

test("blood: eosinophils, basophils, monocytes, reactive lymphocytes, NRBC, smudge cells", () => {
  const r = interpret(wbcProfile(), { neut: 40, lymph: 20, rl: 12, mono: 12, eos: 13, baso: 3, nrbc: 2, smudge: 15 }, 12);
  assert.ok(has(r, /^Hypereosinophilia \(1\.56/));
  assert.ok(has(r, /^Basophilia/));
  assert.ok(has(r, /^Monocytosis \(1\.44/));
  assert.ok(has(r, /^Many reactive lymphocytes \(12\.0%\)/));
  assert.ok(has(r, /^Nucleated red cells \(2\.0 per 100/));
  assert.ok(has(r, /^Many smudge cells \(15\.0 per 100/));
  const mild = interpret(wbcProfile(), { neut: 55, lymph: 30, mono: 5, eos: 9, baso: 1 }, 8);
  assert.ok(has(mild, /^Eosinophilia \(0\.72/));
});

test("marrow: blast bands, plasma cells, M:E ratio, erythroid predominance", () => {
  const base = { pro: 15, myelo: 60, meta: 70, neut: 150, eos: 15, baso: 2, mono: 10, lymph: 60, plasma: 8, ery_early: 25, ery_late: 85 };
  const normal = interpret(marrowProfile(), { ...base, blast: 0 });
  assert.equal(normal.kind, "marrow");
  assert.deepEqual(titles(normal), ["No abnormality by these rules"]);
  const ib1 = interpret(marrowProfile(), { ...base, blast: 35, neut: 115 });
  assert.ok(has(ib1, /^Blasts 7\.0% \(5–9%\)/));
  const ib2 = interpret(marrowProfile(), { ...base, blast: 60, neut: 90 });
  assert.ok(has(ib2, /^Blasts 12\.0% \(10–19%\)/));
  assert.equal(ib2.findings[0].level, "urgent");
  const aml = interpret(marrowProfile(), { ...base, blast: 120, neut: 30 });
  assert.ok(has(aml, /^Blasts 24\.0% \(≥20%\)/));
  const myeloma = interpret(marrowProfile(), { ...base, plasma: 60, lymph: 8 });
  assert.ok(has(myeloma, /^Plasma cells 12\.0% \(≥10%\)/));
  const reactive = interpret(marrowProfile(), { ...base, plasma: 30, lymph: 38 });
  assert.ok(has(reactive, /^Plasma cells increased \(6\.0%\)/));
  const lowME = interpret(marrowProfile(), { ...base, neut: 60, ery_late: 175 });
  assert.ok(has(lowME, /^M:E ratio low/));
  const highME = interpret(marrowProfile(), { ...base, neut: 215, ery_early: 5, ery_late: 40 });
  assert.ok(has(highME, /^M:E ratio high/));
  const ery = interpret(marrowProfile(), { blast: 5, neut: 100, lymph: 45, ery_early: 100, ery_late: 250 });
  assert.ok(has(ery, /^Erythroid precursors 70\.0% \(≥50%\)/));
});

test("profiles without the built-in cell types get no interpretation; texts are translatable", () => {
  const custom = core.normalizeProfile({ id: "mine", name: "Mine", cells: [{ id: "a", name: "A", key: "KeyA" }], undoKeys: ["Backspace"] });
  assert.equal(interpret(custom, { a: 10 }).kind, null);
  const r = interpret(wbcProfile(), { blast: 30, neut: 70 }, null, "×10⁹/L", (k, v) => `«${core.fill(k, v)}»`);
  assert.ok(r.findings.every((f) => f.title.startsWith("«") && f.text.startsWith("«")));
});

test("schistocyte and reticulocyte counts are interpreted", () => {
  const presets = core.presetProfiles("en");
  const sch = presets.find((p) => p.id === "schisto1000");
  assert.match(interpret(sch, { rbc: 985, schisto: 15 }).findings[0].title, /^Schistocytes 1\.5% \(≥1%\)/);
  assert.equal(interpret(sch, { rbc: 985, schisto: 15 }).findings[0].level, "urgent");
  assert.match(interpret(sch, { rbc: 996, schisto: 4 }).findings[0].title, /under 1%/);
  assert.match(interpret(sch, { rbc: 1000, schisto: 0 }).findings[0].title, /^No schistocytes in 1000 red cells/);
  const ret = presets.find((p) => p.id === "retic1000");
  const high = interpret(ret, { rbc: 950, retic: 50 }, null, "", undefined, { rbc: 3.0 });
  assert.match(high.findings[0].title, /^Reticulocytosis \(150 ×10⁹\/L · 5\.0%\)/);
  const low = interpret(ret, { rbc: 998, retic: 2 });
  assert.match(low.findings[0].title, /^Low reticulocytes \(0\.2%\)/);
  assert.ok(low.notes.some((n) => /No RBC count/.test(n)));
  const normal = interpret(ret, { rbc: 985, retic: 15 }, null, "", undefined, { rbc: 4.5 });
  assert.match(normal.findings[0].title, /within the reference interval \(68 ×10⁹\/L · 1\.5%\)/);
});

test("morphology checklist feeds the interpretation", () => {
  const normalCounts = { neut: 58, band: 2, lymph: 30, mono: 6, eos: 3, baso: 1 };
  const tma = interpret(wbcProfile(), normalCounts, 6.5, "×10⁹/L", undefined, { morph: { schisto: "2+", plt_est: "decreased", poly: "2+" } });
  assert.equal(tma.findings[0].level, "urgent");
  assert.ok(has(tma, /^Schistocytes with a low platelet estimate/));
  assert.ok(has(tma, /^Schistocytes 2\+/));
  assert.ok(has(tma, /^Polychromasia 2\+/));
  assert.ok(has(tma, /^Platelet estimate decreased/));
  assert.ok(!has(tma, /No abnormality/));
  const pseudo = interpret(wbcProfile(), normalCounts, 6.5, "×10⁹/L", undefined, { morph: { plt_clumps: "present", plt_est: "decreased", plt_giant: "3+" } });
  assert.ok(has(pseudo, /^Platelet clumps present/));
  assert.ok(has(pseudo, /^Giant platelets 3\+/));
  assert.ok(!has(pseudo, /^Platelet estimate decreased/), "clumps explain the low estimate");
  const iron = interpret(wbcProfile(), normalCounts, 6.5, "×10⁹/L", undefined, { morph: { micro: "3+", hypo: "2+", ellipto: "2+" } });
  assert.ok(has(iron, /^Microcytes 3\+, Hypochromic cells 2\+/));
  const marrow = interpret(marrowProfile(), { blast: 0, pro: 15, myelo: 60, meta: 70, neut: 150, eos: 15, baso: 2, mono: 10, lymph: 60, plasma: 8, ery_early: 25, ery_late: 85 }, null, "", undefined, { morph: { schisto: "3+" } });
  assert.deepEqual(titles(marrow), ["No abnormality by these rules"], "the checklist is for blood films");
});
