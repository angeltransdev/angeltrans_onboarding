import { createContext, useContext, useState, useEffect } from "react";
import { jwtDecode } from "jwt-decode";
import api from "../services/api";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("at_token");
    if (token) {
      try {
        const decoded = jwtDecode(token);
        if (decoded.exp * 1000 > Date.now()) {
          setUser(decoded);
          api.defaults.headers.common["Authorization"] = `Bearer ${token}`;
        } else {
          localStorage.removeItem("at_token");
        }
      } catch { localStorage.removeItem("at_token"); }
    }
    setLoading(false);
  }, []);

  // Used by the invite flow too, where the server signs the person in directly.
  const signInWithToken = (token) => {
    localStorage.setItem("at_token", token);
    api.defaults.headers.common["Authorization"] = `Bearer ${token}`;
    const decoded = jwtDecode(token);
    setUser(decoded);
    return decoded;
  };

  const login = async (email, password) => {
    const { data } = await api.post("/auth/login", { email, password });
    return signInWithToken(data.token);
  };

  const logout = () => {
    localStorage.removeItem("at_token");
    delete api.defaults.headers.common["Authorization"];
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, signInWithToken, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
