// src/pages/app/Matches.jsx

import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  BriefcaseBusiness,
  Heart,
  Loader2,
  MapPin,
  MessageCircle,
  RefreshCw,
  X,
} from "lucide-react";

import { supabase } from "../../lib/supabase";
import ProfileAvatar from "../../components/common/ProfileAvatar";

export default function Matches() {
  const navigate = useNavigate();

  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] =
    useState(false);
  const [error, setError] = useState("");

  async function loadMatches(showRefresh = false) {
    if (showRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");

    try {
      const {
        data,
        error: matchesError,
      } = await supabase.rpc(
        "get_my_matches"
      );

      if (matchesError) {
        throw matchesError;
      }

      setMatches(
        Array.isArray(data) ? data : []
      );
    } catch (loadError) {
      console.error(
        "Failed to load matches:",
        loadError
      );

      setError(
        loadError?.message ||
          "Couldn't load your matches."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    loadMatches();
  }, []);

  function openChat(match) {
    if (!match?.conversation_id) {
      setError(
        "This match doesn't have a conversation yet. Please refresh and try again."
      );
      return;
    }

    navigate(
      `/app/messages/${match.conversation_id}`
    );
  }

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-white">
      {/* HEADER */}

      <header className="border-b border-white/10 bg-[#090909]/95 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-5 sm:px-6 lg:px-8">
          <div>
            <p className="text-[9px] font-black uppercase tracking-[0.25em] text-[#BDFF00]">
              Devly
            </p>

            <h1 className="mt-1 text-2xl font-black italic uppercase tracking-tight">
              Matches
            </h1>

            <p className="mt-1 text-[10px] text-white/30">
              People you both liked.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="hidden items-center gap-2 rounded-xl border border-white/10 bg-white/[0.02] px-3 py-2 sm:flex">
              <Heart
                size={13}
                className="text-[#BDFF00]"
                fill="currentColor"
              />

              <span className="text-[9px] font-black uppercase tracking-wider text-white/40">
                {matches.length}{" "}
                {matches.length === 1
                  ? "match"
                  : "matches"}
              </span>
            </div>

            <button
              type="button"
              onClick={() =>
                loadMatches(true)
              }
              disabled={
                loading || refreshing
              }
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.03] text-white/40 transition hover:border-[#BDFF00]/30 hover:text-[#BDFF00] disabled:opacity-40"
              aria-label="Refresh matches"
            >
              <RefreshCw
                size={15}
                className={
                  refreshing
                    ? "animate-spin"
                    : ""
                }
              />
            </button>
          </div>
        </div>
      </header>

      {/* CONTENT */}

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {error && (
          <div className="mb-5 flex items-start justify-between gap-3 rounded-2xl border border-red-400/20 bg-red-400/[0.04] px-4 py-3">
            <p className="text-[10px] leading-5 text-red-200">
              {error}
            </p>

            <button
              type="button"
              onClick={() =>
                setError("")
              }
              className="text-red-200/50 hover:text-red-200"
            >
              <X size={14} />
            </button>
          </div>
        )}

        {loading ? (
          <div className="flex min-h-[65vh] items-center justify-center rounded-3xl border border-white/10 bg-[#090909]">
            <div className="flex flex-col items-center gap-3">
              <Loader2
                size={28}
                className="animate-spin text-[#BDFF00]"
              />

              <p className="text-[9px] font-black uppercase tracking-[0.2em] text-white/30">
                Loading matches
              </p>
            </div>
          </div>
        ) : matches.length === 0 ? (
          <div className="flex min-h-[65vh] items-center justify-center rounded-3xl border border-white/10 bg-[#090909] p-8">
            <div className="max-w-md text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-[#BDFF00]/20 bg-[#BDFF00]/[0.05]">
                <Heart
                  size={28}
                  className="text-[#BDFF00]"
                />
              </div>

              <p className="mt-6 text-[9px] font-black uppercase tracking-[0.25em] text-[#BDFF00]">
                No matches yet
              </p>

              <h2 className="mt-2 text-3xl font-black italic uppercase tracking-tight">
                Keep swiping
              </h2>

              <p className="mt-3 text-sm leading-6 text-white/35">
                When you and another
                developer like each other,
                your match will appear here.
              </p>

              <Link
                to="/app/discover"
                className="mt-6 inline-flex rounded-xl bg-[#BDFF00] px-5 py-3 text-[9px] font-black uppercase tracking-wider text-black transition hover:bg-[#d4ff55]"
              >
                Discover People
              </Link>
            </div>
          </div>
        ) : (
          <div>
            <div className="mb-5">
              <p className="text-[9px] font-black uppercase tracking-[0.2em] text-[#BDFF00]">
                Mutual
              </p>

              <h2 className="mt-1 text-xl font-black italic uppercase">
                Your matches
              </h2>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {matches.map((match) => (
                <MatchCard
                  key={match.id}
                  match={match}
                  onChat={() =>
                    openChat(match)
                  }
                />
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

function MatchCard({
  match,
  onChat,
}) {
  const lookingFor =
    Array.isArray(match.looking_for)
      ? match.looking_for
      : [];

  return (
    <article className="overflow-hidden rounded-3xl border border-white/10 bg-[#090909]">
      {/* IMAGE */}

      <div className="relative aspect-[4/3] overflow-hidden bg-black">
        <ProfileAvatar
          path={
            match.profile_image_path
          }
          name={match.name}
          size="2xl"
          rounded="square"
          className="h-full w-full rounded-none border-0"
        />

        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black via-black/10 to-transparent" />

        <div className="absolute bottom-0 inset-x-0 p-4">
          <div className="flex items-end gap-2">
            <h3 className="truncate text-2xl font-black italic uppercase tracking-tight">
              {match.name}
            </h3>

            {match.age && (
              <span className="mb-0.5 text-base font-bold text-white/50">
                {match.age}
              </span>
            )}
          </div>

          {match.username && (
            <p className="mt-0.5 text-[10px] font-bold text-[#BDFF00]">
              @{match.username}
            </p>
          )}
        </div>
      </div>

      {/* BODY */}

      <div className="p-4">
        {match.role && (
          <div className="flex items-center gap-2 text-[9px] font-semibold text-white/40">
            <BriefcaseBusiness
              size={12}
              className="text-white/25"
            />

            {match.role}
          </div>
        )}

        {match.city && (
          <div className="mt-2 flex items-center gap-2 text-[9px] font-semibold text-white/40">
            <MapPin
              size={12}
              className="text-white/25"
            />

            {match.city}
          </div>
        )}

        {match.college_company && (
          <p className="mt-3 text-[10px] text-white/30">
            {match.college_company}
          </p>
        )}

        {lookingFor.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {lookingFor
              .slice(0, 3)
              .map((item) => (
                <span
                  key={item}
                  className="rounded-lg border border-[#BDFF00]/15 bg-[#BDFF00]/[0.04] px-2 py-1 text-[8px] font-bold text-[#BDFF00]"
                >
                  {item}
                </span>
              ))}
          </div>
        )}

        <button
          type="button"
          onClick={onChat}
          disabled={!match.conversation_id}
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#BDFF00] py-3 text-[9px] font-black uppercase tracking-wider text-black transition hover:bg-[#d4ff55] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <MessageCircle
            size={13}
          />

          {match.conversation_id
            ? "Message"
            : "Chat unavailable"}

          {match.conversation_id && (
            <ArrowRight size={12} />
          )}
        </button>
      </div>
    </article>
  );
}