import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  MailCheck,
  RefreshCw,
} from "lucide-react";
import {
  Link,
  useLocation,
  useNavigate,
} from "react-router-dom";

import AuthLayout from "../layouts/AuthLayout";
import { supabase } from "../lib/supabase";

export default function VerifyEmail() {
  const location = useLocation();
  const navigate = useNavigate();

  const email =
    location.state?.email || "";

  const [loading, setLoading] =
    useState(false);

  const [resending, setResending] =
    useState(false);

  const [message, setMessage] =
    useState("");

  const [error, setError] =
    useState("");

  /*
   * Check the ACTUAL email verification status.
   */
  const handleContinue = async () => {
  try {
    setLoading(true);
    setError("");

    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    console.log("========== DEVLY EMAIL CHECK ==========");
    console.log("User:", user);
    console.log("Email:", user?.email);
    console.log(
      "email_confirmed_at:",
      user?.email_confirmed_at
    );
    console.log(
      "confirmed_at:",
      user?.confirmed_at
    );
    console.log("=======================================");

    if (error) {
      console.error("getUser error:", error);
      throw error;
    }

    if (!user) {
      setError(
        "No authenticated user found."
      );
      return;
    }

    if (!user.email_confirmed_at) {
      setError(
        "Email is NOT verified yet."
      );
      return;
    }

    console.log(
      "EMAIL VERIFIED → GOING TO ONBOARDING"
    );

    navigate("/onboarding", {
      replace: true,
    });
  } catch (err) {
    console.error(err);

    setError(
      err?.message ||
        "Unable to check verification status."
    );
  } finally {
    setLoading(false);
  }
};

  /*
   * Resend confirmation email.
   */
  const handleResend = async () => {
    if (!email) {
      setError(
        "We don't have the email address. Please sign up again."
      );

      return;
    }

    try {
      setResending(true);
      setError("");
      setMessage("");

      const {
        error: resendError,
      } = await supabase.auth.resend({
        type: "signup",

        email,

        options: {
          emailRedirectTo: `${window.location.origin}/onboarding`,
        },
      });

      if (resendError) {
        throw resendError;
      }

      setMessage(
        "Verification email sent again. Check your inbox."
      );
    } catch (err) {
      console.error(
        "Resend verification error:",
        err
      );

      setError(
        err?.message ||
          "Unable to resend the verification email."
      );
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthLayout>
      <div className="w-full max-w-md">

        {/* Back */}
        <Link
          to="/signup"
          className="mb-8 inline-flex items-center gap-2 text-sm text-white/40 transition hover:text-white"
        >
          <ArrowLeft size={16} />
          Back to signup
        </Link>

        {/* Icon */}
        <div className="mb-7 flex h-16 w-16 items-center justify-center border border-[#BDFF00]/20 bg-[#BDFF00]/5 text-[#BDFF00]">
          <MailCheck size={28} />
        </div>

        {/* Heading */}
        <div>
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.25em] text-[#BDFF00]">
            Almost there
          </p>

          <h1 className="text-4xl font-black italic uppercase leading-none tracking-tight text-white sm:text-5xl">
            CHECK
            <br />
            YOUR INBOX.
          </h1>

          <p className="mt-5 text-sm leading-6 text-white/45">
            We sent a verification link to:
          </p>

          <p className="mt-2 break-all font-mono text-sm font-bold text-white">
            {email || "your email address"}
          </p>
        </div>

        {/* Information */}
        <div className="mt-8 border border-white/10 bg-white/[0.02] p-5">
          <p className="text-sm leading-6 text-white/50">
            Click the verification link in
            the email to confirm your account.
          </p>

          <p className="mt-3 text-sm leading-6 text-white/35">
            After clicking the link, come back
            here and press the button below.
          </p>
        </div>

        {/* Error */}
        {error && (
          <div className="mt-5 border border-red-500/20 bg-red-500/5 px-4 py-3 text-sm leading-5 text-red-400">
            {error}
          </div>
        )}

        {/* Success */}
        {message && (
          <div className="mt-5 border border-[#BDFF00]/20 bg-[#BDFF00]/5 px-4 py-3 text-sm leading-5 text-[#BDFF00]">
            {message}
          </div>
        )}

        {/* Continue */}
        <button
          type="button"
          onClick={handleContinue}
          disabled={
            loading || resending
          }
          className="group mt-8 flex h-13 w-full items-center justify-center gap-3 bg-[#BDFF00] px-5 text-sm font-black uppercase tracking-wide text-black transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? (
            "Checking..."
          ) : (
            <>
              I've Verified My Email

              <ArrowRight
                size={18}
                className="transition-transform group-hover:translate-x-1"
              />
            </>
          )}
        </button>

        {/* Resend */}
        <button
          type="button"
          onClick={handleResend}
          disabled={
            resending || loading
          }
          className="mt-4 flex w-full items-center justify-center gap-2 py-3 text-xs font-bold uppercase tracking-wider text-white/35 transition hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RefreshCw
            size={14}
            className={
              resending
                ? "animate-spin"
                : ""
            }
          />

          {resending
            ? "Sending..."
            : "Resend Verification Email"}
        </button>

        {/* Help */}
        <p className="mt-7 text-center text-[11px] leading-5 text-white/20">
          Don't see it? Check your spam or
          promotions folder.
        </p>
      </div>
    </AuthLayout>
  );
}