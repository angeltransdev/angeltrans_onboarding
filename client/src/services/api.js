import axios from "axios";

const PROD_API = "https://angeltransonboarding-production.up.railway.app/api";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || (import.meta.env.DEV ? "http://localhost:5000/api" : PROD_API),
  timeout: 30000, // the database can need a few seconds to wake up
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    // Retry once when no response arrived. Loading is always safe to repeat; saves
    // opt in with { retryOnce: true } when sending the same data twice is harmless.
    const cfg = err.config;
    const canRetry = cfg && !cfg.retried && (cfg.method === "get" || cfg.retryOnce);
    if (!err.response && err.code !== "ERR_CANCELED" && canRetry) {
      return api.request({ ...cfg, retried: true });
    }
    // A wrong password on the sign-in form is also a 401; leave that page alone so it can say so.
    if (err.response?.status === 401 && !cfg?.url?.startsWith("/auth/")) {
      localStorage.removeItem("at_token");
      window.location.href = "/login";
    }
    return Promise.reject(err);
  }
);

export default api;
