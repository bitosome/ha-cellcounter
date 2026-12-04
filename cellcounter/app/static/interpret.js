// Training aid: what a finished differential may suggest. FOR TEACHING ONLY — it is never part
// of copied, exported or printed results and is not a diagnosis. Rules follow European practice:
// SI units (×10⁹/L), adult reference intervals from Dacie & Lewis Practical Haematology, and the
// thresholds of WHO 5th ed. (2022), ICC 2022, ELN 2022 (AML), ELN 2020 (CML), iwCLL 2018 and
// IMWG 2014. Cell types are recognised by the ids of the built-in profiles (neut, band, lymph,
// rl, mono, eos, baso, meta, myelo, pro, blast, nrbc, smudge, plasma, ery_early, ery_late, other).
import { fill, parseUnit, totalOf } from "./core.js";
import { recorded } from "./morphology.js";

/** Adult reference intervals: [absolute low, absolute high (×10⁹/L), percent low, percent high]. */
export const ADULT_REFERENCE = {
  neut: [2.0, 7.0, 40, 80],
  lymph: [1.0, 3.0, 20, 40],
  mono: [0.2, 1.0, 2, 10],
  eos: [0.02, 0.5, 1, 6],
  baso: [0, 0.1, 0, 2],
};

const LITRES = { L: 1, mL: 1e-3, "µL": 1e-6, "mm³": 1e-6 };

/** A WBC in any recognised unit as ×10⁹/L, or null (no WBC, or a custom unit). */
export function toGigaPerLitre(wbc, unit) {
  if (!Number.isFinite(wbc) || wbc <= 0) return null;
  const u = parseUnit(unit);
  if (!u) return null;
  return (wbc * 10 ** u.exp) / LITRES[u.per] / 1e9;
}

/** 95% Wilson interval (in %) for an observed percentage in n cells: the Rümke effect. */
export function confidence(pct, n) {
  if (!n) return [0, 100];
  const z = 1.96;
  const p = pct / 100;
  const d = 1 + (z * z) / n;
  const c = p + (z * z) / (2 * n);
  const h = z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n));
  return [Math.max(0, ((c - h) / d) * 100), Math.min(100, ((c + h) / d) * 100)];
}

const RANK = { urgent: 0, abnormal: 1, info: 2 };

/**
 * Findings for a finished count: { kind: "blood" | "marrow" | null, findings: [{ level, title,
 * text }], notes: [text] }. `tr(key, vars)` translates the English message keys (see i18n.js).
 */
export function interpret(profile, counts, wbc = null, unit = "×10⁹/L", tr = fill, { rbc = null, morph = null } = {}) {
  const total = totalOf(profile, counts);
  const has = (id) => profile.cells.some((c) => c.id === id);
  const n = (id) => (has(id) ? counts[id] || 0 : 0);
  const pct = (...ids) => (total ? (ids.reduce((s, id) => s + (profile.cells.some((c) => c.id === id && c.inTotal) ? n(id) : 0), 0) / total) * 100 : 0);
  const per100 = (id) => (total ? (n(id) / total) * 100 : 0);
  const f1 = (v) => v.toFixed(1);
  const marrow = has("ery_early") || has("ery_late") || profile.id.startsWith("marrow");
  const blood = !marrow && has("neut") && has("lymph");
  const seen = marrow ? [] : recorded(morph, tr); // red cell and platelet checklist (blood films only)
  const kind = marrow ? "marrow" : blood ? "blood" : has("schisto") ? "schisto" : has("retic") ? "retic" : seen.length ? "morphology" : null;
  const out = { kind, findings: [], notes: [], total };
  if (!out.kind || !total) return out;
  const add = (level, title, text) => out.findings.push({ level, title, text });
  const schistoMany = tr("ICSH: schistocytes at 1% or more, when they are the main red cell abnormality, support thrombotic microangiopathy in adults. Urgent: platelet count, LDH, haptoglobin, bilirubin, creatinine, coagulation screen and a direct antiglobulin test. If TTP is possible, send ADAMTS13 before plasma exchange and treat as an emergency.");
  const schistoFew = tr("Small numbers occur with prosthetic heart valves, renal disease, pre-eclampsia, burns and in newborns; under 0.5% can be seen in healthy adults. Repeat and review if thrombotic microangiopathy is suspected.");

  const blast = pct("blast");
  const pro = pct("pro");
  const ig = pct("pro", "myelo", "meta");
  const manyPromyelocytes = tr("If these are abnormal promyelocytes (heavy granulation, Auer rods, faggot cells, bilobed nuclei), suspect acute promyelocytic leukaemia (APL): a medical emergency because of bleeding from DIC. ELN: start ATRA on suspicion and confirm PML::RARA urgently.");
  const eosCauses = tr("Allergy and atopy (asthma, eczema), drugs, parasitic infection, skin disease; less often vasculitis, lymphoma or adrenal insufficiency.");

  if (out.kind === "blood") {
    const g = toGigaPerLitre(wbc, unit);
    const abs = (p) => (g * p) / 100;
    const shown = (p) => (g !== null ? `${abs(p).toFixed(2)} ×10⁹/L` : `${f1(p)}% · ${tr("relative")}`);
    const state = (p, [lo, hi, plo, phi]) => (g !== null ? (abs(p) > hi ? "high" : abs(p) < lo ? "low" : null) : (p > phi ? "high" : p < plo ? "low" : null));
    const neut = pct("neut", "band");
    const band = pct("band");
    const lymph = pct("lymph", "rl");
    const rl = pct("rl");
    const mono = pct("mono");
    const eos = pct("eos");
    const baso = pct("baso");
    const nrbc = per100("nrbc");
    const smudge = per100("smudge");

    if (blast >= 20) {
      add("urgent", tr("Blasts {pct}% (≥20%)", { pct: f1(blast) }), tr("Meets the blast threshold for acute leukaemia (WHO 2022 and ICC 2022: ≥20%; fewer with certain defining genetic abnormalities). Urgent: senior morphology review, flow cytometry, cytogenetics and molecular tests. Look for Auer rods and abnormal promyelocytes (APL)."));
    } else if (blast > 0) {
      add("urgent", tr("Blasts in peripheral blood ({pct}%)", { pct: f1(blast) }), tr("Blasts are not normally seen in adult blood. Consider acute leukaemia, MDS, a myeloproliferative neoplasm (CML, myelofibrosis), marrow infiltration, or regeneration and G-CSF effect. Needs prompt review by a haematologist and usually a bone marrow examination."));
    }
    if (pro >= 10) add("urgent", tr("Many promyelocytes ({pct}%)", { pct: f1(pro) }), manyPromyelocytes);
    const leukoerythroblastic = (ig > 0 || blast > 0) && nrbc > 0;
    if (leukoerythroblastic) {
      add("abnormal", tr("Leukoerythroblastic picture"), tr("Immature granulocytes together with nucleated red cells: marrow infiltration (metastatic carcinoma, lymphoma, leukaemia), primary myelofibrosis (look for teardrop cells), severe sepsis, haemolysis or hypoxia. A bone marrow examination is often needed."));
    }
    const cmlPattern = ig >= 10 && baso >= 2;
    if (cmlPattern) {
      add("abnormal", tr("Pattern compatible with CML"), tr("Marked left shift with basophilia (often with a myelocyte and neutrophil peak and eosinophilia) suggests chronic myeloid leukaemia. Confirm with BCR::ABL1 by FISH or RT-PCR (ELN 2020). Basophils ≥20% or blasts ≥20% indicate advanced disease."));
    } else if (ig >= 2 || band > 6) {
      add("abnormal", tr("Left shift (bands {band}%, immature granulocytes {ig}%)", { band: f1(band), ig: f1(ig) }), tr("Most often bacterial infection or inflammation (look for toxic granulation, Döhle bodies and vacuoles); also G-CSF, corticosteroids, pregnancy and marrow recovery. If marked or persistent, exclude a myeloproliferative neoplasm."));
    }
    const ns = state(neut, ADULT_REFERENCE.neut);
    if (ns === "high") add("abnormal", tr("Neutrophilia ({value})", { value: shown(neut) }), tr("Bacterial infection, inflammation, tissue damage, corticosteroids, stress, smoking, G-CSF. If persistent without a cause, consider a myeloproliferative neoplasm."));
    if (ns === "low") add("abnormal", tr("Neutropenia ({value})", { value: shown(neut) }), tr("Grades (×10⁹/L): under 1.5 mild, under 1.0 moderate, under 0.5 severe, where fever is an emergency. Causes: drugs (chemotherapy, antithyroid drugs, clozapine, metamizole), viral infection, autoimmune disease, B12 or folate deficiency, marrow failure or infiltration. Benign ethnic neutropenia (Duffy-null phenotype) is a normal variant."));
    const ls = state(lymph, ADULT_REFERENCE.lymph);
    if (ls === "high") add("abnormal", tr("Lymphocytosis ({value})", { value: shown(lymph) }), tr("Viral infection (with reactive lymphocytes: EBV, CMV), pertussis, stress, smoking. If persistent in an adult, exclude a lymphoproliferative disorder: CLL needs ≥5 ×10⁹/L clonal B lymphocytes (iwCLL 2018), confirmed by flow cytometry. Look for smudge cells."));
    if (ls === "low") add("abnormal", tr("Lymphopenia ({value})", { value: shown(lymph) }), tr("Acute illness, corticosteroids, chemotherapy or radiotherapy, HIV, autoimmune disease (SLE), immunodeficiency."));
    if (rl >= 10) add("abnormal", tr("Many reactive lymphocytes ({pct}%)", { pct: f1(rl) }), tr("Infectious mononucleosis picture: EBV (heterophile antibody test or EBV serology), CMV, acute HIV, toxoplasmosis, viral hepatitis, drug reactions. Reactive cells vary in appearance; a uniform population suggests lymphoma or leukaemia, so use flow cytometry if in doubt."));
    if (smudge >= 10) add("info", tr("Many smudge cells ({n} per 100 leukocytes)", { n: f1(smudge) }), tr("Typical of CLL (fragile lymphocytes), but not specific and partly a smear artefact. An albumin-treated smear gives an accurate differential; flow cytometry confirms CLL."));
    if (state(mono, ADULT_REFERENCE.mono) === "high") add("abnormal", tr("Monocytosis ({value})", { value: shown(mono) }), tr("Chronic infection (tuberculosis, endocarditis), inflammatory disease, recovery after neutropenia. Persistent monocytosis ≥0.5 ×10⁹/L with monocytes ≥10% of leukocytes is the starting criterion for CMML (WHO 2022): look for dysplasia and promonocytes."));
    if (g !== null && abs(eos) >= 1.5) {
      add("abnormal", tr("Hypereosinophilia ({value})", { value: shown(eos) }), tr("≥1.5 ×10⁹/L. If persistent, look for organ damage and a cause: parasites (Strongyloides), drugs (DRESS), allergy, vasculitis (EGPA), lymphoma. Exclude clonal disease (FIP1L1::PDGFRA and related rearrangements)."));
    } else if (state(eos, ADULT_REFERENCE.eos) === "high") {
      add("abnormal", tr("Eosinophilia ({value})", { value: shown(eos) }), eosCauses);
    }
    if (state(baso, ADULT_REFERENCE.baso) === "high") add("abnormal", tr("Basophilia ({value})", { value: shown(baso) }), tr("Uncommon as a reactive change (allergy, hypothyroidism, ulcerative colitis). Persistent basophilia suggests a myeloproliferative neoplasm, especially CML: test for BCR::ABL1."));
    if (nrbc > 0 && !leukoerythroblastic) add("abnormal", tr("Nucleated red cells ({n} per 100 leukocytes)", { n: f1(nrbc) }), tr("Abnormal in adults (normal in newborns): severe haemolysis or bleeding, hypoxia, sepsis, marrow infiltration, myelofibrosis, thalassaemia major, after splenectomy. Analysers and flow cytometry normally exclude NRBC from the WBC; check that yours does."));
    if (pct("other") > 0) add("info", tr("Unclassified cells ({pct}%)", { pct: f1(pct("other")) }), tr("Cells counted as “other” need morphological review, for example plasma cells, lymphoma cells or hairy cells."));
    if (!out.findings.length) add("info", tr("No abnormality by these rules"), tr("The differential is within typical adult reference intervals. A normal differential does not exclude disease."));

    out.notes.push(tr("Adult reference intervals used (×10⁹/L): neutrophils 2.0–7.0, lymphocytes 1.0–3.0, monocytes 0.2–1.0, eosinophils 0.02–0.5, basophils up to 0.1 (Dacie & Lewis). Children, pregnancy and your own laboratory's intervals differ."));
    if (g === null) out.notes.push(tr("No WBC in a recognised unit: only percentages were assessed. Relative changes can mislead; enter the WBC to assess absolute counts."));
  } else if (out.kind === "marrow") {
    const plasma = pct("plasma");
    const erythroid = pct("ery_early", "ery_late");
    const myeloid = pct("blast", "pro", "myelo", "meta", "neut", "eos", "baso");
    const lymph = pct("lymph");
    const eos = pct("eos");

    if (blast >= 20) {
      add("urgent", tr("Blasts {pct}% (≥20%)", { pct: f1(blast) }), tr("Meets the marrow threshold for acute leukaemia (WHO 2022 and ICC 2022; AML with defining genetic abnormalities can be diagnosed with fewer). Lineage by flow cytometry; cytogenetics and molecular genetics for classification and risk (ELN 2022). Promonocytes and, in APL, abnormal promyelocytes count as blast equivalents."));
    } else if (blast >= 10) {
      add("urgent", tr("Blasts {pct}% (10–19%)", { pct: f1(blast) }), tr("MDS with increased blasts 2 (WHO 2022) or MDS/AML (ICC 2022). Exclude regenerating marrow and growth-factor effect; genetic testing is essential."));
    } else if (blast >= 5) {
      add("abnormal", tr("Blasts {pct}% (5–9%)", { pct: f1(blast) }), tr("Increased. MDS with increased blasts 1 (WHO 2022) if dysplasia or a clonal marker is present; also regenerating marrow, G-CSF, or residual leukaemia after treatment."));
    }
    if (pro >= 20) add("urgent", tr("Many promyelocytes ({pct}%)", { pct: f1(pro) }), manyPromyelocytes);
    if (plasma >= 10) {
      add("abnormal", tr("Plasma cells {pct}% (≥10%)", { pct: f1(plasma) }), tr("Meets the marrow criterion for multiple myeloma if the plasma cells are clonal (IMWG 2014: ≥10% clonal plasma cells plus a myeloma-defining event such as CRAB features; ≥60% is itself myeloma-defining). Smouldering myeloma has 10–59% without such events. Confirm clonality (kappa/lambda) by flow cytometry or immunohistochemistry; the trephine biopsy may show more."));
    } else if (plasma >= 5) {
      add("abnormal", tr("Plasma cells increased ({pct}%)", { pct: f1(plasma) }), tr("Reactive plasmacytosis (infection, autoimmune or liver disease) or a plasma cell neoplasm: with an M-protein and under 10% clonal plasma cells this fits MGUS (IMWG). Check serum protein electrophoresis and free light chains."));
    }
    if (erythroid >= 50) {
      add("abnormal", tr("Erythroid precursors {pct}% (≥50%)", { pct: f1(erythroid) }), tr("Marked erythroid hyperplasia: megaloblastic anaemia, haemolysis, MDS. Acute erythroid leukaemia (WHO 2022) usually has ≥80% erythroid cells with ≥30% proerythroblasts. Blasts are counted as a percentage of all nucleated cells."));
    } else if (erythroid > 0) {
      const ratio = myeloid / erythroid;
      if (ratio > 4) add("abnormal", tr("M:E ratio high ({ratio} : 1)", { ratio: f1(ratio) }), tr("The typical adult range is about 2:1 to 4:1. Granulocytic hyperplasia (infection, inflammation, G-CSF, CML) or reduced erythropoiesis (pure red cell aplasia, chronic kidney disease, after chemotherapy)."));
      if (ratio < 2) add("abnormal", tr("M:E ratio low ({ratio} : 1)", { ratio: f1(ratio) }), tr("The typical adult range is about 2:1 to 4:1. Erythroid hyperplasia (haemolysis, blood loss, megaloblastic anaemia from B12 or folate deficiency, MDS, erythropoietin) or reduced granulopoiesis (for example drug-induced agranulocytosis)."));
    }
    if (lymph > 25) add("abnormal", tr("Lymphocytes increased ({pct}%)", { pct: f1(lymph) }), tr("Adult marrow usually has under 20%. Consider infiltration by lymphoma or CLL (flow cytometry, trephine biopsy), reactive lymphocytosis, or dilution with peripheral blood. Children normally have more."));
    if (eos > 6) add("info", tr("Marrow eosinophilia ({pct}%)", { pct: f1(eos) }), eosCauses);
    if (!out.findings.length) add("info", tr("No abnormality by these rules"), tr("Blasts under 5%, plasma cells under 5% and an M:E ratio in the typical range. Cellularity, megakaryocytes, dysplasia and iron stores must be assessed on the slides."));
  }

  if (out.kind === "schisto") {
    const sc = pct("schisto");
    if (sc >= 1) add("urgent", tr("Schistocytes {pct}% (≥1%)", { pct: f1(sc) }), schistoMany);
    else if (sc > 0) add("info", tr("Schistocytes present ({pct}%, under 1%)", { pct: f1(sc) }), schistoFew);
    else add("info", tr("No schistocytes in {n} red cells", { n: total }), tr("This makes an active thrombotic microangiopathy less likely but does not exclude it. Repeat if clinical suspicion remains."));
  }
  if (out.kind === "retic") {
    const rt = pct("retic");
    const absolute = Number.isFinite(rbc) && rbc > 0 ? rbc * 10 * rt : null; // ×10⁹/L
    const value = absolute !== null ? `${absolute.toFixed(0)} ×10⁹/L · ${f1(rt)}%` : `${f1(rt)}%`;
    const high = absolute !== null ? absolute > 100 : rt > 2.5;
    const low = absolute !== null ? absolute < 50 : rt < 0.5;
    if (high) add("abnormal", tr("Reticulocytosis ({value})", { value }), tr("The marrow is responding: haemolysis, recent bleeding, treatment of iron, B12 or folate deficiency, recovery after chemotherapy. Check haemoglobin, bilirubin, LDH, haptoglobin and the direct antiglobulin test."));
    else if (low) add("abnormal", tr("Low reticulocytes ({value})", { value }), tr("With anaemia this means too little red cell production: iron, B12 or folate deficiency, anaemia of chronic disease or kidney disease, marrow failure (aplastic anaemia, pure red cell aplasia, parvovirus B19), chemotherapy. Always read the result together with the haemoglobin."));
    else add("info", tr("Reticulocytes within the reference interval ({value})", { value }), tr("Adult interval 0.5–2.5%, about 50–100 ×10⁹/L (Dacie & Lewis). In an anaemic patient a normal count is an inadequate response."));
    if (absolute === null) out.notes.push(tr("No RBC count entered: only the percentage was assessed. The absolute reticulocyte count (RBC × %) is preferred."));
  }

  if (seen.length) {
    const got = (...ids) => seen.filter((r) => ids.includes(r.id));
    const label = (items) => items.map((r) => r.label).join(", ");
    const rule = (level, ids, text) => { const items = got(...ids); if (items.length) add(level, label(items), text); };
    const schisto = got("schisto")[0];
    const lowPlatelets = seen.some((r) => r.id === "plt_est" && (morph || {}).plt_est === "decreased");
    const clumps = got("plt_clumps", "plt_satell").length > 0;
    if (schisto && lowPlatelets) add("urgent", tr("Schistocytes with a low platelet estimate"), tr("This combination means thrombotic microangiopathy (TTP, HUS) or DIC until proven otherwise: urgent clinical review."));
    if (schisto) add(schisto.grade === "1+" ? "info" : "urgent", schisto.label, schisto.grade === "1+" ? schistoFew : schistoMany);
    rule("abnormal", ["sickle"], tr("Sickle cell disease (HbSS, HbSC, HbS/β-thalassaemia): confirm with haemoglobin analysis (HPLC or electrophoresis). Sickle cells are not seen in sickle cell trait."));
    rule("abnormal", ["sphero"], tr("Hereditary spherocytosis or autoimmune haemolytic anaemia (the direct antiglobulin test separates them); also burns, ABO-incompatible transfusion and Clostridium sepsis. Look for polychromasia."));
    rule("abnormal", ["bite", "contracted"], tr("Oxidative haemolysis: G6PD deficiency (test after the acute episode), oxidant drugs such as dapsone, unstable haemoglobins. A Heinz body preparation can help."));
    rule("abnormal", ["teardrop"], tr("Primary myelofibrosis and other marrow infiltration (look for a leukoerythroblastic picture), thalassaemia, megaloblastic anaemia."));
    rule("abnormal", ["target"], tr("Liver disease (obstructive jaundice), thalassaemia, haemoglobin C or E, iron deficiency, hyposplenism."));
    rule("abnormal", ["ellipto"], tr("Hereditary elliptocytosis when numerous; pencil cells in iron deficiency; also thalassaemia and megaloblastic anaemia."));
    rule("abnormal", ["acantho"], tr("Severe liver disease (spur cell anaemia), hyposplenism, abetalipoproteinaemia, neuroacanthocytosis, McLeod phenotype."));
    rule("info", ["echino"], tr("Often a storage or drying artefact: check a fresh film. True causes: uraemia, pyruvate kinase deficiency, liver disease."));
    rule("info", ["stomato"], tr("Alcohol and liver disease, hereditary stomatocytosis; a few can be an artefact."));
    rule("abnormal", ["micro", "hypo"], tr("Iron deficiency (check ferritin), thalassaemia trait (red cell count, HbA2), anaemia of chronic disease, sideroblastic anaemia, lead poisoning."));
    rule("abnormal", ["macro", "ovalmacro"], tr("B12 or folate deficiency (oval macrocytes, hypersegmented neutrophils), alcohol, liver disease, hypothyroidism, MDS, drugs such as hydroxycarbamide and methotrexate, reticulocytosis."));
    rule("info", ["aniso"], tr("Non-specific variation in red cell size (raised RDW): iron, B12 or folate deficiency, recent transfusion, MDS."));
    rule("abnormal", ["poly"], tr("Raised reticulocytes: haemolysis, bleeding or marrow recovery. A reticulocyte count measures it."));
    rule("abnormal", ["stippling"], tr("Coarse stippling: lead poisoning, thalassaemia, MDS, pyrimidine 5′-nucleotidase deficiency, megaloblastic anaemia."));
    rule("abnormal", ["hj", "pappen"], tr("Absent or poorly functioning spleen (splenectomy, coeliac disease, sickle cell disease); also megaloblastic and sideroblastic anaemia."));
    rule("abnormal", ["rouleaux"], tr("Raised plasma proteins: myeloma and other paraproteins (serum protein electrophoresis), chronic inflammation, raised fibrinogen. Assess in the thin part of the film."));
    rule("abnormal", ["agglut"], tr("Cold agglutinins (Mycoplasma, EBV, lymphoma): warm the sample to 37 °C and repeat. The analyser's MCV and MCHC are unreliable."));
    rule("abnormal", ["plt_clumps", "plt_satell"], tr("The analyser's platelet count is falsely low (pseudothrombocytopenia), usually EDTA-dependent and harmless. Check the film edges and tail, and repeat with a citrate or fresh sample before a low count is reported."));
    rule("abnormal", ["plt_giant"], tr("Increased platelet turnover (immune thrombocytopenia), myeloproliferative neoplasms and MDS, or inherited macrothrombocytopenia (MYH9-related disease with Döhle-like inclusions, Bernard–Soulier syndrome). Analysers can undercount giant platelets."));
    rule("info", ["plt_hypogran"], tr("Seen in MDS and grey platelet syndrome; can also be an artefact of platelet activation in the tube."));
    const estimate = (morph || {}).plt_est;
    if (estimate === "decreased" && !clumps) add("abnormal", tr("Platelet estimate decreased"), tr("First exclude clumps and a clotted sample. Then consider immune thrombocytopenia, drugs (including heparin), infection, DIC and thrombotic microangiopathy, liver disease and hypersplenism, marrow failure or infiltration."));
    if (estimate === "increased") add("abnormal", tr("Platelet estimate increased"), tr("Usually reactive: iron deficiency, infection, inflammation, bleeding, after splenectomy. If persistent without a cause, consider a myeloproliferative neoplasm (JAK2, CALR, MPL)."));
    out.notes.push(tr("Morphology is taken from the checklist as recorded (ICSH 2015 grading); the percentages behind the grades are estimates."));
    // The "no abnormality" line no longer applies once morphology findings were added.
    if (out.findings.length > 1) out.findings = out.findings.filter((f) => f.title !== tr("No abnormality by these rules"));
  }

  const [lo, hi] = confidence(5, total);
  out.notes.push(tr("Precision: with {n} cells counted, a cell type found at 5% has a 95% range of about {lo}–{hi}% (Rümke). Count more cells when a result is close to a decision limit.", { n: total, lo: f1(lo), hi: f1(hi) }));
  out.findings.sort((a, b) => RANK[a.level] - RANK[b.level]);
  return out;
}
