import { createContext, useContext, useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";

const AdminAuthContext = createContext(null);
const avatarKey = "franci-admin-avatar";

export function AdminAuthProvider({ children }) {
  const [adminUser, setAdminUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [gate, setGate] = useState(null);
  const { pathname } = useLocation();
  const previousPath = useRef(pathname);

  const isProtectedAdminPath = (path) => path === "/admin" || (path.startsWith("/admin/") && !["/admin/login", "/admin/pin", "/admin/forgot-password", "/admin/reset-password"].includes(path));

  useEffect(() => {
    const wasInside = isProtectedAdminPath(previousPath.current);
    const isInside = isProtectedAdminPath(pathname);
    previousPath.current = pathname;
    if (wasInside && !isInside && adminUser && gate?.pinConfigured) {
      setGate((current) => current ? { ...current, unlocked: false } : current);
      void fetch("/api/admin/lock", { method: "POST", credentials: "same-origin", keepalive: true });
    }
  }, [pathname, adminUser, gate?.pinConfigured]);

  useEffect(() => {
    if (!adminUser || !gate?.pinConfigured || !gate?.unlocked || !isProtectedAdminPath(pathname)) return undefined;
    const lockOnLeave = () => navigator.sendBeacon("/api/admin/lock");
    window.addEventListener("pagehide", lockOnLeave);
    return () => window.removeEventListener("pagehide", lockOnLeave);
  }, [pathname, adminUser, gate?.pinConfigured, gate?.unlocked]);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/admin/me", { credentials: "same-origin", signal: controller.signal })
      .then((response) => response.ok ? response.json() : null)
      .then((data) => { setAdminUser(data?.admin ? { ...data.admin, avatar: localStorage.getItem(avatarKey) || "" } : null); setGate(data?.gate || null); })
      .catch((error) => { if (error.name !== "AbortError") { setAdminUser(null); setGate(null); } })
      .finally(() => { if (!controller.signal.aborted) setIsLoading(false); });
    return () => controller.abort();
  }, []);

  const login = async (email, password) => {
    try {
      const response = await fetch("/api/admin/login", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ email, password }) });
      const data = await response.json();
      if (!response.ok) return { success: false, message: data.message };
      setAdminUser({ ...data.admin, avatar: localStorage.getItem(avatarKey) || "" });
      setGate(data.gate);
      return { success: true };
    } catch {
      return { success: false, message: "Không thể kết nối hệ thống." };
    }
  };

  const setPin = async (pin) => {
    const response = await fetch("/api/admin/pin/setup", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pin }) });
    const data = await response.json();
    if (response.status === 401) { setAdminUser(null); setGate(null); }
    if (!response.ok) return { success: false, message: data.message, code: data.code };
    setGate(data.gate);
    return { success: true };
  };

  const unlock = async (pin) => {
    const response = await fetch("/api/admin/pin/unlock", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pin }) });
    const data = await response.json();
    if (response.status === 401 && data.code !== "PIN_INCORRECT") { setAdminUser(null); setGate(null); }
    if (!response.ok) return { success: false, message: data.message, code: data.code };
    setGate(data.gate);
    return { success: true };
  };

  const updateProfile = async (changes) => {
    if (typeof changes.avatar === "string") {
      if (changes.avatar) localStorage.setItem(avatarKey, changes.avatar);
      else localStorage.removeItem(avatarKey);
      setAdminUser((current) => current ? { ...current, avatar: changes.avatar } : current);
    }
    if (typeof changes.name === "string") {
      const response = await fetch("/api/admin/me", { method: "PATCH", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ name: changes.name }) });
      if (!response.ok) throw new Error((await response.json()).message);
      const { admin } = await response.json();
      setAdminUser((current) => ({ ...current, ...admin }));
    }
  };

  const logout = async () => {
    const response = await fetch("/api/admin/logout", { method: "POST", credentials: "same-origin" });
    if (!response.ok) throw new Error("Could not sign out.");
    setAdminUser(null);
    setGate(null);
  };

  return <AdminAuthContext.Provider value={{ isAuthenticated: Boolean(adminUser), isLoading, adminUser, gate, login, logout, updateProfile, setPin, unlock }}>{children}</AdminAuthContext.Provider>;
}

export function useAdminAuth() {
  const context = useContext(AdminAuthContext);
  if (!context) throw new Error("useAdminAuth must be used inside AdminAuthProvider");
  return context;
}
