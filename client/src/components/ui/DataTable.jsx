import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react";
import { Button } from "./Button";

const compare = (a, b) => {
  const empty = v => v === null || v === undefined || v === "";
  if (empty(a) || empty(b)) return empty(a) === empty(b) ? 0 : empty(a) ? 1 : -1;
  return typeof a === "number" && typeof b === "number" ? a - b : String(a).localeCompare(String(b), "en", { numeric: true, sensitivity: "base" });
};

/**
 * columns: { key, header, render?, sortValue?, sortable?, align?, primary?, actions?, className? }
 * Below 768px each row becomes a card, with the column header as the label.
 */
export function DataTable({ columns, rows, rowKey = r => r.id, caption, initialSort, pageSize = 25, noun = "results" }) {
  const [sort, setSort] = useState(initialSort || null);
  const [page, setPage] = useState(0);
  const sorted = useMemo(() => {
    const col = sort && columns.find(c => c.key === sort.key);
    if (!col) return rows;
    const val = col.sortValue || (r => r[col.key]);
    const empty = v => v === null || v === undefined || v === "";
    return [...rows].sort((a, b) => {
      const [x, y] = [val(a), val(b)];
      // Blank values stay at the end in both directions.
      return empty(x) || empty(y) ? compare(x, y) : sort.desc ? compare(y, x) : compare(x, y);
    });
  }, [rows, sort, columns]);
  const pages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const current = Math.min(page, pages - 1);
  const shown = sorted.slice(current * pageSize, (current + 1) * pageSize);
  const toggle = key => { setPage(0); setSort(s => s?.key === key ? { key, desc: !s.desc } : { key, desc: false }); };
  const alignCls = c => c.align === "right" ? "cell-right" : "";

  return (
    <>
      <div className="md:overflow-x-auto">
        <table className="data-table" role="table">
          {caption && <caption className="sr-only">{caption}</caption>}
          <thead role="rowgroup"><tr role="row">
            {columns.map(c => {
              const active = sort?.key === c.key;
              const Icon = !active ? ChevronsUpDown : sort.desc ? ArrowDown : ArrowUp;
              return (
                <th key={c.key} role="columnheader" scope="col" className={alignCls(c)} aria-sort={active ? (sort.desc ? "descending" : "ascending") : undefined}>
                  {c.sortable
                    ? <button type="button" onClick={() => toggle(c.key)} className={`inline-flex items-center gap-1 rounded font-semibold hover:text-fg ${active ? "text-fg" : ""}`}>{c.header}<Icon size={13} aria-hidden="true" /></button>
                    : c.actions ? <span className="sr-only">{c.header || "Actions"}</span> : c.header}
                </th>
              );
            })}
          </tr></thead>
          <tbody role="rowgroup">
            {shown.map(r => (
              <tr key={rowKey(r)} role="row">
                {columns.map(c => (
                  <td key={c.key} role="cell" data-label={c.primary || c.actions ? undefined : c.header} data-primary={c.primary || undefined} data-actions={c.actions || undefined} className={`${alignCls(c)} ${c.className || ""}`}>
                    {c.render ? c.render(r) : r[c.key] ?? "—"}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {pages > 1 && (
        <div className="flex items-center justify-between gap-3 border-t border-line px-5 py-3 text-sm text-muted">
          <p aria-live="polite">{current * pageSize + 1}–{Math.min((current + 1) * pageSize, sorted.length)} of {sorted.length} {noun}</p>
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" disabled={current === 0} onClick={() => setPage(current - 1)}>Previous</Button>
            <Button variant="secondary" size="sm" disabled={current >= pages - 1} onClick={() => setPage(current + 1)}>Next</Button>
          </div>
        </div>
      )}
    </>
  );
}
