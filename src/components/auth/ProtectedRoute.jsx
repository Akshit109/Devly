import {
  Navigate,
  Outlet,
  useLocation,
} from "react-router-dom";

import { useAuth } from "../../context/AuthContext";

export default function ProtectedRoute({
  requireCompletedProfile = false,
}) {
  const {
    loading,
    profileLoading,
    user,
    isAuthenticated,
    isEmailVerified,
    isProfileComplete,
    isBanned,
  } = useAuth();

  const location = useLocation();

  /*
   * Wait for Supabase authentication to initialize.
   */
  if (loading) {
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

  /*
   * There is a Supabase user, but the email hasn't
   * been confirmed.
   *
   * Never allow an unverified user into onboarding
   * or the application.
   */
  if (user && !isEmailVerified) {
    return (
      <Navigate
        to="/verify-email"
        replace
        state={{
          email: user.email || "",
        }}
      />
    );
  }

  /*
   * No authenticated and verified user.
   */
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

  /*
   * Profile may still be loading.
   */
  if (profileLoading) {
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

  /*
   * Banned users go to the banned page.
   */
  if (isBanned) {
    return (
      <Navigate
        to="/banned"
        replace
      />
    );
  }

  /*
   * Only protected app routes that explicitly require
   * a completed profile should redirect to onboarding.
   */
  if (
    requireCompletedProfile &&
    !isProfileComplete
  ) {
    return (
      <Navigate
        to="/onboarding"
        replace
      />
    );
  }

  return <Outlet />;
}