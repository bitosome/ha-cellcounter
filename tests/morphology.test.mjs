import test from "node:test";
import assert from "node:assert/strict";
import { FINDINGS, nextGrade, cleanMorph, recorded, morphologyLines } from "../cellcounter/app/static/morphology.js";

test("clicking a finding cycles through its grades", () => {
  assert.equal(nextGrade("target", null), "2+");
  assert.equal(nextGrade("target", "2+"), "3+");
  assert.equal(nextGrade("target", "3+"), null);
  assert.deepEqual(["1+", "2+", "3+", null], [null, "1+", "2+", "3+"].map((g) => nextGrade("schisto", g)));
  assert.equal(nextGrade("plt_clumps", null), "present");
  assert.equal(nextGrade("plt_clumps", "present"), null);
  assert.deepEqual(["decreased", "normal", "increased", null], [null, "decreased", "normal", "increased"].map((g) => nextGrade("plt_est", g)));
  assert.equal(nextGrade("nope", null), null);
});

test("stored morphology is cleaned; report lines are grouped", () => {
  assert.deepEqual(cleanMorph({ target: "3+", schisto: "9+", bogus: "2+", plt_clumps: "present", aniso: null }), { target: "3+", plt_clumps: "present" });
  const m = { plt_giant: "2+", target: "3+", aniso: "2+", plt_clumps: "present", plt_est: "decreased" };
  assert.deepEqual(morphologyLines(m), [
    "Red cells: Anisocytosis 2+, Target cells 3+",
    "Platelets: Platelet estimate decreased, Platelet clumps present, Giant platelets 2+",
  ]);
  assert.deepEqual(recorded(m, (k) => `«${k}»`).map((r) => r.label).slice(0, 2), ["«Anisocytosis» 2+", "«Target cells» 3+"]);
  assert.deepEqual(morphologyLines({}), []);
  assert.equal(new Set(FINDINGS.map((f) => f.id)).size, FINDINGS.length);
  assert.ok(FINDINGS.some((f) => f.id === "plt_clumps") && FINDINGS.some((f) => f.id === "plt_giant"));
});
