import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import { supabase } from "../lib/supabase";

const AuthContext = createContext(null);

const DEFAULT_BAN_MESSAGE =
  "Your Devly account has been banned. Please contact the admin for assistance.";

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);

  const [loading, setLoading] = useState(true);
  const [profileLoading, setProfileLoading] = useState(false);

  async function loadProfile(currentUser) {
    if (!currentUser) {
      setProfile(null);
      return null;
    }

    setProfileLoading(true);

    try {
      const {
        data,
        error,
      } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", currentUser.id)
        .maybeSingle();

      if (error) {
        console.error(
          "Failed to load profile:",
          error
        );

        setProfile(null);

        return null;
      }

      setProfile(data || null);

      return data || null;
    } finally {
      setProfileLoading(false);
    }
  }

  useEffect(() => {
    let mounted = true;

    async function initializeAuth() {
      try {
        const {
          data: { session: currentSession },
          error,
        } = await supabase.auth.getSession();

        if (error) {
          throw error;
        }

        if (!mounted) return;

        const currentUser =
          currentSession?.user || null;

        /*
         * Keep the real Supabase session.
         *
         * We do NOT consider the user fully authenticated
         * until their email has been confirmed.
         */
        setSession(currentSession);
        setUser(currentUser);

        if (currentUser) {
          await loadProfile(currentUser);
        } else {
          setProfile(null);
        }
      } catch (error) {
        console.error(
          "Failed to initialize authentication:",
          error
        );

        if (mounted) {
          setSession(null);
          setUser(null);
          setProfile(null);
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    initializeAuth();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      async (_event, nextSession) => {
        if (!mounted) return;

        const nextUser =
          nextSession?.user || null;

        setSession(nextSession);
        setUser(nextUser);

        if (nextUser) {
          await loadProfile(nextUser);
        } else {
          setProfile(null);
        }

        setLoading(false);
      }
    );

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  async function refreshProfile() {
    if (!user) {
      return null;
    }

    return loadProfile(user);
  }

  /*
   * This is the ONLY check used to determine
   * whether the email has actually been confirmed.
   */
  const isEmailVerified =
    !!user?.email_confirmed_at;

  /*
   * A user is considered authenticated by Devly
   * only when both conditions are true:
   *
   * 1. Supabase session exists
   * 2. Email has been confirmed
   */
  const isAuthenticated =
    !!session && isEmailVerified;

  const isProfileComplete =
    !!profile?.profile_completed;

  const isBanned =
    profile?.is_banned === true;

  const banMessage =
    profile?.ban_message ||
    DEFAULT_BAN_MESSAGE;

  const value = useMemo(
    () => ({
      session,
      user,
      profile,

      loading,
      profileLoading,

      refreshProfile,

      isAuthenticated,
      isEmailVerified,
      isProfileComplete,

      isBanned,
      banMessage,
    }),
    [
      session,
      user,
      profile,

      loading,
      profileLoading,

      isAuthenticated,
      isEmailVerified,
      isProfileComplete,

      isBanned,
      banMessage,
    ]
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used inside an AuthProvider."
    );
  }

  return context;
}