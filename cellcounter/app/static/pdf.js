// A small PDF writer for the result report: A4 pages, Helvetica (one of the 14 fonts every PDF
// reader has, so nothing is embedded), WinAnsi text with Estonian letters, superscript digits
// drawn raised (×10⁹), simple tables, wrapped paragraphs, page breaks and page numbers.
// Runs in the browser; the PDF never leaves the user's computer.
import { HELVETICA, HELVETICA_BOLD, WINANSI_EXTRA } from "./pdfwidths.js";

export const A4 = { width: 595.28, height: 841.89 };
const MARGIN = 50;
const FOOTER_Y = 32;

const SUPERSCRIPT = { "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9", "⁻": "-", "⁺": "+" };
const REPLACE = { "≥": ">=", "≤": "<=", "→": "->", "←": "<-", "−": "-", "⋯": "...", "✓": "", "↗": "", " ": " ", " ": " ", " ": " " };

/** Split text into runs of normal and superscript characters. */
export function runs(text) {
  const out = [];
  for (const ch of String(text ?? "")) {
    const sup = ch in SUPERSCRIPT;
    const c = sup ? SUPERSCRIPT[ch] : ch;
    const last = out[out.length - 1];
    if (last && last.sup === sup) last.text += c;
    else out.push({ text: c, sup });
  }
  return out;
}

/** Unicode text → WinAnsi byte string (one char per byte); characters without a glyph become "?". */
export function encode(text) {
  let out = "";
  for (const ch of String(text ?? "")) {
    if (ch in REPLACE) { out += encode(REPLACE[ch]); continue; }
    const code = ch.codePointAt(0);
    if (code === 9) out += " ";
    else if (code >= 32 && code < 127) out += ch;
    else if (WINANSI_EXTRA[code] !== undefined) out += String.fromCharCode(WINANSI_EXTRA[code]);
    else if (code >= 160 && code <= 255) out += ch;
    else out += "?";
  }
  return out;
}

const widthsFor = (bold) => (bold ? HELVETICA_BOLD : HELVETICA);

/** Width in points of text in Helvetica (bold) at a size, with superscripts at 70 %. */
export function textWidth(text, size, bold = false) {
  const w = widthsFor(bold);
  let sum = 0;
  for (const r of runs(text)) {
    const s = r.sup ? size * 0.7 : size;
    for (const ch of encode(r.text)) sum += ((w[ch.charCodeAt(0)] || 556) * s) / 1000;
  }
  return sum;
}

/** Break text into lines no wider than maxWidth. */
export function wrap(text, size, maxWidth, bold = false) {
  const lines = [];
  for (const para of String(text ?? "").split("\n")) {
    let line = "";
    for (const word of para.split(/\s+/).filter(Boolean)) {
      const next = line ? `${line} ${word}` : word;
      if (!line || textWidth(next, size, bold) <= maxWidth) line = next;
      else { lines.push(line); line = word; }
    }
    lines.push(line);
  }
  return lines;
}

const esc = (s) => s.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
const num = (n) => (Math.round(n * 100) / 100).toString();
const rgb = (c) => c.map((v) => num(v)).join(" ");

class Pages {
  constructor() {
    this.pages = [];
    this.newPage();
  }

  newPage() {
    this.ops = [];
    this.pages.push(this.ops);
    this.y = A4.height - MARGIN;
  }

  text(x, y, text, { size = 10, bold = false, color = [0.1, 0.12, 0.16], align = "left" } = {}) {
    const width = textWidth(text, size, bold);
    let cx = align === "right" ? x - width : align === "center" ? x - width / 2 : x;
    const font = bold ? "/F2" : "/F1";
    const parts = [`BT ${rgb(color)} rg`];
    for (const r of runs(text)) {
      const s = r.sup ? size * 0.7 : size;
      const rise = r.sup ? size * 0.35 : 0;
      parts.push(`${font} ${num(s)} Tf ${num(rise)} Ts 1 0 0 1 ${num(cx)} ${num(y)} Tm (${esc(encode(r.text))}) Tj`);
      cx += textWidth(r.text, s, bold); // run text is already plain characters at size s
    }
    parts.push("ET");
    this.ops.push(parts.join(" "));
  }

  line(x1, y1, x2, y2, { width = 0.5, gray = 0.8 } = {}) {
    this.ops.push(`${num(gray)} G ${num(width)} w ${num(x1)} ${num(y1)} m ${num(x2)} ${num(y2)} l S`);
  }

  fill(x, y, w, h, color) {
    this.ops.push(`${rgb(color)} rg ${num(x)} ${num(y)} ${num(w)} ${num(h)} re f`);
  }

  /** Make room for `height` points, starting a new page when needed. Returns true if a page was added. */
  need(height) {
    if (this.y - height < MARGIN + 20) { this.newPage(); return true; }
    return false;
  }
}

/**
 * Lay out a report and return the PDF bytes. `spec`:
 * { title, meta: [[label, value]], blocks: [{ type: "table", columns: [{ label, width, align }],
 *   rows: [{ cells, style: "normal" | "total" | "group" | "extra", note }] } |
 *   { type: "heading", text } | { type: "paragraph", text } | { type: "lines", items }],
 *   footer, pageLabel: (n, m) => string, info: { title, author, created } }
 */
export function makePdf(spec) {
  const p = new Pages();
  const left = MARGIN;
  const right = A4.width - MARGIN;
  const width = right - left;
  const muted = [0.38, 0.42, 0.49];

  // title and meta
  for (const line of wrap(spec.title, 18, width, true)) {
    p.text(left, p.y - 18, line, { size: 18, bold: true });
    p.y -= 24;
  }
  p.y -= 4;
  const labelW = Math.max(90, ...(spec.meta || []).map(([l]) => textWidth(l, 9.5) + 12));
  for (const [label, value] of spec.meta || []) {
    const lines = wrap(value, 10, width - labelW);
    p.need(14 * lines.length);
    p.text(left, p.y - 10, label, { size: 9.5, color: muted });
    lines.forEach((l, i) => p.text(left + labelW, p.y - 10 - i * 14, l, { size: 10 }));
    p.y -= 14 * lines.length;
  }
  p.y -= 10;
  p.line(left, p.y, right, p.y, { width: 0.8, gray: 0.75 });
  p.y -= 16;

  for (const block of spec.blocks || []) {
    if (block.type === "heading") {
      p.need(30);
      p.y -= 6;
      p.text(left, p.y - 12, block.text, { size: 12, bold: true });
      p.y -= 20;
    } else if (block.type === "paragraph" || block.type === "lines") {
      const items = block.type === "lines" ? block.items : [block.text];
      for (const item of items) {
        for (const l of wrap(item, 10, width)) {
          p.need(14);
          p.text(left, p.y - 10, l, { size: 10 });
          p.y -= 14;
        }
        p.y -= 3;
      }
      p.y -= 6;
    } else if (block.type === "table") {
      const cols = block.columns;
      const total = cols.reduce((s, c) => s + c.width, 0);
      const xs = [];
      let x = left;
      for (const c of cols) { xs.push(x); x += (c.width / total) * width; }
      const colRight = (i) => (i + 1 < cols.length ? xs[i + 1] : right) - 6;
      const head = () => {
        cols.forEach((c, i) => p.text(c.align === "right" ? colRight(i) : xs[i] + 4, p.y - 10, c.label, { size: 9, bold: true, color: muted, align: c.align === "right" ? "right" : "left" }));
        p.y -= 16;
        p.line(left, p.y + 2, right, p.y + 2, { width: 0.8, gray: 0.6 });
        p.y -= 2;
      };
      head();
      for (const row of block.rows) {
        const note = row.note ? wrap(row.note, 8, xs[1] - xs[0] - 8) : [];
        const h = 17 + note.length * 10;
        if (p.need(h)) head();
        const bold = row.style === "total" || row.style === "group";
        const color = row.style === "extra" ? muted : [0.1, 0.12, 0.16];
        if (row.style === "group") p.fill(left, p.y - h + 2, width, h, [0.93, 0.95, 0.99]);
        if (row.style === "total" || row.first) p.line(left, p.y + 1, right, p.y + 1, { width: 0.8, gray: 0.6 });
        row.cells.forEach((cell, i) => {
          const c = cols[i];
          p.text(c.align === "right" ? colRight(i) : xs[i] + 4, p.y - 12, cell, { size: 10, bold, color, align: c.align === "right" ? "right" : "left" });
        });
        note.forEach((n, i) => p.text(xs[0] + 4, p.y - 23 - i * 10, n, { size: 8, color: muted }));
        p.y -= h;
        p.line(left, p.y + 2, right, p.y + 2, { width: 0.4, gray: 0.88 });
      }
      p.y -= 12;
    }
  }

  // footers with page numbers
  const n = p.pages.length;
  p.pages.forEach((ops, i) => {
    p.ops = ops;
    p.line(left, FOOTER_Y + 12, right, FOOTER_Y + 12, { width: 0.4, gray: 0.85 });
    p.text(left, FOOTER_Y, spec.footer || "", { size: 8, color: muted });
    p.text(right, FOOTER_Y, spec.pageLabel ? spec.pageLabel(i + 1, n) : `${i + 1} / ${n}`, { size: 8, color: muted, align: "right" });
  });
  return serialise(p.pages, spec.info || {});
}

/** PDF date string D:YYYYMMDDHHmmSS. */
function pdfDate(d) {
  const z = (v) => String(v).padStart(2, "0");
  return `D:${d.getUTCFullYear()}${z(d.getUTCMonth() + 1)}${z(d.getUTCDate())}${z(d.getUTCHours())}${z(d.getUTCMinutes())}${z(d.getUTCSeconds())}Z`;
}

function serialise(pages, info) {
  const objects = [];
  const add = (body) => { objects.push(body); return objects.length; };
  const catalog = add(null);
  const pagesId = add(null);
  const f1 = add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");
  const f2 = add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>");
  const kids = [];
  for (const ops of pages) {
    const stream = ops.join("\n");
    const content = add(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
    kids.push(add(`<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${A4.width} ${A4.height}] /Resources << /Font << /F1 ${f1} 0 R /F2 ${f2} 0 R >> >> /Contents ${content} 0 R >>`));
  }
  objects[catalog - 1] = `<< /Type /Catalog /Pages ${pagesId} 0 R >>`;
  objects[pagesId - 1] = `<< /Type /Pages /Kids [${kids.map((k) => `${k} 0 R`).join(" ")}] /Count ${kids.length} >>`;
  const when = info.created instanceof Date ? info.created : new Date();
  const infoId = add(`<< /Title (${esc(encode(info.title || ""))}) /Author (${esc(encode(info.author || ""))}) /Producer (Cell Counter) /CreationDate (${pdfDate(when)}) >>`);

  let out = "%PDF-1.4\n%\xE2\xE3\xCF\xD3\n";
  const offsets = [];
  objects.forEach((body, i) => {
    offsets.push(out.length);
    out += `${i + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xref = out.length;
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const o of offsets) out += `${String(o).padStart(10, "0")} 00000 n \n`;
  out += `trailer\n<< /Size ${objects.length + 1} /Root ${catalog} 0 R /Info ${infoId} 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  // Every character is one byte (WinAnsi), so string length = byte length.
  const bytes = new Uint8Array(out.length);
  for (let i = 0; i < out.length; i++) bytes[i] = out.charCodeAt(i) & 0xff;
  return bytes;
}
