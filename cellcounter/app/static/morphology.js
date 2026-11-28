// Red cell and platelet morphology checklist, recorded after a count.
// Grading follows the ICSH recommendations for the standardization of nomenclature and grading
// of peripheral blood cell morphological features (Palmer et al., Int J Lab Hematol 2015):
// most features are graded 2+ (moderate) or 3+ (many) by the percentage of cells affected;
// schistocytes are also graded 1+; some features are only reported as present.
import { fill } from "./core.js";

/** scale: "g23" (2+/3+), "g123" (1+/2+/3+), "present", "estimate" (decreased/normal/increased). */
export const FINDINGS = [
  // red cells — size and colour
  { id: "aniso", group: "rbc", name: "Anisocytosis", scale: "g23", hint: "2+: 11–20% · 3+: >20%" },
  { id: "micro", group: "rbc", name: "Microcytes", scale: "g23", hint: "2+: 11–20% · 3+: >20%" },
  { id: "macro", group: "rbc", name: "Macrocytes", scale: "g23", hint: "2+: 11–20% · 3+: >20%" },
  { id: "ovalmacro", group: "rbc", name: "Oval macrocytes", scale: "g23", hint: "2+: 2–5% · 3+: >5%" },
  { id: "hypo", group: "rbc", name: "Hypochromic cells", scale: "g23", hint: "2+: 11–20% · 3+: >20%" },
  { id: "poly", group: "rbc", name: "Polychromasia", scale: "g23", hint: "2+: 5–20% · 3+: >20%" },
  // red cells — shape
  { id: "schisto", group: "rbc", name: "Schistocytes", scale: "g123", hint: "1+: <1% · 2+: 1–2% · 3+: >2%" },
  { id: "sphero", group: "rbc", name: "Spherocytes", scale: "g23", hint: "2+: 5–20% · 3+: >20%" },
  { id: "target", group: "rbc", name: "Target cells", scale: "g23", hint: "2+: 5–20% · 3+: >20%" },
  { id: "teardrop", group: "rbc", name: "Teardrop cells", scale: "g23", hint: "2+: 5–20% · 3+: >20%" },
  { id: "ellipto", group: "rbc", name: "Elliptocytes / ovalocytes", scale: "g23", hint: "2+: 5–20% · 3+: >20%" },
  { id: "sickle", group: "rbc", name: "Sickle cells", scale: "g23", hint: "2+: 1–2% · 3+: >2%" },
  { id: "acantho", group: "rbc", name: "Acanthocytes", scale: "g23", hint: "2+: 5–20% · 3+: >20%" },
  { id: "echino", group: "rbc", name: "Echinocytes", scale: "g23", hint: "2+: 5–20% · 3+: >20%" },
  { id: "stomato", group: "rbc", name: "Stomatocytes", scale: "g23", hint: "2+: 5–20% · 3+: >20%" },
  { id: "bite", group: "rbc", name: "Bite / blister cells", scale: "g23", hint: "2+: 1–2% · 3+: >2%" },
  { id: "contracted", group: "rbc", name: "Irregularly contracted cells", scale: "g23", hint: "2+: 1–2% · 3+: >2%" },
  // red cells — inclusions and arrangement
  { id: "stippling", group: "rbc", name: "Basophilic stippling", scale: "g23", hint: "2+: 5–20% · 3+: >20%" },
  { id: "hj", group: "rbc", name: "Howell–Jolly bodies", scale: "g23", hint: "2+: 2–3% · 3+: >3%" },
  { id: "pappen", group: "rbc", name: "Pappenheimer bodies", scale: "g23", hint: "2+: 2–3% · 3+: >3%" },
  { id: "rouleaux", group: "rbc", name: "Rouleaux", scale: "present" },
  { id: "agglut", group: "rbc", name: "Agglutination", scale: "present" },
  // platelets
  { id: "plt_est", group: "plt", name: "Platelet estimate", scale: "estimate" },
  { id: "plt_clumps", group: "plt", name: "Platelet clumps", scale: "present" },
  { id: "plt_giant", group: "plt", name: "Giant platelets", scale: "g23", hint: "2+: 11–20% · 3+: >20%" },
  { id: "plt_satell", group: "plt", name: "Platelet satellitism", scale: "present" },
  { id: "plt_hypogran", group: "plt", name: "Hypogranular platelets", scale: "present" },
];

export const GROUPS = [["rbc", "Red cells"], ["plt", "Platelets"]];

const STEPS = {
  g23: [null, "2+", "3+"],
  g123: [null, "1+", "2+", "3+"],
  present: [null, "present"],
  estimate: [null, "decreased", "normal", "increased"],
};

const BY_ID = new Map(FINDINGS.map((f) => [f.id, f]));

export const gradesOf = (finding) => STEPS[finding.scale];

/** The next value when a finding is clicked: none → 2+ → 3+ → none (and so on per scale). */
export function nextGrade(id, current) {
  const f = BY_ID.get(id);
  if (!f) return null;
  const steps = STEPS[f.scale];
  const i = steps.indexOf(current ?? null);
  return steps[(i + 1) % steps.length];
}

/** Keep only known findings with a valid grade (for stored or imported data). */
export function cleanMorph(raw) {
  const out = {};
  if (!raw || typeof raw !== "object") return out;
  for (const [id, grade] of Object.entries(raw)) {
    const f = BY_ID.get(id);
    if (f && grade && STEPS[f.scale].includes(grade)) out[id] = grade;
  }
  return out;
}

/** Recorded findings in checklist order: [{ id, group, name, grade, label }] with translated text. */
export function recorded(morph, tr = fill) {
  const m = cleanMorph(morph);
  return FINDINGS.filter((f) => m[f.id]).map((f) => {
    const grade = /^\d\+$/.test(m[f.id]) ? m[f.id] : tr(m[f.id]);
    return { id: f.id, group: f.group, name: tr(f.name), grade, label: `${tr(f.name)} ${grade}` };
  });
}

/** Lines for the copied report: "Red cells: anisocytosis 2+, target cells 3+" per group. */
export function morphologyLines(morph, tr = fill) {
  const rec = recorded(morph, tr);
  return GROUPS.map(([g, title]) => {
    const items = rec.filter((r) => r.group === g);
    return items.length ? `${tr(title)}: ${items.map((r) => r.label).join(", ")}` : null;
  }).filter(Boolean);
}
