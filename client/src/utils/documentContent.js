/**
 * Turns stored policy text into blocks for display. The wording is never changed: the only
 * things left out are the ones the signed PDF also leaves out (server/utils/pdfGenerator.js),
 * namely table rulers and the blank signature table at the end, because the page has a real one.
 */
const isRuler = l => { const s = l.replace(/\|/g, "").trim(); return s.length > 0 && /^[\s:-]+$/.test(s); };
const isRow = l => l.trim().startsWith("|");
const cellsOf = l => { const t = l.trim().replace(/^\|/, "").replace(/\|$/, ""); return t.split("|").map(c => c.trim()); };
const norm = s => s.toLowerCase().replace(/[^a-z0-9]/g, "");

const isCaps = t => t.length <= 110 && /[A-Z]{3}/.test(t) && t === t.toUpperCase() && !/_{3,}/.test(t) && !/[.;]$/.test(t);
const isLetteredHeading = t => /^[A-Z]\.\s+\S/.test(t) && t.length <= 200 && !/[.;:]$/.test(t);
const isLabel = t => t.length <= 80 && t.endsWith(":") && /^[A-Z]/.test(t) && !/^(By|BY|I|We|The|This) /.test(t);

function stripSignatureTable(lines) {
  let cut = -1;
  lines.forEach((l, i) => {
    if (/^Employee Acknowledgement\s*[&]?\s*Signature/i.test(l.trim()) && lines.slice(i + 1, i + 5).some(isRow)) cut = i;
  });
  return cut === -1 ? lines : lines.slice(0, cut);
}

function tableBlock(rows) {
  const flat = rows.flat().join(" ").toLowerCase();
  if (/employee signature|printed name/.test(flat) || rows.every(r => r.every(c => !c))) return null;
  const width = Math.max(...rows.map(r => r.length));
  if (width <= 2) return { type: "facts", rows: rows.filter(r => r.some(Boolean)) };
  if (/^\d+$/.test(rows[0][0]) && rows.some(r => r.some(c => /^Initials/i.test(c)))) {
    return { type: "initials", items: rows.map(r => ({ number: r[0], text: r.slice(1).filter(c => c && !/^Initials/i.test(c)).join(" — ") })) };
  }
  const pad = r => Array.from({ length: width }, (_, i) => r[i] || "");
  return { type: "table", head: pad(rows[0]), rows: rows.slice(1).map(pad) };
}

export function parseDocument(content, title = "") {
  const lines = stripSignatureTable((content || "").replace(/\r/g, "").split("\n"));
  const blocks = [];
  let table = [];
  const flush = () => { if (table.length) { const b = tableBlock(table); if (b) blocks.push(b); table = []; } };
  const list = (marker, text, ordered) => {
    const last = blocks[blocks.length - 1];
    const item = { marker, text };
    if (last?.type === "list" && last.ordered === ordered) last.items.push(item); else blocks.push({ type: "list", ordered, items: [item] });
  };

  for (const raw of lines) {
    const t = raw.trim();
    if (!t) continue; // blank lines do not end a table or a list in this text
    if (isRow(t)) { if (!isRuler(t)) table.push(cellsOf(t)); continue; }
    if (isRuler(t)) continue;
    flush();
    let m;
    if (/^={3,}$/.test(t)) continue;
    if (/^#{1,3}\s/.test(t)) blocks.push({ type: "heading", text: t.replace(/^#+\s*/, "") });
    else if (blocks.length === 0 && title && norm(t) === norm(title)) continue; // the page heading already says it
    else if (isCaps(t) || isLetteredHeading(t)) blocks.push({ type: "heading", text: t });
    else if ((m = t.match(/^[-•]\s+(.*)$/))) list("", m[1], false);
    else if ((m = t.match(/^(\d{1,2}\.|\(\d{1,2}\)|[a-z]\.)\s+(.*)$/))) {
      if (m[2].length <= 80 && m[2].endsWith(":")) blocks.push({ type: "subheading", text: t }); else list(m[1], m[2], true);
    }
    else if (isLabel(t)) blocks.push({ type: "subheading", text: t });
    else blocks.push({ type: "text", text: t });
  }
  flush();
  return blocks;
}
