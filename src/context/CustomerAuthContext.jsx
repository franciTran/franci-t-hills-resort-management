import { createContext, useContext, useEffect, useState } from "react";

const CustomerAuthContext = createContext(null);

async function accountRequest(path, body) {
  const response = await fetch(`/api/customer/${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin",
    body: JSON.stringify(body),
  });
  const data = await response.json();
  return { response, data };
}

export function CustomerAuthProvider({ children }) {
  const [customer, setCustomer] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/customer/me", { credentials: "same-origin", signal: controller.signal })
      .then((response) => response.ok ? response.json() : null)
      .then((data) => setCustomer(data?.customer || null))
      .catch((error) => { if (error.name !== "AbortError") setCustomer(null); })
      .finally(() => { if (!controller.signal.aborted) setIsLoading(false); });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const refresh = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const response = await fetch("/api/customer/me", { credentials: "same-origin" });
        if (response.ok) setCustomer((await response.json()).customer);
        else if (response.status === 401) setCustomer(null);
      } catch { /* Keep the last known account during a transient connection failure. */ }
    };
    const timer = window.setInterval(refresh, 30_000);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => { window.clearInterval(timer); window.removeEventListener("focus", refresh); document.removeEventListener("visibilitychange", refresh); };
  }, []);

  const register = async (name, email, password) => {
    try {
      const { response, data } = await accountRequest("register", { name, email, password });
      if (!response.ok) return { success: false, message: data.message };
      setCustomer(data.customer);
      return { success: true, message: "" };
    } catch {
      return { success: false, message: "Không thể kết nối hệ thống. Vui lòng thử lại." };
    }
  };

  const login = async (email, password) => {
    try {
      const { response, data } = await accountRequest("login", { email, password });
      if (!response.ok) return { success: false, message: data.message };
      setCustomer(data.customer);
      return { success: true, message: "" };
    } catch {
      return { success: false, message: "Không thể kết nối hệ thống. Vui lòng thử lại." };
    }
  };

  const logout = async () => {
    const response = await fetch("/api/customer/logout", { method: "POST", credentials: "same-origin" });
    if (!response.ok) throw new Error("Could not sign out.");
    setCustomer(null);
  };

  const updateProfile = async (changes) => {
    const response = await fetch("/api/customer/me", { method: "PATCH", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify(changes) });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message);
    setCustomer(data.customer);
  };

  return (
    <CustomerAuthContext.Provider value={{ customer, isAuthenticated: Boolean(customer), isLoading, login, register, logout, updateProfile }}>
      {children}
    </CustomerAuthContext.Provider>
  );
}

export function useCustomerAuth() {
  const context = useContext(CustomerAuthContext);
  if (!context) throw new Error("useCustomerAuth must be used inside CustomerAuthProvider");
  return context;
}
