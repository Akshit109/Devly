import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
} from "react-router-dom";

import {
  AuthProvider,
  useAuth,
} from "../context/AuthContext";

import AppLayout from "../layouts/AppLayout";

import AdminGuard from "../pages/admin/AdminGuard";
import AdminPanel from "../pages/admin/AdminPanel";

import Landing from "../pages/Landing";
import Login from "../pages/Login";
import Signup from "../pages/Signup";
import VerifyEmail from "../pages/VerifyEmail";
import Onboarding from "../pages/Onboarding";
import Banned from "../pages/Banned";

import Discover from "../pages/app/Discover";
import Likes from "../pages/app/Likes";
import Matches from "../pages/app/Matches";
import Messages from "../pages/app/Messages";
import Chat from "../pages/app/Chat";
import Profile from "../pages/app/Profile";
import EditProfile from "../pages/app/EditProfile";
import Notifications from "../pages/app/Notifications";
import Settings from "../pages/app/Settings";

import ProtectedRoute from "../components/auth/ProtectedRoute";

function AuthenticatedRedirect() {
  const {
    loading,
    isAuthenticated,
    isProfileComplete,
    isBanned,
  } = useAuth();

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

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (isBanned) {
    return <Navigate to="/banned" replace />;
  }

  if (!isProfileComplete) {
    return <Navigate to="/onboarding" replace />;
  }

  return <Navigate to="/app/discover" replace />;
}

function AppRouter() {
  return (
    <Routes>
      {/* =========================
          PUBLIC ROUTES
      ========================== */}

      <Route
        path="/"
        element={<Landing />}
      />

      <Route
        path="/login"
        element={<Login />}
      />

      <Route
        path="/signup"
        element={<Signup />}
      />

      <Route
        path="/verify-email"
        element={<VerifyEmail />}
      />

      {/* =========================
          BANNED USER
      ========================== */}

      <Route
        path="/banned"
        element={<Banned />}
      />

      {/* =========================
          ADMIN
      ========================== */}

      <Route
        path="/admin"
        element={<AdminGuard />}
      >
        <Route
          index
          element={<AdminPanel />}
        />
      </Route>

      {/* =========================
          AUTHENTICATED ONBOARDING
      ========================== */}

      <Route element={<ProtectedRoute />}>
        <Route
          path="/onboarding"
          element={<Onboarding />}
        />
      </Route>

      {/* =========================
          PROTECTED APP
      ========================== */}

      <Route
        element={
          <ProtectedRoute
            requireCompletedProfile
          />
        }
      >
        <Route
          path="/app"
          element={<AppLayout />}
        >
          <Route
            index
            element={
              <Navigate
                to="/app/discover"
                replace
              />
            }
          />

          <Route
            path="discover"
            element={<Discover />}
          />

          <Route
            path="likes"
            element={<Likes />}
          />

          <Route
            path="matches"
            element={<Matches />}
          />

          <Route
            path="messages"
            element={<Messages />}
          />

          <Route
            path="messages/:conversationId"
            element={<Chat />}
          />

          <Route
            path="profile"
            element={<Profile />}
          />

          <Route
            path="profile/edit"
            element={<EditProfile />}
          />

          <Route
            path="notifications"
            element={<Notifications />}
          />

          <Route
            path="settings"
            element={<Settings />}
          />
        </Route>
      </Route>

      {/* =========================
          FALLBACK
      ========================== */}

      <Route
        path="*"
        element={<AuthenticatedRedirect />}
      />
    </Routes>
  );
}

export default function AppRoutes() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRouter />
      </AuthProvider>
    </BrowserRouter>
  );
}