import test from "node:test";
import assert from "node:assert/strict";
import { makePdf, encode, runs, textWidth, wrap } from "../cellcounter/app/static/pdf.js";

const latin = (bytes) => Array.from(bytes, (b) => String.fromCharCode(b)).join("");

test("text encoding: Estonian letters, superscripts, replacements", () => {
  assert.equal(encode("Lümfotsüüt õ ä ö š ž"), "L\xfcmfots\xfc\xfct \xf5 \xe4 \xf6 \x9a \x9e");
  assert.equal(encode("≥1% → ok"), ">=1% -> ok");
  assert.equal(encode("–„”·×÷µ"), "\x96\x84\x94\xb7\xd7\xf7\xb5");
  assert.equal(encode("漢"), "?");
  assert.deepEqual(runs("×10⁹/L"), [{ text: "×10", sup: false }, { text: "9", sup: true }, { text: "/L", sup: false }]);
  assert.deepEqual(runs("×10⁻³"), [{ text: "×10", sup: false }, { text: "-3", sup: true }]);
});

test("widths come from the Helvetica metrics; wrapping respects them", () => {
  assert.equal(textWidth("ii", 10), 4.44);              // 'i' = 222/1000 em
  assert.ok(textWidth("r", 10, true) > textWidth("r", 10));   // 389 vs 333
  assert.ok(Math.abs(textWidth("10⁹", 10) - (textWidth("10", 10) + textWidth("9", 7))) < 1e-9);
  const lines = wrap("one two three four five six seven eight nine ten", 10, 60);
  assert.ok(lines.length > 1);
  assert.ok(lines.every((l) => textWidth(l, 10) <= 60 || !l.includes(" ")));
  assert.deepEqual(wrap("a\nb", 10, 100), ["a", "b"]);
});

test("a valid PDF: header, objects, xref offsets, trailer, page count", () => {
  const rows = Array.from({ length: 80 }, (_, i) => ({ cells: [`Cell ${i}`, String(i), "1.0", "0.10"], style: i === 3 ? "group" : "normal", note: i === 3 ? "S + K" : "" }));
  const bytes = makePdf({
    title: "Leukogramm (200) — proov 12/34",
    meta: [["Profiil", "Leukogramm (200)"], ["WBC", "8.5 ×10⁹/L"]],
    blocks: [{ type: "table", columns: [{ label: "Rakk", width: 5 }, { label: "Arv", width: 1.4, align: "right" }, { label: "%", width: 1.4, align: "right" }, { label: "×10⁹/L", width: 1.6, align: "right" }], rows },
      { type: "heading", text: "Morfoloogia" }, { type: "lines", items: ["Erütrotsüüdid: Märklaudrakud 3+"] }],
    footer: "Rakuloendur", pageLabel: (n, m) => `Lk ${n}/${m}`, info: { title: "test", author: "valentina", created: new Date(0) },
  });
  const s = latin(bytes);
  assert.ok(s.startsWith("%PDF-1.4\n"));
  assert.ok(s.trimEnd().endsWith("%%EOF"));
  const startxref = Number(/startxref\n(\d+)\n%%EOF/.exec(s)[1]);
  assert.equal(s.slice(startxref, startxref + 4), "xref");
  const count = Number(/xref\n0 (\d+)\n/.exec(s)[1]);
  const offsets = s.slice(startxref).split("\n").slice(3, 2 + count).map((l) => Number(l.slice(0, 10)));
  offsets.forEach((o, i) => assert.ok(s.slice(o).startsWith(`${i + 1} 0 obj`), `object ${i + 1} at its offset`));
  const pages = Number(/\/Type \/Pages \/Kids \[[^\]]*\] \/Count (\d+)/.exec(s)[1]);
  assert.ok(pages >= 2, "80 rows need more than one page");
  for (const m of s.matchAll(/<< \/Length (\d+) >>\nstream\n/g)) {
    const start = m.index + m[0].length;
    assert.equal(s.slice(start + Number(m[1]), start + Number(m[1]) + 10), "\nendstream", "stream length is exact");
  }
  assert.ok(s.includes(`(Lk 2/${pages}) Tj`));
  assert.ok(s.includes("(R\xe4kk)") === false && s.includes("(Rakk) Tj"));
  assert.ok(s.includes("/BaseFont /Helvetica /Encoding /WinAnsiEncoding"));
});
