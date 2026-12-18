import { Link } from "react-router-dom";
import { Loader2 } from "lucide-react";

const VARIANTS = {
  primary: "bg-brand text-white hover:bg-brand-dark active:bg-brand-dark",
  secondary: "border border-field/60 bg-white text-fg hover:bg-subtle active:bg-line",
  ghost: "text-muted hover:bg-subtle hover:text-fg active:bg-line",
  danger: "border border-danger/40 bg-white text-danger hover:bg-danger-tint active:bg-danger-tint",
  "danger-solid": "bg-danger text-white hover:bg-danger-dark active:bg-danger-dark",
};
const SIZES = {
  md: "min-h-[2.75rem] px-4 py-2 text-body",
  sm: "min-h-[2.5rem] px-3 py-1.5 text-sm sm:min-h-[2.25rem]",
};

/** One button for the whole app. Renders a router link with `to`, an anchor with `href`. */
export function Button({ variant = "primary", size = "md", icon: Icon, iconRight: IconRight, loading = false, disabled, to, href, className = "", children, ...rest }) {
  const cls = `inline-flex select-none items-center justify-center gap-2 rounded-lg font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-55 ${VARIANTS[variant]} ${SIZES[size]} ${className}`;
  const px = size === "sm" ? 16 : 18;
  const inner = <>
    {loading ? <Loader2 size={px} className="shrink-0 animate-spin" aria-hidden="true" /> : Icon && <Icon size={px} className="shrink-0" aria-hidden="true" />}
    {children}
    {IconRight && <IconRight size={px} className="shrink-0" aria-hidden="true" />}
  </>;
  if (to) return <Link to={to} className={cls} {...rest}>{inner}</Link>;
  if (href) return <a href={href} className={cls} {...rest}>{inner}</a>;
  return <button type="button" className={cls} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>{inner}</button>;
}

/** Icon-only button. `label` is required: it is the accessible name and the tooltip. */
export function IconButton({ icon: Icon, label, className = "", size = 18, ...rest }) {
  return (
    <button type="button" aria-label={label} title={label}
      className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-subtle hover:text-fg disabled:cursor-not-allowed disabled:opacity-50 ${className}`} {...rest}>
      <Icon size={size} aria-hidden="true" />
    </button>
  );
}
