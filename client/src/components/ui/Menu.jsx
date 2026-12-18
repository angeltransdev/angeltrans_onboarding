import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Loader2, MoreHorizontal } from "lucide-react";

/** "More actions" menu. items: { label, onSelect, icon?, danger? }. Arrow keys move, Escape closes. */
export function Menu({ label, items, loading = false, disabled = false }) {
  const [pos, setPos] = useState(null);
  const button = useRef(null);
  const list = useRef(null);
  const close = focus => { setPos(null); if (focus) button.current?.focus(); };
  const open = () => {
    const r = button.current.getBoundingClientRect();
    const height = items.length * 44 + 12;
    const below = r.bottom + height + 8 < window.innerHeight;
    setPos({ right: document.documentElement.clientWidth - r.right, top: below ? r.bottom + 4 : Math.max(8, r.top - height - 4) });
  };
  useEffect(() => {
    if (!pos) return;
    list.current?.querySelector("button")?.focus();
    const outside = e => { if (!list.current?.contains(e.target) && !button.current?.contains(e.target)) setPos(null); };
    const away = () => setPos(null);
    document.addEventListener("pointerdown", outside);
    window.addEventListener("scroll", away, true);
    window.addEventListener("resize", away);
    return () => { document.removeEventListener("pointerdown", outside); window.removeEventListener("scroll", away, true); window.removeEventListener("resize", away); };
  }, [pos]);
  const onKeyDown = e => {
    if (e.key === "Escape") { e.preventDefault(); close(true); return; }
    if (e.key === "Tab") { close(true); return; }
    const all = [...list.current.querySelectorAll("button")];
    const i = all.indexOf(document.activeElement);
    const next = { ArrowDown: (i + 1) % all.length, ArrowUp: (i - 1 + all.length) % all.length, Home: 0, End: all.length - 1 }[e.key];
    if (next !== undefined) { e.preventDefault(); all[next].focus(); }
  };
  return (
    <>
      <button ref={button} type="button" aria-label={label} title={label} aria-haspopup="menu" aria-expanded={!!pos} disabled={disabled || loading} onClick={() => pos ? close() : open()}
        className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-subtle hover:text-fg disabled:cursor-not-allowed disabled:opacity-50">
        {loading ? <Loader2 size={18} className="animate-spin" aria-hidden="true" /> : <MoreHorizontal size={18} aria-hidden="true" />}
      </button>
      {pos && createPortal(
        <div ref={list} role="menu" aria-label={label} onKeyDown={onKeyDown} style={pos} className="fixed z-50 min-w-[12rem] rounded-lg border border-line bg-white p-1.5 shadow-float">
          {items.map(({ label: text, onSelect, icon: Icon, danger }) => (
            <button key={text} type="button" role="menuitem" tabIndex={-1} onClick={() => { close(true); onSelect(); }}
              className={`flex min-h-[2.75rem] w-full items-center gap-2.5 rounded-md px-3 text-left text-sm font-medium hover:bg-subtle focus:bg-subtle ${danger ? "text-danger" : "text-fg"}`}>
              {Icon && <Icon size={16} aria-hidden="true" />}{text}
            </button>
          ))}
        </div>, document.body)}
    </>
  );
}
