import { PenLine } from "lucide-react";
import { Field, Input } from "../ui/Field";

// The server records the signing date in Pacific time; this is only for display.
export const todayPacific = () =>
  new Date().toLocaleDateString("en-US", { timeZone: "America/Los_Angeles", month: "long", day: "numeric", year: "numeric" });
/** Date-only values come back as midnight UTC, so they must be shown in UTC. */
export const formatDay = d =>
  d ? new Date(d).toLocaleDateString("en-US", { timeZone: "UTC", month: "long", day: "numeric", year: "numeric" }) : "";

export function SignatureField({ value, onChange, error, id = "signature", when = "sign" }) {
  return (
    <div>
      <Field label="Signature" required error={error} hint="By typing your name, you agree this is your legal electronic signature."
        action={value && <button type="button" className="link text-sm" onClick={() => onChange("")}>Clear</button>}>
        <Input id={id} autoComplete="off" placeholder="Type your full name" className="input-signature placeholder:font-sans placeholder:text-body placeholder:not-italic" value={value || ""} onChange={e => onChange(e.target.value)} />
      </Field>
      <p className="mt-3 text-sm text-muted">Dated <span className="font-medium text-fg">{todayPacific()}</span>, recorded automatically when you {when}.</p>
    </div>
  );
}

/** On phones the signature sits below a long document, so keep a way to it in reach. */
export const JumpToSignature = ({ target = "sign" }) => (
  <div className="no-print sticky bottom-0 z-10 -mx-4 mt-6 border-t border-line bg-white/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:hidden">
    <a href={`#${target}`} className="flex min-h-[2.75rem] items-center justify-center gap-2 rounded-lg border border-field/60 bg-white font-semibold hover:bg-subtle"><PenLine size={18} aria-hidden="true" />Go to signature</a>
  </div>
);
