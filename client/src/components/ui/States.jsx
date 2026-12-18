import { CloudOff, Inbox, RotateCw } from "lucide-react";
import { Button } from "./Button";

/** Grey bars in the shape of what is coming, instead of a spinner on an empty page. */
export function Skeleton({ rows = 5, className = "p-5" }) {
  return (
    <div className={`animate-pulse space-y-4 ${className}`} role="status">
      <span className="sr-only">Loading</span>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-4"><div className="h-4 rounded bg-line" style={{ width: `${[38, 52, 44, 60, 34][i % 5]}%` }} /><div className="ml-auto h-4 w-20 rounded bg-line" /></div>
      ))}
    </div>
  );
}

function State({ icon: Icon, tone, title, message, children, role, className = "" }) {
  return (
    <div className={`flex flex-col items-center px-6 py-12 text-center ${className}`} role={role}>
      <span className={`mb-4 flex h-11 w-11 items-center justify-center rounded-full ${tone}`}><Icon size={20} aria-hidden="true" /></span>
      <p className="font-heading text-card">{title}</p>
      {message && <p className="mt-1 max-w-md text-sm text-muted">{message}</p>}
      {children && <div className="mt-5">{children}</div>}
    </div>
  );
}

export const ErrorState = ({ title = "We couldn't load this", message, onRetry, className }) => (
  <State icon={CloudOff} tone="bg-danger-tint text-danger" title={title} message={message} role="alert" className={className}>
    {onRetry && <Button variant="secondary" icon={RotateCw} onClick={onRetry}>Try again</Button>}
  </State>
);

export const EmptyState = ({ icon = Inbox, title, message, action }) => (
  <State icon={icon} tone="bg-subtle text-muted" title={title} message={message}>{action}</State>
);
