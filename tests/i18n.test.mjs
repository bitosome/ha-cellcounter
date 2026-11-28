import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { t, setLang, detectLang, _dictionaries } from "../cellcounter/app/static/i18n.js";
import { SOUND_LABELS } from "../cellcounter/app/static/audio.js";
import { FINDINGS, GROUPS } from "../cellcounter/app/static/morphology.js";

const app = readFileSync(new URL("../cellcounter/app/static/app.js", import.meta.url), "utf8");
const core = readFileSync(new URL("../cellcounter/app/static/core.js", import.meta.url), "utf8");
const rules = readFileSync(new URL("../cellcounter/app/static/interpret.js", import.meta.url), "utf8");
const unescape = (s) => s.replace(/\\"/g, '"');
const keysIn = (src, fn) => [...src.matchAll(new RegExp(`\\b${fn}\\("((?:[^"\\\\]|\\\\.)*)"`, "g"))].map((m) => unescape(m[1]));
const constants = (name) => {
  const m = app.match(new RegExp(`const ${name} = ([\\s\\S]*?);\\n`));
  return [...m[1].matchAll(/"((?:[^"\\]|\\.)*)"/g)].map((x) => x[1]).filter((x) => /[A-Z]/.test(x[0]) && x.length > 2);
};

const helpBody = app.slice(app.indexOf("function renderHelp()"), app.indexOf("\n}\n", app.indexOf("function renderHelp()")));
const helpStrings = [...helpBody.matchAll(/"((?:[^"\\]|\\.)*)"/g)].map((m) => unescape(m[1]))
  .filter((x) => /^[A-Z"“]/.test(x) && x.length > 3 && !/^[a-z-]+$/.test(x));

test("every interface string has an Estonian translation", () => {
  const keys = new Set([
    ...keysIn(app, "t"), ...helpStrings, ...keysIn(core, "tr"), ...keysIn(rules, "tr"), "Urgent review", "Abnormal", "Note",
    ...FINDINGS.map((f) => f.name), ...GROUPS.map((g) => g[1]), "present", "decreased", "normal", "increased", ...Object.values(SOUND_LABELS),
    ...constants("SYNC_TEXT"), ...constants("ROLE_OPTIONS"), ...constants("SETTINGS_TABS"),
    "Count", "Results", "Settings", "Feedback", "Help", "Send feedback", "Account",
  ]);
  const missing = [...keys].filter((k) => !(k in _dictionaries.et) && k !== "NRBC" && k !== "CSV");
  assert.deepEqual(missing, []);
});

test("placeholders survive translation", () => {
  for (const [k, v] of Object.entries(_dictionaries.et)) {
    const need = (k.match(/\{\w+\}/g) || []).sort().join();
    const have = (v.match(/\{\w+\}/g) || []).sort().join();
    assert.equal(have, need, k);
  }
});

test("t falls back to English and fills placeholders", () => {
  setLang("et");
  assert.equal(t("Count"), "Loendus");
  assert.equal(t("{n} to go", { n: 7 }), "jäänud 7");
  assert.equal(t("Not a known key"), "Not a known key");
  setLang("en");
  assert.equal(t("{n} to go", { n: 7 }), "7 to go");
  assert.equal(detectLang("et"), "et");
  assert.equal(detectLang("xx"), detectLang(""));
});

test("nothing in app.js shadows the translator t()", () => {
  const shadow = app.split("\n").map((l, i) => [i + 1, l]).filter(([, l]) => /\b(const|let|var)\s+t\b|\(\s*t\s*[,)]|,\s*t\s*\)\s*=>/.test(l));
  assert.deepEqual(shadow, []);
});

test("no capitalised UI string is passed to a helper without t()", () => {
  const bare = [...app.matchAll(/\b(ghost|toast|section|srow|go)\("([A-Z][^"]*)"/g)].map((m) => `${m[1]}("${m[2]}")`);
  assert.deepEqual(bare, []);
});
