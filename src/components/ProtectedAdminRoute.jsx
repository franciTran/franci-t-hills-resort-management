
import { Navigate, Outlet } from "react-router-dom";
import { useAdminAuth } from "../context/AdminAuthContext";

function ProtectedAdminRoute() {
  const { isAuthenticated, isLoading, gate } = useAdminAuth();

  if (isLoading) return null;

  if (!isAuthenticated) {
    return <Navigate to="/admin/login" replace />;
  }

  if (!gate?.pinConfigured || !gate?.unlocked) return <Navigate to="/admin/pin" replace />;

  return <Outlet />;
}

export default ProtectedAdminRoute;
