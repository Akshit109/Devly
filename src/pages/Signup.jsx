import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  GitBranch,
  Mail,
  User,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";

import AuthLayout from "../layouts/AuthLayout";
import { signUpWithEmail } from "../services/auth";
import { supabase } from "../lib/supabase";

export default function Signup() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
  });

  const [showPassword, setShowPassword] =
    useState(false);

  const [loading, setLoading] =
    useState(false);

  const [oauthLoading, setOauthLoading] =
    useState("");

  const [error, setError] =
    useState("");

  function handleChange(e) {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    if (error) {
      setError("");
    }
  }

  async function handleSignup(e) {
    e.preventDefault();

    setError("");

    const name = form.name.trim();
    const email = form.email.trim().toLowerCase();
    const password = form.password;

    /*
     * Basic validation
     */
    if (!name) {
      setError("Please enter your name.");
      return;
    }

    if (!email) {
      setError("Please enter your email.");
      return;
    }

    if (!password) {
      setError("Please enter a password.");
      return;
    }

    if (password.length < 6) {
      setError(
        "Password must be at least 6 characters."
      );
      return;
    }

    try {
      setLoading(true);

      /*
       * signUpWithEmail clears any previous Supabase
       * session before creating this new account.
       */
      const data = await signUpWithEmail({
        name,
        email,
        password,
      });

      console.log(
        "========== DEVLY SIGNUP =========="
      );

      console.log(
        "Signup user:",
        data?.user
      );

      console.log(
        "Signup email:",
        data?.user?.email
      );

      console.log(
        "Signup session:",
        data?.session
      );

      console.log(
        "================================="
      );

      /*
       * Supabase should always return a user
       * when signup succeeds.
       */
      if (!data?.user) {
        throw new Error(
          "Account could not be created. Please try again."
        );
      }

      /*
       * IMPORTANT:
       *
       * Always use the email that was entered into
       * THIS signup form when going to VerifyEmail.
       *
       * Do not take the email from AuthContext or
       * another existing session.
       */
      navigate("/verify-email", {
        replace: true,
        state: {
          email,
        },
      });
    } catch (err) {
      console.error(
        "Signup error:",
        err
      );

      let message =
        "Unable to create your account. Please try again.";

      if (err?.message) {
        message = err.message;
      }

      /*
       * Make common Supabase errors more user-friendly.
       */
      if (
        err?.message
          ?.toLowerCase()
          .includes("user already registered")
      ) {
        message =
          "An account with this email already exists. Please log in instead.";
      }

      if (
        err?.message
          ?.toLowerCase()
          .includes("password should be at least")
      ) {
        message =
          "Password must be at least 6 characters.";
      }

      if (
        err?.message
          ?.toLowerCase()
          .includes("invalid email")
      ) {
        message =
          "Please enter a valid email address.";
      }

      setError(message);
    } finally {
      setLoading(false);
    }
  }

  async function handleOAuth(provider) {
    try {
      setError("");
      setOauthLoading(provider);

      /*
       * Clear any existing session before starting
       * OAuth signup/login.
       */
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (session) {
        await supabase.auth.signOut();
      }

      const {
        error: oauthError,
      } = await supabase.auth.signInWithOAuth({
        provider,

        options: {
          redirectTo:
            `${window.location.origin}/onboarding`,
        },
      });

      if (oauthError) {
        throw oauthError;
      }
    } catch (err) {
      console.error(
        `${provider} OAuth error:`,
        err
      );

      setError(
        err?.message ||
          `Unable to continue with ${provider}.`
      );

      setOauthLoading("");
    }
  }

  return (
    <AuthLayout>
      <div className="w-full max-w-md">

        {/* Back */}
        <Link
          to="/"
          className="mb-8 inline-flex items-center gap-2 text-sm text-white/40 transition hover:text-white"
        >
          <ArrowLeft size={16} />

          Back
        </Link>

        {/* Header */}
        <div className="mb-8">
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.25em] text-[#BDFF00]">
            Join Devly
          </p>

          <h1 className="text-4xl font-black italic uppercase leading-none tracking-tight text-white sm:text-5xl">
            BUILD
            <br />
            YOUR NETWORK.
          </h1>

          <p className="mt-5 text-sm leading-6 text-white/40">
            Find developers, designers, founders
            and builders who match your stack.
          </p>
        </div>

        {/* Error */}
        {error && (
          <div className="mb-5 border border-red-500/20 bg-red-500/5 px-4 py-3 text-sm leading-5 text-red-400">
            {error}
          </div>
        )}

        {/* Signup Form */}
        <form
          onSubmit={handleSignup}
          className="space-y-4"
        >

          {/* Name */}
          <div>
            <label
              htmlFor="name"
              className="mb-2 block text-[10px] font-bold uppercase tracking-[0.2em] text-white/35"
            >
              Name
            </label>

            <div className="relative">
              <User
                size={17}
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-white/25"
              />

              <input
                id="name"
                name="name"
                type="text"
                autoComplete="name"
                placeholder="Your name"
                value={form.name}
                onChange={handleChange}
                disabled={loading}
                className="h-13 w-full border border-white/10 bg-white/[0.03] pl-11 pr-4 text-sm text-white outline-none transition placeholder:text-white/20 focus:border-[#BDFF00]/50 disabled:cursor-not-allowed disabled:opacity-50"
              />
            </div>
          </div>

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
                autoComplete="email"
                placeholder="you@example.com"
                value={form.email}
                onChange={handleChange}
                disabled={loading}
                className="h-13 w-full border border-white/10 bg-white/[0.03] pl-11 pr-4 text-sm text-white outline-none transition placeholder:text-white/20 focus:border-[#BDFF00]/50 disabled:cursor-not-allowed disabled:opacity-50"
              />
            </div>
          </div>

          {/* Password */}
          <div>
            <label
              htmlFor="password"
              className="mb-2 block text-[10px] font-bold uppercase tracking-[0.2em] text-white/35"
            >
              Password
            </label>

            <div className="relative">
              <input
                id="password"
                name="password"
                type={
                  showPassword
                    ? "text"
                    : "password"
                }
                autoComplete="new-password"
                placeholder="Create a password"
                value={form.password}
                onChange={handleChange}
                disabled={loading}
                className="h-13 w-full border border-white/10 bg-white/[0.03] px-4 pr-12 text-sm text-white outline-none transition placeholder:text-white/20 focus:border-[#BDFF00]/50 disabled:cursor-not-allowed disabled:opacity-50"
              />

              <button
                type="button"
                onClick={() =>
                  setShowPassword(
                    (previous) =>
                      !previous
                  )
                }
                disabled={loading}
                className="absolute right-0 top-0 flex h-13 w-12 items-center justify-center text-white/25 transition hover:text-white disabled:cursor-not-allowed"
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

            <p className="mt-2 text-[10px] text-white/20">
              Minimum 6 characters
            </p>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={
              loading ||
              !!oauthLoading
            }
            className="group flex h-13 w-full items-center justify-center gap-3 bg-[#BDFF00] px-5 text-sm font-black uppercase tracking-wide text-black transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? (
              <>
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-black/20 border-t-black" />

                Creating Account...
              </>
            ) : (
              <>
                Create Account

                <ArrowRight
                  size={18}
                  className="transition-transform group-hover:translate-x-1"
                />
              </>
            )}
          </button>
        </form>

        {/* Divider */}
        <div className="my-7 flex items-center gap-4">
          <div className="h-px flex-1 bg-white/10" />

          <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/20">
            Or continue with
          </span>

          <div className="h-px flex-1 bg-white/10" />
        </div>

        {/* OAuth */}
        <div className="grid grid-cols-2 gap-3">

          {/* Google */}
          <button
            type="button"
            onClick={() =>
              handleOAuth("google")
            }
            disabled={
              loading ||
              !!oauthLoading
            }
            className="flex h-12 items-center justify-center gap-2 border border-white/10 bg-white/[0.02] text-xs font-bold uppercase tracking-wider text-white/60 transition hover:border-white/20 hover:bg-white/[0.05] hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            {oauthLoading === "google" ? (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/10 border-t-white" />
            ) : (
              <span className="text-base font-bold">
                G
              </span>
            )}

            Google
          </button>

          {/* GitHub */}
          <button
            type="button"
            onClick={() =>
              handleOAuth("github")
            }
            disabled={
              loading ||
              !!oauthLoading
            }
            className="flex h-12 items-center justify-center gap-2 border border-white/10 bg-white/[0.02] text-xs font-bold uppercase tracking-wider text-white/60 transition hover:border-white/20 hover:bg-white/[0.05] hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            {oauthLoading === "github" ? (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/10 border-t-white" />
            ) : (
              <GitBranch size={17} />
            )}

            GitHub
          </button>
        </div>

        {/* Login */}
        <p className="mt-8 text-center text-xs text-white/30">
          Already have an account?{" "}
          <Link
            to="/login"
            className="font-bold text-[#BDFF00] transition hover:text-white"
          >
            Log in
          </Link>
        </p>

        {/* Terms */}
        <p className="mt-5 text-center text-[10px] leading-5 text-white/15">
          By creating an account, you agree to
          use Devly responsibly and respectfully.
        </p>
      </div>
    </AuthLayout>
  );
}