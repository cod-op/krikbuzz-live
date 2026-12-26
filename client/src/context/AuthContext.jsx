import { createContext, useEffect, useMemo, useState } from "react";
import { authService } from "../services/authService";
export const AuthContext = createContext(null);
export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem("krikbuzz_user") || "null"); } catch { return null; }
  });
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (user) localStorage.setItem("krikbuzz_user", JSON.stringify(user)); else localStorage.removeItem("krikbuzz_user"); }, [user]);
  useEffect(() => {
    const expired = () => setUser(null);
    window.addEventListener("krikbuzz:logout", expired);
    return () => window.removeEventListener("krikbuzz:logout", expired);
  }, []);
  async function login(values) {
    setBusy(true);
    try { const result = await authService.login(values); localStorage.setItem("krikbuzz_token", result.token); setUser(result.user); return result.user; }
    finally { setBusy(false); }
  }
  async function signup(values) {
    setBusy(true);
    try { const result = await authService.signup(values); localStorage.setItem("krikbuzz_token", result.token); setUser(result.user); return result.user; }
    finally { setBusy(false); }
  }
  function logout() { localStorage.removeItem("krikbuzz_token"); localStorage.removeItem("krikbuzz_user"); setUser(null); }
  const value = useMemo(() => ({ user, busy, login, signup, logout }), [user, busy]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
