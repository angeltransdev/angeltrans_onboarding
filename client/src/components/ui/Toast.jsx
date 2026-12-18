import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";

const ToastContext = createContext(null);

const STYLES = {
  success: { icon: CheckCircle2, color: "text-[#7fd1a4]" },
  error:   { icon: AlertCircle,  color: "text-[#ff9c92]" },
  info:    { icon: Info,         color: "text-ink-muted" },
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const idRef = useRef(0);

  const dismiss = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), []);

  const show = useCallback((message, type = "info", ms = 5000) => {
    const id = ++idRef.current;
    setToasts((t) => [...t, { id, message, type }]);
    if (ms) setTimeout(() => dismiss(id), ms);
  }, [dismiss]);

  const api = useRef(null);
  api.current = {
    show,
    success: (m) => show(m, "success"),
    error: (m) => show(m, "error", 8000),
    info: (m) => show(m, "info"),
  };

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="no-print pointer-events-none fixed inset-x-4 bottom-4 z-[60] flex flex-col gap-2 sm:left-auto sm:w-96" aria-live="polite" role="status">
        {toasts.map((t) => {
          const { icon: Icon, color } = STYLES[t.type] || STYLES.info;
          return (
            <div key={t.id} className="pointer-events-auto flex animate-rise items-start gap-3 rounded-lg bg-ink py-2 pl-4 pr-2 text-white shadow-float">
              <Icon size={18} className={`mt-2 shrink-0 ${color}`} aria-hidden="true" />
              <p className="flex-1 py-1.5 text-sm">{t.message}</p>
              <button type="button" onClick={() => dismiss(t.id)} aria-label="Dismiss notification" className="flex h-8 w-8 shrink-0 items-center justify-center rounded text-ink-muted hover:text-white">
                <X size={16} aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ref = useContext(ToastContext);
  // Stable object whose methods always call the latest implementation.
  const [proxy] = useState(() => ({
    show: (...a) => ref.current.show(...a),
    success: (m) => ref.current.success(m),
    error: (m) => ref.current.error(m),
    info: (m) => ref.current.info(m),
  }));
  return proxy;
}

/** Shows a success toast passed via navigate(path, { state: { success } }) once, then clears it. */
export function useRouteSuccessToast() {
  const toast = useToast();
  const location = useLocation();
  const navigate = useNavigate();
  useEffect(() => {
    const msg = location.state?.success;
    if (msg) {
      toast.success(msg);
      navigate(location.pathname + location.search, { replace: true, state: null });
    }
  }, [location.state, location.pathname, location.search, navigate, toast]);
}

/** Reads a readable message from an axios error, including blob (file download) responses. */
export async function errorMessage(err, fallback = "Something went wrong. Please try again.") {
  const data = err?.response?.data;
  if (data instanceof Blob) {
    try { return JSON.parse(await data.text()).message || fallback; } catch { return fallback; }
  }
  if (err?.code === "ECONNABORTED") return "The server took too long to respond. Please try again.";
  if (!err?.response) return "Can't reach the server. Check your connection and try again.";
  return data?.message || fallback;
}
