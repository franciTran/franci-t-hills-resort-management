import Translate from "./Translate";

import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useCustomerAuth } from "../context/CustomerAuthContext";

function ProtectedCustomerRoute() {
  const { isAuthenticated, isLoading } = useCustomerAuth();
  const location = useLocation();

  if (isLoading) return <p role="status" className="min-h-screen bg-[#F3F0E8] p-8 text-[#1B2B21]"><Translate>Loading account…</Translate></p>;

  if (!isAuthenticated) {
    return (
      <Navigate
        to="/login"
        state={{ from: `${location.pathname}${location.search}`, ...location.state }}
        replace
      />
    );
  }

  return <Outlet />;
}

export default ProtectedCustomerRoute;
