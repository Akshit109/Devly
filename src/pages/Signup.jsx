import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  GitBranch,
  Mail,
  User,
} from "lucide-react";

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

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [oauthLoading, setOauthLoading] = useState("");
  const [error, setError] = useState("");

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    if (error) {
      setError("");
    }
  };

  const handleSignup = async (e) => {
    e.preventDefault();

    setError("");

    const name = form.name.trim();
    const email = form.email.trim().toLowerCase();
    const password = form.password;

    if (!name) {
      setError("Enter your name.");
      return;
    }

    if (name.length < 2) {
      setError("Name must contain at least 2 characters.");
      return;
    }

    if (!email) {
      setError("Enter your email address.");
      return;
    }

    if (!email.includes("@")) {
      setError("Enter a valid email address.");
      return;
    }

    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    try {
      setLoading(true);

      const data = await signUpWithEmail({
        name,
        email,
        password,
      });

      /*
       * Supabase may return a user with no session when
       * email confirmation is enabled.
       */

      if (data?.user) {
        navigate("/verify-email", {
          replace: true,
          state: {
            email,
          },
        });

        return;
      }

      setError(
        "Your account could not be created. Please try again."
      );
    } catch (err) {
      console.error("Signup error:", err);

      setError(
        err?.message || "Unable to create your account."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleOAuth = async (provider) => {
    try {
      setError("");
      setOauthLoading(provider);

      const { error: oauthError } =
        await supabase.auth.signInWithOAuth({
          provider,
          options: {
            redirectTo: `${window.location.origin}/onboarding`,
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
            Create your account
          </p>

          <h1 className="text-4xl font-black italic uppercase leading-none tracking-tight text-white sm:text-5xl">
            JOIN
            <br />
            DEVLY.
          </h1>

          <p className="mt-4 max-w-sm text-sm leading-6 text-white/45">
            Build your profile. Find developers. Match on ideas.
          </p>
        </div>

        {/* Error */}
        {error && (
          <div className="mb-5 border border-red-500/20 bg-red-500/5 px-4 py-3 text-sm leading-5 text-red-400">
            {error}
          </div>
        )}

        {/* Form */}
        <form
          onSubmit={handleSignup}
          className="space-y-5"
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
                value={form.name}
                onChange={handleChange}
                placeholder="Your name"
                autoComplete="name"
                disabled={loading}
                className="h-12 w-full border border-white/10 bg-white/[0.03] pl-11 pr-4 text-sm text-white outline-none placeholder:text-white/20 transition focus:border-[#BDFF00]/50"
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
                type={showPassword ? "text" : "password"}
                value={form.password}
                onChange={handleChange}
                placeholder="Minimum 8 characters"
                autoComplete="new-password"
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
            disabled={loading || oauthLoading !== ""}
            className="group flex h-13 w-full items-center justify-center gap-3 bg-[#BDFF00] px-5 text-sm font-black uppercase tracking-wide text-black transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? (
              "Creating Account..."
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

        {/* Login */}
        <p className="mt-8 text-center text-sm text-white/35">
          Already have an account?{" "}
          <Link
            to="/login"
            className="font-bold text-[#BDFF00] transition hover:text-white"
          >
            Log in
          </Link>
        </p>

        {/* Terms */}
        <p className="mt-6 text-center text-[10px] leading-5 text-white/20">
          By creating an account, you agree to use Devly
          responsibly and respect other members.
        </p>
      </div>
    </AuthLayout>
  );
}