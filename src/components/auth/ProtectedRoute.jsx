import { Navigate, Outlet, useLocation } from "react-router-dom";

import { useAuth } from "../../context/AuthContext";

export default function ProtectedRoute({
  requireCompletedProfile = false,
}) {
  const {
    loading,
    profileLoading,
    isAuthenticated,
    isProfileComplete,
    isBanned,
  } = useAuth();

  const location = useLocation();

  if (loading || (isAuthenticated && profileLoading)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0A0A0A] text-white">
        <div className="flex flex-col items-center gap-4">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-white/10 border-t-[#BDFF00]" />

          <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-white/40">
            Loading Devly
          </p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to="/login"
        replace
        state={{
          from: location.pathname,
        }}
      />
    );
  }

  if (isBanned) {
    return (
      <Navigate
        to="/banned"
        replace
      />
    );
  }

  if (requireCompletedProfile && !isProfileComplete) {
    return (
      <Navigate
        to="/onboarding"
        replace
      />
    );
  }

  return <Outlet />;
}