import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

const ToastContext = createContext(null);

const STYLES = {
  success: { box: "bg-success-container border-success/30", icon: "check_circle", text: "text-success" },
  error:   { box: "bg-error-container border-error/30",     icon: "error",        text: "text-error" },
  info:    { box: "bg-white border-outline-variant",         icon: "info",         text: "text-on-surface" },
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
      <div className="fixed bottom-4 right-4 left-4 sm:left-auto z-[60] flex flex-col gap-2 sm:w-96" aria-live="polite" role="status">
        {toasts.map((t) => {
          const s = STYLES[t.type] || STYLES.info;
          return (
            <div key={t.id} className={`flex items-start gap-3 p-3 rounded-xl border shadow-card-lg ${s.box}`}>
              <span className={`material-symbols-outlined text-xl ${s.text}`} aria-hidden="true">{s.icon}</span>
              <p className={`flex-1 text-body-md ${s.text}`}>{t.message}</p>
              <button onClick={() => dismiss(t.id)} aria-label="Dismiss notification"
                className={`${s.text} opacity-70 hover:opacity-100`}>
                <span className="material-symbols-outlined text-xl" aria-hidden="true">close</span>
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
