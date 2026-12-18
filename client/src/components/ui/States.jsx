export function Spinner({ className = "py-16" }) {
  return (
    <div className={`flex justify-center ${className}`} role="status" aria-label="Loading">
      <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
    </div>
  );
}

export function ErrorState({ title = "We couldn't load this", message, onRetry, className = "" }) {
  return (
    <div className={`flex flex-col items-center text-center px-6 py-12 ${className}`} role="alert">
      <div className="w-12 h-12 rounded-full bg-error-container flex items-center justify-center mb-3">
        <span className="material-symbols-outlined text-error text-2xl" aria-hidden="true">cloud_off</span>
      </div>
      <p className="font-headline font-semibold text-on-surface text-body-lg">{title}</p>
      {message && <p className="text-secondary text-body-md mt-1 max-w-md">{message}</p>}
      {onRetry && (
        <button onClick={onRetry} className="btn-secondary mt-4 flex items-center gap-2 py-2">
          <span className="material-symbols-outlined text-xl" aria-hidden="true">refresh</span>
          Try again
        </button>
      )}
    </div>
  );
}

export function EmptyState({ icon = "inbox", title, message, action }) {
  return (
    <div className="flex flex-col items-center text-center px-6 py-12">
      <div className="w-12 h-12 rounded-full bg-surface-container flex items-center justify-center mb-3">
        <span className="material-symbols-outlined text-secondary text-2xl" aria-hidden="true">{icon}</span>
      </div>
      <p className="font-headline font-semibold text-on-surface text-body-lg">{title}</p>
      {message && <p className="text-secondary text-body-md mt-1 max-w-md">{message}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
