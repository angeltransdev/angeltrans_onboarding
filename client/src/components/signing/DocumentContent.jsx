import { Fragment, useMemo } from "react";
import { parseDocument } from "../../utils/documentContent";

const Blank = () => <span className="text-muted">Not filled in</span>;
// The stored text draws tick boxes as [ ] and [✓].
const boxes = t => t.replace(/\[\s*\]/g, "☐").replace(/\[\s*[✓xX]\s*\]/g, "☑");
const cell = v => (!v ? <Blank /> : /^_+$/.test(v) ? <span className="text-muted">{v}</span> : boxes(v));

/**
 * Policy text set as a document. `replaceInitials` (an element) swaps the printed "Initials: ____" table for
 * the live checklist, so the employee does not meet the same list twice.
 */
export function DocumentContent({ content, title, replaceInitials }) {
  const blocks = useMemo(() => parseDocument(content, title), [content, title]);
  return (
    <div className="max-w-[70ch] space-y-4 font-doc text-doc text-fg [overflow-wrap:anywhere]">
      {blocks.map((b, i) => {
        switch (b.type) {
          case "heading": return <h2 key={i} className="pt-4 text-section first:pt-0">{b.text}</h2>;
          case "subheading": return <h3 key={i} className="pt-2 text-card">{b.text}</h3>;
          case "list": return (
            <ul key={i} className="space-y-2">
              {b.items.map((it, j) => (
                <li key={j} className="flex gap-3">
                  {b.ordered ? <span className="min-w-[1.75rem] shrink-0 tabular-nums text-muted">{it.marker}</span>
                    : <span className="ml-1 mt-[0.7rem] h-1.5 w-1.5 shrink-0 rounded-full bg-field" aria-hidden="true" />}
                  <span>{boxes(it.text)}</span>
                </li>
              ))}
            </ul>
          );
          case "facts": return (
            <dl key={i} className="divide-y divide-line border-y border-line font-sans text-body">
              {b.rows.map(([k, v = ""], j) => (
                <div key={j} className="grid gap-0.5 py-2.5 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] sm:gap-4">
                  <dt className="text-sm leading-6 text-muted">{k}</dt><dd className="font-medium">{cell(v)}</dd>
                </div>
              ))}
            </dl>
          );
          case "initials": return replaceInitials ? <Fragment key={i}>{replaceInitials}</Fragment> : (
            <ol key={i} className="space-y-2 font-sans text-body">
              {b.items.map((it, j) => <li key={j} className="flex gap-3"><span className="min-w-[1.75rem] shrink-0 tabular-nums text-muted">{it.number}.</span><span>{it.text}</span></li>)}
            </ol>
          );
          case "table": return (
            <div key={i} className="overflow-x-auto rounded-lg border border-line font-sans text-sm" tabIndex={0} role="region" aria-label="Table in this document">
              <table className="w-full border-collapse">
                <thead><tr>{b.head.map((h, j) => <th key={j} scope="col" className="border-b border-line bg-subtle px-3 py-2 text-left align-bottom font-semibold">{h}</th>)}</tr></thead>
                <tbody>{b.rows.map((r, j) => <tr key={j} className="border-b border-line last:border-0">{r.map((c, k) => <td key={k} className="px-3 py-2 align-top">{c}</td>)}</tr>)}</tbody>
              </table>
            </div>
          );
          default: return <p key={i}>{boxes(b.text)}</p>;
        }
      })}
    </div>
  );
}
