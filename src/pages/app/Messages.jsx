// src/pages/app/Messages.jsx

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  BriefcaseBusiness,
  Loader2,
  MessageCircle,
  RefreshCw,
  Search,
  X,
} from "lucide-react";

import { supabase } from "../../lib/supabase";
import ProfileAvatar from "../../components/common/ProfileAvatar";

export default function Messages() {
  const navigate = useNavigate();

  const [conversations, setConversations] =
    useState([]);

  const [loading, setLoading] =
    useState(true);

  const [refreshing, setRefreshing] =
    useState(false);

  const [error, setError] =
    useState("");

  const [search, setSearch] =
    useState("");

  async function loadConversations(
    showRefresh = false
  ) {
    if (showRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");

    try {
      /*
       * get_my_matches() now returns:
       *
       * conversation_id
       * profile_id
       * name
       * username
       * role
       * profile_image_path
       * etc.
       *
       * Therefore there is no need to perform
       * another query for every match.
       */
      const {
        data,
        error: matchesError,
      } = await supabase.rpc(
        "get_my_matches"
      );

      if (matchesError) {
        throw matchesError;
      }

      const rows = Array.isArray(data)
        ? data
        : [];

      /*
       * Only matches with an actual conversation
       * are displayed in Messages.
       */
      setConversations(
        rows.filter(
          (item) =>
            Boolean(
              item?.conversation_id
            )
        )
      );
    } catch (loadError) {
      console.error(
        "Failed to load conversations:",
        loadError
      );

      setError(
        loadError?.message ||
          "Couldn't load your messages."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    loadConversations();
  }, []);

  const filteredConversations =
    conversations.filter((conversation) => {
      const query = search
        .trim()
        .toLowerCase();

      if (!query) {
        return true;
      }

      return [
        conversation.name,
        conversation.username,
        conversation.role,
        conversation.city,
        conversation.college_company,
      ]
        .filter(Boolean)
        .some((value) =>
          String(value)
            .toLowerCase()
            .includes(query)
        );
    });

  function openConversation(
    conversation
  ) {
    if (
      !conversation?.conversation_id
    ) {
      setError(
        "This conversation is unavailable."
      );

      return;
    }

    navigate(
      `/app/messages/${conversation.conversation_id}`
    );
  }

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-white">
      {/* HEADER */}

      <header className="border-b border-white/10 bg-[#090909]/95 backdrop-blur-xl">
        <div className="mx-auto max-w-5xl px-4 py-5 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-[9px] font-black uppercase tracking-[0.25em] text-[#BDFF00]">
                Devly
              </p>

              <h1 className="mt-1 text-2xl font-black italic uppercase tracking-tight">
                Messages
              </h1>

              <p className="mt-1 text-[10px] text-white/30">
                Your conversations.
              </p>
            </div>

            <button
              type="button"
              onClick={() =>
                loadConversations(
                  true
                )
              }
              disabled={
                loading || refreshing
              }
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.03] text-white/40 transition hover:border-[#BDFF00]/30 hover:text-[#BDFF00] disabled:opacity-40"
              aria-label="Refresh messages"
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

          {/* SEARCH */}

          {!loading &&
            conversations.length > 0 && (
              <div className="relative mt-5">
                <Search
                  size={14}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-white/20"
                />

                <input
                  value={search}
                  onChange={(event) =>
                    setSearch(
                      event.target.value
                    )
                  }
                  placeholder="Search conversations..."
                  className="w-full rounded-xl border border-white/10 bg-white/[0.03] py-3 pl-9 pr-4 text-xs text-white outline-none placeholder:text-white/20 focus:border-[#BDFF00]/40"
                />

                {search && (
                  <button
                    type="button"
                    onClick={() =>
                      setSearch("")
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-white/25 hover:text-white"
                  >
                    <X size={13} />
                  </button>
                )}
              </div>
            )}
        </div>
      </header>

      {/* CONTENT */}

      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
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
                Loading conversations
              </p>
            </div>
          </div>
        ) : conversations.length ===
          0 ? (
          <EmptyMessages />
        ) : filteredConversations.length ===
          0 ? (
          <div className="rounded-3xl border border-white/10 bg-[#090909] p-10 text-center">
            <Search
              size={25}
              className="mx-auto text-white/20"
            />

            <h2 className="mt-4 text-xl font-black italic uppercase">
              No conversations found
            </h2>

            <p className="mt-2 text-xs text-white/30">
              Try searching for another
              match.
            </p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-3xl border border-white/10 bg-[#090909]">
            {filteredConversations.map(
              (
                conversation,
                index
              ) => (
                <ConversationRow
                  key={
                    conversation.conversation_id
                  }
                  conversation={
                    conversation
                  }
                  isLast={
                    index ===
                    filteredConversations.length -
                      1
                  }
                  onClick={() =>
                    openConversation(
                      conversation
                    )
                  }
                />
              )
            )}
          </div>
        )}
      </main>
    </div>
  );
}

/* =========================================================
   CONVERSATION ROW
========================================================= */

function ConversationRow({
  conversation,
  isLast,
  onClick,
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        "group flex w-full items-center gap-4 px-4 py-4 text-left transition sm:px-5",
        !isLast
          ? "border-b border-white/10"
          : "",
        "hover:bg-white/[0.025]",
      ].join(" ")}
    >
      {/* AVATAR */}

      <ProfileAvatar
        path={
          conversation.profile_image_path
        }
        name={
          conversation.name
        }
        size="md"
      />

      {/* DETAILS */}

      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="truncate text-sm font-black uppercase italic text-white">
              {conversation.name}
            </h2>

            {conversation.username && (
              <p className="mt-0.5 truncate text-[9px] font-bold text-[#BDFF00]">
                @{conversation.username}
              </p>
            )}
          </div>

          <ArrowRight
            size={15}
            className="shrink-0 text-white/20 transition group-hover:translate-x-0.5 group-hover:text-[#BDFF00]"
          />
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
          {conversation.role && (
            <span className="flex items-center gap-1.5 text-[9px] text-white/30">
              <BriefcaseBusiness
                size={11}
              />

              {conversation.role}
            </span>
          )}

          {conversation.city && (
            <span className="text-[9px] text-white/25">
              {conversation.city}
            </span>
          )}
        </div>

        {conversation.last_message && (
          <p className="mt-2 line-clamp-1 text-[10px] text-white/35">
            {conversation.last_message}
          </p>
        )}

        {!conversation.last_message && (
          <p className="mt-2 text-[9px] font-bold uppercase tracking-wider text-[#BDFF00]/60">
            Start the conversation
          </p>
        )}
      </div>

      {/* UNREAD */}

      {Number(
        conversation.unread_count
      ) > 0 && (
        <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#BDFF00] px-1.5 text-[8px] font-black text-black">
          {Number(
            conversation.unread_count
          ) > 99
            ? "99+"
            : conversation.unread_count}
        </span>
      )}
    </button>
  );
}

/* =========================================================
   EMPTY STATE
========================================================= */

function EmptyMessages() {
  return (
    <div className="flex min-h-[65vh] items-center justify-center rounded-3xl border border-white/10 bg-[#090909] p-8">
      <div className="max-w-md text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-[#BDFF00]/20 bg-[#BDFF00]/[0.05]">
          <MessageCircle
            size={28}
            className="text-[#BDFF00]"
          />
        </div>

        <p className="mt-6 text-[9px] font-black uppercase tracking-[0.25em] text-[#BDFF00]">
          Your inbox is quiet
        </p>

        <h2 className="mt-2 text-3xl font-black italic uppercase tracking-tight">
          No messages
        </h2>

        <p className="mt-3 text-sm leading-6 text-white/35">
          Match with another developer
          and start building something
          together.
        </p>
      </div>
    </div>
  );
}