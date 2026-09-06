// src/pages/app/Likes.jsx

import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  BriefcaseBusiness,
  Heart,
  Loader2,
  MapPin,
  RefreshCw,
  UserRound,
  X,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import { supabase } from "../../lib/supabase";
import ProfileAvatar from "../../components/common/ProfileAvatar";

const DAILY_LIKE_LIMIT = 20;

function normalizeProfile(person) {
  return {
    ...person,

    roles:
      Array.isArray(person?.roles)
        ? person.roles
        : person?.role
          ? [person.role]
          : [],

    lookingFor:
      Array.isArray(person?.looking_for)
        ? person.looking_for
        : [],

    technologies:
      Array.isArray(person?.technologies)
        ? person.technologies
        : [],
  };
}

export default function Likes() {
  const { user } = useAuth();

  const [likes, setLikes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] =
    useState(false);

  const [error, setError] = useState("");

  const [processingId, setProcessingId] =
    useState(null);

  const [selectedPerson, setSelectedPerson] =
    useState(null);

  const [showMatch, setShowMatch] =
    useState(false);

  const [matchedPerson, setMatchedPerson] =
    useState(null);

  const [likesUsed, setLikesUsed] =
    useState(0);

  const [likesRemaining, setLikesRemaining] =
    useState(DAILY_LIKE_LIMIT);

  const getTimezone = () => {
    try {
      return (
        Intl.DateTimeFormat().resolvedOptions()
          .timeZone || "UTC"
      );
    } catch {
      return "UTC";
    }
  };

  async function loadLikeStats() {
    if (!user?.id) return;

    try {
      const { data, error: statsError } =
        await supabase.rpc(
          "get_my_swipe_stats",
          {
            p_timezone: getTimezone(),
          }
        );

      if (statsError) {
        throw statsError;
      }

      const stats = Array.isArray(data)
        ? data[0]
        : data;

      const used = Math.max(
        0,
        Number(stats?.likes_used ?? 0)
      );

      const remaining = Math.max(
        0,
        Math.min(
          DAILY_LIKE_LIMIT,
          Number(
            stats?.likes_remaining ??
              DAILY_LIKE_LIMIT - used
          )
        )
      );

      setLikesUsed(used);
      setLikesRemaining(remaining);
    } catch (statsError) {
      console.error(
        "Failed to load like stats:",
        statsError
      );
    }
  }

  async function loadLikes(
    showRefresh = false
  ) {
    if (!user?.id) return;

    if (showRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");

    try {
      const {
        data,
        error: rpcError,
      } = await supabase.rpc(
        "get_received_likes"
      );

      if (rpcError) {
        throw rpcError;
      }

      const normalized = (
        Array.isArray(data) ? data : []
      ).map(normalizeProfile);

      setLikes(normalized);
    } catch (loadError) {
      console.error(
        "Failed to load received likes:",
        loadError
      );

      setError(
        loadError?.message ||
          "Couldn't load your likes."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    if (!user?.id) return;

    loadLikes();
    loadLikeStats();
  }, [user?.id]);

  /*
   * Like Back
   *
   * IMPORTANT:
   * Never directly insert into swipes here.
   *
   * perform_swipe() handles:
   * - authentication
   * - self-like protection
   * - 20/day limit
   * - duplicate handling
   * - mutual match
   * - match creation
   */
  async function handleLikeBack(person) {
    if (
      !person?.id ||
      processingId
    ) {
      return;
    }

    if (likesRemaining <= 0) {
      setError(
        "You've used all 20 likes for today. Your likes reset at midnight."
      );
      return;
    }

    setProcessingId(person.id);
    setError("");

    try {
      const {
        data,
        error: swipeError,
      } = await supabase.rpc(
        "perform_swipe",
        {
          p_target_id: person.id,
          p_action: "like",
          p_timezone: getTimezone(),
        }
      );

      if (swipeError) {
        throw swipeError;
      }

      const result = Array.isArray(data)
        ? data[0]
        : data;

      if (!result) {
        throw new Error(
          "The swipe service returned an invalid response."
        );
      }

      const serverLikesUsed = Math.max(
        0,
        Number(
          result.likes_used ??
            likesUsed
        )
      );

      const serverLikesRemaining =
        Math.max(
          0,
          Math.min(
            DAILY_LIKE_LIMIT,
            Number(
              result.likes_remaining ??
                DAILY_LIKE_LIMIT -
                  serverLikesUsed
            )
          )
        );

      setLikesUsed(
        serverLikesUsed
      );

      setLikesRemaining(
        serverLikesRemaining
      );

      if (!result.success) {
        setError(
          result.message ||
            "Couldn't like this person."
        );

        return;
      }

      /*
       * Remove them from the received-likes
       * list after Like Back.
       */
      setLikes((current) =>
        current.filter(
          (item) =>
            item.id !== person.id
        )
      );

      setSelectedPerson(null);

      /*
       * Mutual match.
       */
      if (
        result.matched &&
        result.match_id
      ) {
        setMatchedPerson(person);
        setShowMatch(true);
      }
    } catch (likeError) {
      console.error(
        "Like Back failed:",
        likeError
      );

      setError(
        likeError?.message ||
          "Couldn't save your like. Please try again."
      );
    } finally {
      setProcessingId(null);
    }
  }

  /*
   * Reject / Pass.
   *
   * Passing is unlimited.
   */
  async function handleReject(person) {
    if (
      !person?.id ||
      processingId
    ) {
      return;
    }

    setProcessingId(person.id);
    setError("");

    try {
      const {
        data,
        error: swipeError,
      } = await supabase.rpc(
        "perform_swipe",
        {
          p_target_id: person.id,
          p_action: "pass",
          p_timezone: getTimezone(),
        }
      );

      if (swipeError) {
        throw swipeError;
      }

      const result = Array.isArray(data)
        ? data[0]
        : data;

      if (!result) {
        throw new Error(
          "The swipe service returned an invalid response."
        );
      }

      /*
       * Passing doesn't consume likes,
       * but update stats anyway because
       * the RPC is authoritative.
       */
      if (
        result.likes_used != null
      ) {
        setLikesUsed(
          Math.max(
            0,
            Number(result.likes_used)
          )
        );
      }

      if (
        result.likes_remaining != null
      ) {
        setLikesRemaining(
          Math.max(
            0,
            Number(
              result.likes_remaining
            )
          )
        );
      }

      if (!result.success) {
        setError(
          result.message ||
            "Couldn't pass this person."
        );

        return;
      }

      setLikes((current) =>
        current.filter(
          (item) =>
            item.id !== person.id
        )
      );

      setSelectedPerson(null);
    } catch (rejectError) {
      console.error(
        "Reject failed:",
        rejectError
      );

      setError(
        rejectError?.message ||
          "Couldn't save your pass. Please try again."
      );
    } finally {
      setProcessingId(null);
    }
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
              Likes
            </h1>

            <p className="mt-1 text-[10px] text-white/30">
              People who already liked you.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {/* DAILY LIMIT */}

            <div className="hidden items-center gap-2 rounded-xl border border-white/10 bg-white/[0.02] px-3 py-2 sm:flex">
              <Heart
                size={13}
                className={
                  likesRemaining > 0
                    ? "text-[#BDFF00]"
                    : "text-red-300"
                }
                fill={
                  likesRemaining > 0
                    ? "currentColor"
                    : "none"
                }
              />

              <span className="text-[9px] font-black uppercase tracking-wider text-white/40">
                {likesRemaining}/
                {DAILY_LIKE_LIMIT}{" "}
                left
              </span>
            </div>

            <button
              type="button"
              onClick={() =>
                loadLikes(true)
              }
              disabled={
                loading ||
                refreshing
              }
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.03] text-white/40 transition hover:border-[#BDFF00]/30 hover:text-[#BDFF00] disabled:opacity-40"
              aria-label="Refresh likes"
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

      {/* MOBILE DAILY LIMIT */}

      <div className="border-b border-white/10 bg-[#090909] px-4 py-2 sm:hidden">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <span className="text-[8px] font-black uppercase tracking-wider text-white/30">
            Daily likes
          </span>

          <span
            className={[
              "text-[9px] font-black uppercase tracking-wider",
              likesRemaining > 0
                ? "text-[#BDFF00]"
                : "text-red-300",
            ].join(" ")}
          >
            {likesRemaining}/
            {DAILY_LIKE_LIMIT}{" "}
            remaining
          </span>
        </div>
      </div>

      {/* CONTENT */}

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {/* ERROR */}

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

        {/* LOADING */}

        {loading ? (
          <div className="flex min-h-[65vh] items-center justify-center rounded-3xl border border-white/10 bg-[#090909]">
            <div className="flex flex-col items-center gap-3">
              <Loader2
                size={28}
                className="animate-spin text-[#BDFF00]"
              />

              <p className="text-[9px] font-black uppercase tracking-[0.2em] text-white/30">
                Loading your likes
              </p>
            </div>
          </div>
        ) : likes.length === 0 ? (
          /* EMPTY */

          <div className="flex min-h-[65vh] items-center justify-center rounded-3xl border border-white/10 bg-[#090909] p-8">
            <div className="max-w-md text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-[#BDFF00]/20 bg-[#BDFF00]/[0.05]">
                <Heart
                  size={28}
                  className="text-[#BDFF00]"
                />
              </div>

              <p className="mt-6 text-[9px] font-black uppercase tracking-[0.25em] text-[#BDFF00]">
                Nothing here yet
              </p>

              <h2 className="mt-2 text-3xl font-black italic uppercase tracking-tight">
                No new likes
              </h2>

              <p className="mt-3 text-sm leading-6 text-white/35">
                When someone likes your
                profile, they'll show up
                here. Find more people
                through Discovery.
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
          /* LIKES GRID */

          <div>
            <div className="mb-5 flex items-end justify-between">
              <div>
                <p className="text-[9px] font-black uppercase tracking-[0.2em] text-[#BDFF00]">
                  Incoming
                </p>

                <h2 className="mt-1 text-xl font-black italic uppercase">
                  People who liked you
                </h2>
              </div>

              <span className="text-[9px] font-black uppercase tracking-wider text-white/25">
                {likes.length}{" "}
                {likes.length === 1
                  ? "person"
                  : "people"}
              </span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {likes.map((person) => (
                <LikeCard
                  key={person.id}
                  person={person}
                  processing={
                    processingId ===
                    person.id
                  }
                  likesRemaining={
                    likesRemaining
                  }
                  onView={() =>
                    setSelectedPerson(
                      person
                    )
                  }
                  onLike={() =>
                    handleLikeBack(
                      person
                    )
                  }
                  onReject={() =>
                    handleReject(
                      person
                    )
                  }
                />
              ))}
            </div>
          </div>
        )}
      </main>

      {/* PROFILE MODAL */}

      {selectedPerson && (
        <ProfileModal
          person={selectedPerson}
          processing={
            processingId ===
            selectedPerson.id
          }
          likesRemaining={
            likesRemaining
          }
          onClose={() =>
            setSelectedPerson(null)
          }
          onLike={() =>
            handleLikeBack(
              selectedPerson
            )
          }
          onReject={() =>
            handleReject(
              selectedPerson
            )
          }
        />
      )}

      {/* MATCH MODAL */}

      {showMatch &&
        matchedPerson && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 p-4 backdrop-blur-lg">
            <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-[#BDFF00]/20 bg-[#090909] p-6 text-center shadow-[0_0_80px_rgba(189,255,0,0.08)]">
              <button
                type="button"
                onClick={() =>
                  setShowMatch(false)
                }
                className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full border border-white/10 text-white/30 hover:text-white"
              >
                <X size={14} />
              </button>

              <p className="text-[9px] font-black uppercase tracking-[0.3em] text-[#BDFF00]">
                Mutual Match
              </p>

              <h2 className="mt-2 text-4xl font-black italic uppercase tracking-tight">
                You matched!
              </h2>

              <div className="my-7 flex justify-center">
                <ProfileAvatar
                  path={
                    matchedPerson.profile_image_path
                  }
                  name={
                    matchedPerson.name
                  }
                  size="xl"
                  rounded="soft"
                  className="border-[#BDFF00]/30"
                />
              </div>

              <p className="text-sm text-white/45">
                You and{" "}
                <span className="font-black text-white">
                  {
                    matchedPerson.name
                  }
                </span>{" "}
                liked each other.
              </p>

              <div className="mt-6 flex gap-3">
                <button
                  type="button"
                  onClick={() =>
                    setShowMatch(false)
                  }
                  className="flex-1 rounded-xl border border-white/10 py-3 text-[9px] font-black uppercase tracking-wider text-white/45 hover:text-white"
                >
                  Keep Browsing
                </button>

                <Link
                  to="/app/matches"
                  onClick={() =>
                    setShowMatch(false)
                  }
                  className="flex flex-1 items-center justify-center rounded-xl bg-[#BDFF00] py-3 text-[9px] font-black uppercase tracking-wider text-black hover:bg-[#d4ff55]"
                >
                  View Match
                </Link>
              </div>
            </div>
          </div>
        )}
    </div>
  );
}

/* =========================================================
   LIKE CARD
========================================================= */

function LikeCard({
  person,
  processing,
  likesRemaining,
  onView,
  onLike,
  onReject,
}) {
  const roles = person.roles || [];

  const lookingFor =
    person.lookingFor ||
    person.looking_for ||
    [];

  const technologies =
    person.technologies || [];

  return (
    <article className="overflow-hidden rounded-3xl border border-white/10 bg-[#090909] transition hover:border-white/15">
      {/* IMAGE */}

      <button
        type="button"
        onClick={onView}
        className="group relative block w-full overflow-hidden bg-black text-left"
      >
        <div className="aspect-[4/3]">
          <ProfileAvatar
            path={
              person.profile_image_path
            }
            name={person.name}
            size="2xl"
            rounded="square"
            className="h-full w-full rounded-none border-0 transition duration-500 group-hover:scale-[1.02]"
          />
        </div>

        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent" />

        <div className="absolute inset-x-0 bottom-0 p-4">
          <div className="flex items-end gap-2">
            <h3 className="text-2xl font-black italic uppercase tracking-tight">
              {person.name}
            </h3>

            {person.age && (
              <span className="mb-0.5 text-base font-bold text-white/50">
                {person.age}
              </span>
            )}
          </div>

          {person.username && (
            <p className="mt-0.5 text-[10px] font-bold text-[#BDFF00]">
              @{person.username}
            </p>
          )}
        </div>
      </button>

      {/* BODY */}

      <div className="p-4">
        <div className="flex flex-wrap gap-x-4 gap-y-2">
          {roles[0] && (
            <div className="flex items-center gap-2 text-[9px] font-semibold text-white/40">
              <BriefcaseBusiness
                size={12}
                className="text-white/25"
              />

              {roles[0]}
            </div>
          )}

          {person.city && (
            <div className="flex items-center gap-2 text-[9px] font-semibold text-white/40">
              <MapPin
                size={12}
                className="text-white/25"
              />

              {person.city}
            </div>
          )}
        </div>

        {person.college_company && (
          <p className="mt-3 text-[10px] font-semibold text-white/30">
            {person.college_company}
          </p>
        )}

        {person.bio && (
          <p className="mt-3 line-clamp-2 text-xs leading-5 text-white/35">
            {person.bio}
          </p>
        )}

        {lookingFor.length > 0 && (
          <div className="mt-4">
            <p className="mb-2 text-[8px] font-black uppercase tracking-wider text-white/20">
              Looking For
            </p>

            <div className="flex flex-wrap gap-1.5">
              {lookingFor
                .slice(0, 4)
                .map((item) => (
                  <span
                    key={item}
                    className="rounded-lg border border-[#BDFF00]/15 bg-[#BDFF00]/[0.04] px-2 py-1 text-[8px] font-bold text-[#BDFF00]"
                  >
                    {item}
                  </span>
                ))}
            </div>
          </div>
        )}

        {technologies.length > 0 && (
          <div className="mt-4">
            <p className="mb-2 text-[8px] font-black uppercase tracking-wider text-white/20">
              Tech Stack
            </p>

            <div className="flex flex-wrap gap-1.5">
              {technologies
                .slice(0, 6)
                .map((technology) => (
                  <span
                    key={technology}
                    className="rounded-lg border border-white/10 bg-white/[0.025] px-2 py-1 text-[8px] font-bold text-white/40"
                  >
                    {technology}
                  </span>
                ))}
            </div>
          </div>
        )}

        {/* ACTIONS */}

        <div className="mt-5 grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={processing}
            onClick={onReject}
            className="flex items-center justify-center gap-2 rounded-xl border border-white/10 py-3 text-[9px] font-black uppercase tracking-wider text-white/40 transition hover:border-red-400/30 hover:text-red-300 disabled:opacity-40"
          >
            {processing ? (
              <Loader2
                size={13}
                className="animate-spin"
              />
            ) : (
              <X size={13} />
            )}

            Pass
          </button>

          <button
            type="button"
            disabled={
              processing ||
              likesRemaining <= 0
            }
            onClick={onLike}
            className="flex items-center justify-center gap-2 rounded-xl bg-[#BDFF00] py-3 text-[9px] font-black uppercase tracking-wider text-black transition hover:bg-[#d4ff55] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {processing ? (
              <Loader2
                size={13}
                className="animate-spin"
              />
            ) : (
              <Heart
                size={13}
                fill="currentColor"
              />
            )}

            Like Back
          </button>
        </div>
      </div>
    </article>
  );
}

/* =========================================================
   PROFILE MODAL
========================================================= */

function ProfileModal({
  person,
  processing,
  likesRemaining,
  onClose,
  onLike,
  onReject,
}) {
  const roles = person.roles || [];

  const lookingFor =
    person.lookingFor ||
    person.looking_for ||
    [];

  const technologies =
    person.technologies || [];

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/80 p-4 backdrop-blur-md">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-hidden rounded-3xl border border-white/10 bg-[#090909] shadow-2xl">
        {/* HEADER */}

        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div>
            <p className="text-[8px] font-black uppercase tracking-[0.2em] text-[#BDFF00]">
              Developer Profile
            </p>

            <h2 className="mt-1 text-lg font-black italic uppercase">
              Someone likes you
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 text-white/40 hover:text-white"
          >
            <X size={16} />
          </button>
        </div>

        {/* CONTENT */}

        <div className="max-h-[calc(90vh-80px)] overflow-y-auto p-5">
          <div className="flex flex-col gap-5 sm:flex-row">
            <ProfileAvatar
              path={
                person.profile_image_path
              }
              name={person.name}
              size="xl"
              rounded="soft"
            />

            <div className="min-w-0 flex-1">
              <h3 className="text-2xl font-black italic uppercase">
                {person.name}

                {person.age &&
                  `, ${person.age}`}
              </h3>

              {person.username && (
                <p className="mt-1 text-xs font-bold text-[#BDFF00]">
                  @{person.username}
                </p>
              )}

              <div className="mt-4 flex flex-wrap gap-2">
                {roles.map((role) => (
                  <span
                    key={role}
                    className="rounded-lg border border-[#BDFF00]/20 bg-[#BDFF00]/[0.05] px-2.5 py-1.5 text-[8px] font-black uppercase text-[#BDFF00]"
                  >
                    {role}
                  </span>
                ))}
              </div>

              <div className="mt-4 space-y-2">
                {person.city && (
                  <div className="flex items-center gap-2 text-[10px] text-white/40">
                    <MapPin
                      size={13}
                      className="text-white/25"
                    />

                    {person.city}
                  </div>
                )}

                {person.college_company && (
                  <div className="flex items-center gap-2 text-[10px] text-white/40">
                    <BriefcaseBusiness
                      size={13}
                      className="text-white/25"
                    />

                    {person.college_company}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* BIO */}

          {person.bio && (
            <section className="mt-6">
              <p className="mb-2 text-[8px] font-black uppercase tracking-wider text-white/20">
                About
              </p>

              <p className="text-sm leading-7 text-white/50">
                {person.bio}
              </p>
            </section>
          )}

          {/* LOOKING FOR */}

          {lookingFor.length > 0 && (
            <section className="mt-6">
              <p className="mb-2 text-[8px] font-black uppercase tracking-wider text-white/20">
                Looking For
              </p>

              <div className="flex flex-wrap gap-2">
                {lookingFor.map(
                  (item) => (
                    <span
                      key={item}
                      className="rounded-lg border border-[#BDFF00]/20 bg-[#BDFF00]/[0.05] px-2.5 py-1.5 text-[9px] font-bold text-[#BDFF00]"
                    >
                      {item}
                    </span>
                  )
                )}
              </div>
            </section>
          )}

          {/* TECH */}

          {technologies.length > 0 && (
            <section className="mt-6">
              <p className="mb-2 text-[8px] font-black uppercase tracking-wider text-white/20">
                Tech Stack
              </p>

              <div className="flex flex-wrap gap-2">
                {technologies.map(
                  (technology) => (
                    <span
                      key={technology}
                      className="rounded-lg border border-white/10 bg-white/[0.025] px-2.5 py-1.5 text-[9px] font-bold text-white/45"
                    >
                      {technology}
                    </span>
                  )
                )}
              </div>
            </section>
          )}

          {/* ACTIONS */}

          <div className="mt-7 grid grid-cols-2 gap-3">
            <button
              type="button"
              disabled={processing}
              onClick={onReject}
              className="rounded-xl border border-white/10 py-3 text-[9px] font-black uppercase tracking-wider text-white/40 hover:border-red-400/30 hover:text-red-300 disabled:opacity-40"
            >
              Pass
            </button>

            <button
              type="button"
              disabled={
                processing ||
                likesRemaining <= 0
              }
              onClick={onLike}
              className="flex items-center justify-center gap-2 rounded-xl bg-[#BDFF00] py-3 text-[9px] font-black uppercase tracking-wider text-black hover:bg-[#d4ff55] disabled:cursor-not-allowed disabled:opacity-40"
            >
              {processing ? (
                <Loader2
                  size={13}
                  className="animate-spin"
                />
              ) : (
                <Heart
                  size={13}
                  fill="currentColor"
                />
              )}

              Like Back
            </button>
          </div>

          {likesRemaining <= 0 && (
            <p className="mt-3 text-center text-[8px] font-black uppercase tracking-wider text-white/25">
              No likes remaining today.
              Your likes reset at midnight.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}