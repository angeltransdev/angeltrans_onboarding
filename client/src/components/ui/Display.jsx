import { useEffect } from "react";
import { Link } from "react-router-dom";
import { AlertCircle, AlertTriangle, ArrowLeft, CheckCircle2, Info } from "lucide-react";

const TONES = {
  success: "bg-success-tint text-success",
  warning: "bg-warning-tint text-warning",
  info: "bg-info-tint text-info",
  danger: "bg-danger-tint text-danger",
  neutral: "bg-line/80 text-muted",
};

export const Badge = ({ tone = "neutral", icon: Icon, className = "", children }) => (
  <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-md px-2 py-1 text-badge ${TONES[tone]} ${className}`}>
    {Icon && <Icon size={13} aria-hidden="true" />}{children}
  </span>
);

const STATUS_TONE = {
  Completed: "success", Active: "success", Available: "success", "In Use": "info", Accepted: "success", Signed: "success", Paid: "success", Resolved: "success",
  "In Progress": "warning", Onboarding: "info", Open: "info", Sent: "info", Viewed: "info", Approved: "info",
  "Termination Pending": "warning", "Payment Pending": "warning", "Due Soon": "warning", Maintenance: "warning", "In Repair": "warning",
  Overdue: "danger", Rejected: "danger", Missing: "danger", Lost: "danger",
};
/** The one place a status string is turned into a color. Unknown values stay neutral. */
export const StatusBadge = ({ status, className }) => <Badge tone={STATUS_TONE[status] || "neutral"} className={className}>{status}</Badge>;

export function usePageTitle(title) {
  useEffect(() => { document.title = title ? `${title} | Angel Trans` : "Angel Trans Portal"; }, [title]);
}

export function PageHeader({ title, description, meta, actions, back }) {
  usePageTitle(typeof title === "string" ? title : undefined);
  return (
    <div className="mb-6">
      {back && <Link to={back.to} className="-ml-1 mb-3 inline-flex items-center gap-1.5 rounded px-1 py-1 text-sm font-medium text-muted hover:text-fg"><ArrowLeft size={16} aria-hidden="true" />{back.label}</Link>}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <h1 className="text-title-sm [overflow-wrap:anywhere] sm:text-title">{title}</h1>{meta}
          </div>
          {description && <p className="mt-1 max-w-2xl text-body text-muted">{description}</p>}
        </div>
        {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
      </div>
    </div>
  );
}

/** White surface with an optional titled header. `flush` lets tables and lists meet the edges. */
export function Panel({ title, description, actions, flush = false, className = "", children, as: Tag = "section" }) {
  return (
    <Tag className={`rounded-xl border border-line bg-white shadow-panel ${className}`}>
      {title && (
        <div className={`flex flex-wrap items-start justify-between gap-3 px-4 pt-4 sm:px-5 ${flush ? "pb-4" : ""}`}>
          <div className="min-w-0"><h2 className="text-section">{title}</h2>{description && <p className="mt-0.5 text-sm text-muted">{description}</p>}</div>
          {actions}
        </div>
      )}
      {flush ? <div className={title ? "border-t border-line" : ""}>{children}</div> : <div className="p-4 sm:p-5">{children}</div>}
    </Tag>
  );
}

const ALERT = {
  danger: ["border-danger/25 bg-danger-tint", "text-danger", AlertCircle],
  warning: ["border-warning/25 bg-warning-tint", "text-warning", AlertTriangle],
  success: ["border-success/25 bg-success-tint", "text-success", CheckCircle2],
  info: ["border-info/20 bg-info-tint", "text-info", Info],
};
export function Alert({ tone = "danger", title, action, className = "", children }) {
  const [box, color, Icon] = ALERT[tone];
  if (!children && !title) return null;
  return (
    <div role={tone === "danger" ? "alert" : "status"} className={`flex items-start gap-3 rounded-lg border px-3.5 py-3 text-sm text-fg ${box} ${className}`}>
      <Icon size={18} className={`mt-px shrink-0 ${color}`} aria-hidden="true" />
      <div className="min-w-0 flex-1">{title && <p className="font-semibold">{title}</p>}{children && <div className={title ? "mt-0.5" : ""}>{children}</div>}</div>
      {action}
    </div>
  );
}

export const Avatar = ({ name, className = "" }) => (
  <span aria-hidden="true" className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-line text-caption font-semibold text-fg ${className}`}>
    {(name || "?").split(/\s+/).map(w => w[0]).slice(0, 2).join("").toUpperCase()}
  </span>
);

/** Facts as a definition list: label above value, in as many columns as fit. */
export function Facts({ items, columns = "sm:grid-cols-2", className = "" }) {
  return (
    <dl className={`grid grid-cols-1 gap-x-6 gap-y-4 ${columns} ${className}`}>
      {items.filter(Boolean).map(([label, value]) => (
        <div key={label} className="min-w-0"><dt className="text-caption text-muted">{label}</dt>
          <dd className="mt-0.5 whitespace-pre-line text-body text-fg [overflow-wrap:anywhere]">{value || <span className="text-muted">Not provided</span>}</dd></div>
      ))}
    </dl>
  );
}

/** The route: one stop per section, filled as each is signed. */
export function RouteProgress({ stops, currentId, label }) {
  const done = stops.filter(s => s.status === "Completed").length;
  return (
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={stops.length} aria-valuenow={done} aria-valuetext={`${done} of ${stops.length} completed`} className="flex w-full gap-[3px]">
      {stops.map(s => (
        <span key={s.id} title={s.title} className={`h-2 min-w-0 flex-1 rounded-sm ${s.status === "Completed" ? "bg-success" : String(s.id) === String(currentId) ? "bg-brand" : s.status === "In Progress" ? "bg-warning/60" : "bg-line"}`} />
      ))}
    </div>
  );
}

export const Meter = ({ value, label }) => (
  <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={value} className="h-1.5 w-full overflow-hidden rounded-full bg-line">
    <div className={`h-full rounded-full ${value >= 100 ? "bg-success" : "bg-info"}`} style={{ width: `${value}%` }} />
  </div>
);

/** Tabs with arrow-key support. Render the active panel with <TabPanel tab={active}>. */
export function Tabs({ label, tabs, active, onChange, className = "" }) {
  const onKeyDown = e => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const i = tabs.findIndex(([k]) => k === active);
    const next = tabs[(i + step + tabs.length) % tabs.length][0];
    onChange(next);
    document.getElementById(`tab-${next}`)?.focus();
  };
  return (
    <div role="tablist" aria-label={label} onKeyDown={onKeyDown} className={`flex gap-1 overflow-x-auto border-b border-line ${className}`}>
      {tabs.map(([k, l]) => (
        <button key={k} type="button" role="tab" id={`tab-${k}`} aria-selected={active === k} aria-controls={`panel-${k}`} tabIndex={active === k ? 0 : -1} onClick={() => onChange(k)}
          className={`-mb-px min-h-[2.75rem] whitespace-nowrap border-b-2 px-3 text-sm font-semibold outline-offset-[-2px] transition-colors ${active === k ? "border-brand text-fg" : "border-transparent text-muted hover:text-fg"}`}>{l}</button>
      ))}
    </div>
  );
}
export const TabPanel = ({ tab, children }) => <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>{children}</div>;
