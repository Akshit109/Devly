import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  ShieldAlert,
  Mail,
  ArrowLeft,
  LoaderCircle,
} from "lucide-react";

import { supabase } from "../lib/supabase";

const DEFAULT_MESSAGE =
  "Your Devly account has been banned. Please contact the admin for assistance.";

export default function Banned() {
  const location = useLocation();
  const navigate = useNavigate();

  const [message, setMessage] = useState(
    location.state?.message || DEFAULT_MESSAGE
  );

  const [loading, setLoading] = useState(
    !location.state?.message
  );

  useEffect(() => {
    let mounted = true;

    async function checkBan() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      /*
       * If the login flow already signed the user out,
       * we already have the message from location.state.
       */
      if (!user) {
        if (mounted) {
          setLoading(false);
        }

        return;
      }

      const { data, error } = await supabase
        .from("profiles")
        .select("is_banned, ban_message")
        .eq("id", user.id)
        .maybeSingle();

      if (!mounted) return;

      if (error) {
        setLoading(false);
        return;
      }

      if (!data?.is_banned) {
        navigate("/app/discover", {
          replace: true,
        });

        return;
      }

      setMessage(
        data.ban_message || DEFAULT_MESSAGE
      );

      setLoading(false);
    }

    checkBan();

    return () => {
      mounted = false;
    };
  }, [navigate]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0A0A0A] text-white">
        <LoaderCircle
          size={24}
          className="animate-spin text-[#BDFF00]"
        />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0A0A0A] px-4 text-white">
      <div className="w-full max-w-lg rounded-3xl border border-red-500/20 bg-[#090909] p-8 text-center shadow-2xl sm:p-10">

        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl border border-red-500/20 bg-red-500/[0.06]">
          <ShieldAlert
            size={30}
            className="text-red-400"
          />
        </div>

        <p className="mb-2 text-xs font-black uppercase tracking-[0.25em] text-red-400">
          Account restricted
        </p>

        <h1 className="text-3xl font-black italic uppercase">
          You're banned
        </h1>

        <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.02] p-5">
          <p className="text-sm leading-6 text-white/60">
            {message}
          </p>
        </div>

        <div className="mt-6 flex flex-col gap-3">
          <a
            href="mailto:jaiswalakshit4@gmail.com"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#BDFF00] px-5 py-3 text-xs font-black uppercase tracking-wider text-black transition hover:bg-[#caff33]"
          >
            <Mail size={16} />
            Contact Admin
          </a>

          <button
            type="button"
            onClick={() => navigate("/")}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 px-5 py-3 text-xs font-bold uppercase tracking-wider text-white/50 transition hover:bg-white/[0.04] hover:text-white"
          >
            <ArrowLeft size={16} />
            Back to Landing
          </button>
        </div>

        <p className="mt-7 text-[11px] text-white/20">
          If you believe this action was made in error, please
          contact the Devly administrator.
        </p>
      </div>
    </div>
  );
}