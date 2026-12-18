import { cloneElement, useId, useState } from "react";
import { Eye, EyeOff, Search } from "lucide-react";

/** Label, hint and error tied to the single control passed as its child. */
export function Field({ label, hint, error, required, optional, action, className = "", children }) {
  const auto = useId();
  const id = children.props.id || auto;
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;
  return (
    <div className={className}>
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-sm font-medium text-fg">
          {label}
          {required && <span className="text-danger" aria-hidden="true"> *</span>}
          {optional && <span className="font-normal text-muted"> (optional)</span>}
        </label>
        {action}
      </div>
      {cloneElement(children, { id, required: required || children.props.required, "aria-describedby": describedBy, "aria-invalid": error ? true : undefined })}
      {hint && <p id={`${id}-hint`} className="mt-1.5 text-caption text-muted">{hint}</p>}
      {error && <p id={`${id}-error`} className="mt-1.5 text-caption font-medium text-danger">{error}</p>}
    </div>
  );
}

export const Input = ({ className = "", ...p }) => <input className={`input ${className}`} {...p} />;
export const Textarea = ({ className = "", ...p }) => <textarea rows={3} className={`input resize-y ${className}`} {...p} />;
export const Select = ({ className = "", ...p }) => <select className={`input ${className}`} {...p} />;

export function MoneyInput({ className = "", suffix, ...p }) {
  return (
    <div className="relative">
      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true">$</span>
      <input type="number" min="0" step="0.01" inputMode="decimal" className={`input pl-7 tabular-nums ${suffix ? "pr-16" : ""} ${className}`} {...p} />
      {suffix && <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-caption text-muted" aria-hidden="true">{suffix}</span>}
    </div>
  );
}

export function PasswordInput(p) {
  const [show, setShow] = useState(false);
  const Icon = show ? EyeOff : Eye;
  return (
    <div className="relative">
      <input className="input pr-12" {...p} type={show ? "text" : "password"} />
      <button type="button" onClick={() => setShow(s => !s)} aria-label={show ? "Hide password" : "Show password"}
        className="absolute right-0.5 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-md text-muted hover:text-fg">
        <Icon size={18} aria-hidden="true" />
      </button>
    </div>
  );
}

export function SearchInput({ label, className = "", ...p }) {
  return (
    <div className={`relative ${className}`}>
      <Search size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
      <input type="search" aria-label={label} placeholder={label} className="input pl-9" {...p} />
    </div>
  );
}

/** One choice from a few, where each option needs a sentence of explanation. */
export function RadioCards({ legend, hint, name, value, onChange, options }) {
  return (
    <fieldset>
      <legend className="text-sm font-medium">{legend}</legend>
      {hint && <p className="mt-0.5 text-caption text-muted">{hint}</p>}
      <div className="mt-2 divide-y divide-line overflow-hidden rounded-lg border border-field/60">
        {options.map(o => (
          <label key={o.value} className={`flex cursor-pointer items-start gap-3 px-4 py-3 ${value === o.value ? "bg-subtle" : "hover:bg-subtle/60"}`}>
            <input type="radio" name={name} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} className="choice mt-0.5" />
            <span><span className="block text-body font-medium">{o.label}</span><span className="mt-0.5 block text-sm text-muted">{o.description}</span></span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
