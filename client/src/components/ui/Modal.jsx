import { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from "react";
import { X } from "lucide-react";
import { Button, IconButton } from "./Button";

/** Built on <dialog>, so focus is trapped, Escape closes it and focus returns to the opener. */
export function Modal({ title, description, onClose, footer, width = "max-w-lg", busy = false, children }) {
  const ref = useRef(null);
  const id = useId();
  useEffect(() => {
    const d = ref.current;
    const opener = document.activeElement;
    const overflow = document.body.style.overflow;
    d.showModal();
    d.querySelector("[data-autofocus]")?.focus();
    document.body.style.overflow = "hidden";
    return () => { d.close(); document.body.style.overflow = overflow; opener?.focus?.(); };
  }, []);
  const close = () => { if (!busy) onClose(); };
  return (
    <dialog ref={ref} aria-labelledby={id} onCancel={e => { e.preventDefault(); close(); }} onMouseDown={e => { if (e.target === ref.current) close(); }}
      className={`m-auto w-[calc(100vw-2rem)] ${width} animate-rise rounded-xl bg-white p-0 text-body shadow-float`}>
      <div className="flex max-h-[calc(100dvh-3rem)] flex-col">
        <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
          <div className="min-w-0"><h2 id={id} className="text-section">{title}</h2>{description && <p className="mt-0.5 text-sm text-muted">{description}</p>}</div>
          <IconButton icon={X} label="Close" onClick={close} disabled={busy} className="-mr-2 -mt-1.5" />
        </div>
        <div className="overflow-y-auto px-5 py-5">{children}</div>
        {footer && <div className="flex flex-col-reverse gap-2 border-t border-line px-5 py-4 sm:flex-row sm:justify-end">{footer}</div>}
      </div>
    </dialog>
  );
}

const ConfirmContext = createContext(null);

/** Replaces window.confirm. `const confirm = useConfirm(); if (!(await confirm({...}))) return;` */
export function ConfirmProvider({ children }) {
  const [ask, setAsk] = useState(null);
  const confirm = useCallback(opts => new Promise(resolve => setAsk({ ...opts, resolve })), []);
  const answer = v => { ask.resolve(v); setAsk(null); };
  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {ask && (
        <Modal title={ask.title} onClose={() => answer(false)} width="max-w-md"
          footer={<>
            <Button variant="secondary" data-autofocus onClick={() => answer(false)}>{ask.cancelLabel || "Cancel"}</Button>
            <Button variant={ask.tone === "danger" ? "danger-solid" : "primary"} onClick={() => answer(true)}>{ask.confirmLabel || "Confirm"}</Button>
          </>}>
          <div className="text-body text-fg">{ask.message}</div>
        </Modal>
      )}
    </ConfirmContext.Provider>
  );
}
export const useConfirm = () => useContext(ConfirmContext);
