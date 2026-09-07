import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  GitBranch,
  Mail,
  ShieldAlert,
} from "lucide-react";

import AuthLayout from "../layouts/AuthLayout";
import { signInWithEmail } from "../services/auth";
import { supabase } from "../lib/supabase";

const DEFAULT_BAN_MESSAGE =
  "Your Devly account has been banned. Please contact the admin for assistance.";

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({
    email: "",
    password: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [oauthLoading, setOauthLoading] = useState("");
  const [error, setError] = useState("");

  const [banMessage, setBanMessage] = useState("");

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    if (error) {
      setError("");
    }

    if (banMessage) {
      setBanMessage("");
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();

    setError("");
    setBanMessage("");

    const email = form.email.trim().toLowerCase();
    const password = form.password;

    if (!email) {
      setError("Enter your email address.");
      return;
    }

    if (!password) {
      setError("Enter your password.");
      return;
    }

    try {
      setLoading(true);

      /*
       * Authenticate first.
       */
      const data = await signInWithEmail({
        email,
        password,
      });

      if (!data?.user) {
        throw new Error("Login failed.");
      }

      /*
       * Immediately check whether the account is banned.
       *
       * This happens BEFORE navigating to /app.
       */
      const { data: profile, error: profileError } =
        await supabase
          .from("profiles")
          .select("is_banned, ban_message")
          .eq("id", data.user.id)
          .maybeSingle();

      if (profileError) {
        console.error(
          "Failed to check account status:",
          profileError
        );

        await supabase.auth.signOut();

        throw new Error(
          "Unable to verify your account status. Please try again."
        );
      }

      /*
       * BANNED ACCOUNT
       */
      if (profile?.is_banned === true) {
        const message =
          profile.ban_message || DEFAULT_BAN_MESSAGE;

        /*
         * Immediately terminate the authenticated session.
         */
        await supabase.auth.signOut();

        /*
         * Show the message directly on the login page.
         *
         * We intentionally DON'T redirect to /app.
         */
        setBanMessage(message);

        setError("");

        return;
      }

      /*
       * NORMAL ACCOUNT
       */
      const destination =
        location.state?.from || "/app/discover";

      navigate(destination, {
        replace: true,
      });
    } catch (err) {
      console.error("Login error:", err);

      const message = err?.message || "";

      if (
        message.toLowerCase().includes("email not confirmed")
      ) {
        setError(
          "Please verify your email before logging in."
        );
      } else {
        setError(
          message || "Invalid email or password."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const handleOAuth = async (provider) => {
    try {
      setError("");
      setBanMessage("");
      setOauthLoading(provider);

      const { error: oauthError } =
        await supabase.auth.signInWithOAuth({
          provider,
          options: {
            redirectTo: `${window.location.origin}/app/discover`,
          },
        });

      if (oauthError) {
        throw oauthError;
      }
    } catch (err) {
      console.error("OAuth error:", err);

      setError(
        err?.message ||
          `Unable to continue with ${provider}.`
      );

      setOauthLoading("");
    }
  };

  return (
    <AuthLayout>
      <div className="w-full max-w-md">
        {/* Back */}
        <Link
          to="/"
          className="mb-8 inline-flex items-center gap-2 text-sm text-white/40 transition hover:text-white"
        >
          <ArrowLeft size={16} />
          Back to home
        </Link>

        {/* Heading */}
        <div className="mb-8">
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.25em] text-[#BDFF00]">
            Welcome back
          </p>

          <h1 className="text-4xl font-black italic uppercase leading-none tracking-tight text-white sm:text-5xl">
            GET
            <br />
            BACK IN.
          </h1>

          <p className="mt-4 max-w-sm text-sm leading-6 text-white/45">
            Your next collaborator could already be
            waiting.
          </p>
        </div>

        
       

        {/* Banned message */}
        {banMessage && (
          <div className="mb-5 overflow-hidden border border-red-500/20 bg-red-500/[0.06]">
            <div className="flex items-start gap-3 px-4 py-4">
              <div className="mt-0.5 shrink-0">
                <ShieldAlert
                  size={18}
                  className="text-red-400"
                />
              </div>

              <div>
                <p className="text-xs font-black uppercase tracking-wider text-red-300">
                  Account banned
                </p>

                <p className="mt-1 text-sm leading-5 text-red-300/80">
                  {banMessage}
                </p>
              </div>
            </div>

            <div className="border-t border-red-500/10 px-4 py-3">
              <a
                href="mailto:jaiswalakshit4@gmail.com"
                className="text-xs font-bold uppercase tracking-wider text-red-300 transition hover:text-white"
              >
                Contact Admin →
              </a>
            </div>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="mb-5 border border-red-500/20 bg-red-500/5 px-4 py-3 text-sm leading-5 text-red-400">
            {error}
          </div>
        )}

        {/* Form */}
        <form
          onSubmit={handleLogin}
          className="space-y-5"
        >
          {/* Email */}
          <div>
            <label
              htmlFor="email"
              className="mb-2 block text-[10px] font-bold uppercase tracking-[0.2em] text-white/35"
            >
              Email
            </label>

            <div className="relative">
              <Mail
                size={17}
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-white/25"
              />

              <input
                id="email"
                name="email"
                type="email"
                value={form.email}
                onChange={handleChange}
                placeholder="you@example.com"
                autoComplete="email"
                disabled={loading}
                className="h-12 w-full border border-white/10 bg-white/[0.03] pl-11 pr-4 text-sm text-white outline-none placeholder:text-white/20 transition focus:border-[#BDFF00]/50"
              />
            </div>
          </div>

          {/* Password */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <label
                htmlFor="password"
                className="block text-[10px] font-bold uppercase tracking-[0.2em] text-white/35"
              >
                Password
              </label>

              <button
                type="button"
                onClick={() =>
                  setError(
                    "Password reset will be available soon."
                  )
                }
                className="text-[10px] font-bold uppercase tracking-wider text-white/30 transition hover:text-[#BDFF00]"
              >
                Forgot password?
              </button>
            </div>

            <div className="relative">
              <input
                id="password"
                name="password"
                type={
                  showPassword ? "text" : "password"
                }
                value={form.password}
                onChange={handleChange}
                placeholder="Your password"
                autoComplete="current-password"
                disabled={loading}
                className="h-12 w-full border border-white/10 bg-white/[0.03] px-4 pr-12 text-sm text-white outline-none placeholder:text-white/20 transition focus:border-[#BDFF00]/50"
              />

              <button
                type="button"
                onClick={() =>
                  setShowPassword((value) => !value)
                }
                className="absolute right-3 top-1/2 -translate-y-1/2 p-2 text-white/30 transition hover:text-white"
                aria-label={
                  showPassword
                    ? "Hide password"
                    : "Show password"
                }
              >
                {showPassword ? (
                  <EyeOff size={17} />
                ) : (
                  <Eye size={17} />
                )}
              </button>
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={
              loading || oauthLoading !== ""
            }
            className="group flex h-13 w-full items-center justify-center gap-3 bg-[#BDFF00] px-5 text-sm font-black uppercase tracking-wide text-black transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? (
              "Signing In..."
            ) : (
              <>
                Login

                <ArrowRight
                  size={18}
                  className="transition-transform group-hover:translate-x-1"
                />
              </>
            )}
          </button>
        </form>

        {/* Signup */}
        <p className="mt-8 text-center text-sm text-white/35">
          Don't have an account?{" "}
          <Link
            to="/signup"
            className="font-bold text-[#BDFF00] transition hover:text-white"
          >
            Create one
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
}