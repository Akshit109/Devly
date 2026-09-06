// src/pages/app/Chat.jsx

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  ArrowLeft,
  Send,
  X,
} from "lucide-react";

import {
  useNavigate,
  useParams,
} from "react-router-dom";

import { supabase } from "../../lib/supabase";
import { useAuth } from "../../context/AuthContext";
import ProfileAvatar from "../../components/common/ProfileAvatar";

const MAX_MESSAGE_LENGTH = 2000;

export default function Chat() {
  const { conversationId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [conversation, setConversation] =
    useState(null);

  const [messages, setMessages] =
    useState([]);

  const [text, setText] =
    useState("");

  const [loading, setLoading] =
    useState(true);

  const [sending, setSending] =
    useState(false);

  const [error, setError] =
    useState("");

  const bottomRef =
    useRef(null);

  const textareaRef =
    useRef(null);

  /*
   * =========================================================
   * LOAD CONVERSATION
   * =========================================================
   */

  const loadChat = useCallback(
    async () => {
      if (
        !user?.id ||
        !conversationId
      ) {
        return;
      }

      setLoading(true);
      setError("");

      try {
        const [
          conversationResult,
          messagesResult,
        ] = await Promise.all([
          supabase.rpc(
            "get_conversation",
            {
              p_conversation_id:
                conversationId,
            }
          ),

          supabase.rpc(
            "get_conversation_messages",
            {
              p_conversation_id:
                conversationId,
            }
          ),
        ]);

        if (
          conversationResult.error
        ) {
          throw conversationResult.error;
        }

        if (messagesResult.error) {
          throw messagesResult.error;
        }

        const conversationData =
          conversationResult.data?.[0] ||
          null;

        const messageData =
          Array.isArray(
            messagesResult.data
          )
            ? messagesResult.data
            : [];

        setConversation(
          conversationData
        );

        setMessages(
          sortMessages(messageData)
        );
      } catch (loadError) {
        console.error(
          "Failed to load chat:",
          loadError
        );

        setConversation(null);

        setError(
          loadError?.message ||
            "We couldn't load this conversation."
        );
      } finally {
        setLoading(false);
      }
    },
    [conversationId, user?.id]
  );

  useEffect(() => {
    loadChat();
  }, [loadChat]);

  /*
   * =========================================================
   * MARK RECEIVED MESSAGES AS READ
   * =========================================================
   *
   * This uses the existing messages table.
   *
   * If your current RLS UPDATE policy does not allow the
   * authenticated user to update received messages, this
   * operation will fail silently and the chat itself will
   * continue working.
   *
   * We will tighten this with a dedicated read-state system
   * during the final messaging security pass.
   */

  const markMessagesAsRead =
    useCallback(async () => {
      if (
        !user?.id ||
        !conversationId
      ) {
        return;
      }

      try {
        const unreadIds =
          messages
            .filter(
              (message) =>
                message.sender_id !==
                  user.id &&
                message.read !== true
            )
            .map(
              (message) =>
                message.id
            );

        if (!unreadIds.length) {
          return;
        }

        const {
          error: readError,
        } = await supabase
          .from("messages")
          .update({
            read: true,
          })
          .in("id", unreadIds)
          .eq(
            "conversation_id",
            conversationId
          );

        if (readError) {
          console.warn(
            "Could not mark messages as read:",
            readError
          );

          return;
        }

        setMessages(
          (current) =>
            current.map(
              (message) =>
                unreadIds.includes(
                  message.id
                )
                  ? {
                      ...message,
                      read: true,
                    }
                  : message
            )
        );
      } catch (readError) {
        console.warn(
          "Failed to mark messages as read:",
          readError
        );
      }
    }, [
      conversationId,
      messages,
      user?.id,
    ]);

  useEffect(() => {
    if (
      !loading &&
      conversation &&
      messages.length > 0
    ) {
      markMessagesAsRead();
    }
  }, [
    loading,
    conversation,
    messages.length,
    markMessagesAsRead,
  ]);

  /*
   * =========================================================
   * REALTIME
   * =========================================================
   */

  useEffect(() => {
    if (
      !conversationId ||
      !user?.id
    ) {
      return;
    }

    const channel =
      supabase
        .channel(
          `conversation-${conversationId}`
        )
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "messages",
            filter: `conversation_id=eq.${conversationId}`,
          },
          (payload) => {
            const incoming =
              payload.new;

            if (!incoming?.id) {
              return;
            }

            setMessages(
              (current) => {
                if (
                  current.some(
                    (message) =>
                      message.id ===
                      incoming.id
                  )
                ) {
                  return current;
                }

                return sortMessages([
                  ...current,
                  incoming,
                ]);
              }
            );
          }
        )
        .subscribe();

    return () => {
      supabase.removeChannel(
        channel
      );
    };
  }, [
    conversationId,
    user?.id,
  ]);

  /*
   * =========================================================
   * AUTO SCROLL
   * =========================================================
   */

  useEffect(() => {
    bottomRef.current?.scrollIntoView(
      {
        behavior: "smooth",
      }
    );
  }, [messages.length]);

  /*
   * =========================================================
   * FOCUS INPUT
   * =========================================================
   */

  useEffect(() => {
    if (
      !loading &&
      conversation
    ) {
      textareaRef.current?.focus();
    }
  }, [
    loading,
    conversation,
  ]);

  /*
   * =========================================================
   * SEND MESSAGE
   * =========================================================
   */

  async function sendMessage(
    event
  ) {
    event?.preventDefault();

    const value =
      text.trim();

    if (
      !value ||
      !user?.id ||
      !conversationId ||
      sending
    ) {
      return;
    }

    if (
      value.length >
      MAX_MESSAGE_LENGTH
    ) {
      setError(
        `Messages are limited to ${MAX_MESSAGE_LENGTH.toLocaleString()} characters.`
      );

      return;
    }

    setSending(true);
    setError("");

    try {
      const {
        data,
        error: insertError,
      } = await supabase
        .from("messages")
        .insert({
          conversation_id:
            conversationId,

          sender_id:
            user.id,

          message: value,
        })
        .select(
          "id, conversation_id, sender_id, message, created_at, read"
        )
        .single();

      if (insertError) {
        throw insertError;
      }

      setMessages(
        (current) => {
          if (
            current.some(
              (message) =>
                message.id ===
                data.id
            )
          ) {
            return current;
          }

          return sortMessages([
            ...current,
            data,
          ]);
        }
      );

      setText("");

      requestAnimationFrame(
        () => {
          textareaRef.current?.focus();
        }
      );
    } catch (sendError) {
      console.error(
        "Failed to send message:",
        sendError
      );

      setError(
        sendError?.message ||
          "Message could not be sent. Try again."
      );
    } finally {
      setSending(false);
    }
  }

  /*
   * =========================================================
   * KEYBOARD
   * =========================================================
   */

  function handleKeyDown(
    event
  ) {
    if (
      event.key === "Enter" &&
      !event.shiftKey
    ) {
      event.preventDefault();

      sendMessage(event);
    }
  }

  /*
   * =========================================================
   * LOADING
   * =========================================================
   */

  if (loading) {
    return <PageLoading />;
  }

  /*
   * =========================================================
   * INVALID / UNAVAILABLE CHAT
   * =========================================================
   */

  if (!conversation) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0A0A0A] px-5 text-white">
        <div className="text-center">
          <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-red-300">
            Conversation unavailable
          </p>

          <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-white/40">
            This conversation doesn't
            exist or you don't have
            access to it.
          </p>

          {error && (
            <p className="mx-auto mt-3 max-w-md text-xs leading-5 text-red-200/70">
              {error}
            </p>
          )}

          <button
            type="button"
            onClick={() =>
              navigate(
                "/app/messages"
              )
            }
            className="mt-5 rounded-xl bg-[#BDFF00] px-5 py-3 text-xs font-black uppercase tracking-wider text-black transition hover:bg-[#d1ff45]"
          >
            Back to messages
          </button>
        </div>
      </div>
    );
  }

  /*
   * =========================================================
   * CHAT UI
   * =========================================================
   */

  return (
    <div className="flex min-h-screen flex-col bg-[#0A0A0A] px-0 pb-0 pt-0 text-white sm:px-4 sm:py-4 lg:px-10">
      <div className="mx-auto flex min-h-screen w-full max-w-4xl flex-1 flex-col overflow-hidden border border-white/10 bg-[#090909] sm:min-h-[calc(100vh-2rem)] sm:rounded-2xl">
        {/* HEADER */}

        <header className="flex shrink-0 items-center gap-3 border-b border-white/10 bg-[#090909] px-4 py-3 sm:px-5">
          <button
            type="button"
            onClick={() =>
              navigate(
                "/app/messages"
              )
            }
            className="rounded-xl border border-white/10 p-2 text-white/50 transition hover:border-white/20 hover:text-white"
            aria-label="Back to messages"
          >
            <ArrowLeft
              size={17}
            />
          </button>

          <ProfileAvatar
            path={
              conversation.profile_image_path
            }
            name={
              conversation.name
            }
            size="sm"
            rounded="soft"
            className="h-11 w-11"
          />

          <div className="min-w-0">
            <h1 className="truncate text-sm font-black uppercase italic">
              {conversation.name}
            </h1>

            <p className="mt-0.5 truncate text-[10px] font-bold text-[#BDFF00]">
              {conversation.role ||
                "Devly match"}
            </p>
          </div>

          <div className="ml-auto hidden items-center gap-2 text-[9px] font-bold uppercase tracking-wider text-white/20 sm:flex">
            <span className="h-1.5 w-1.5 rounded-full bg-[#BDFF00]" />

            Matched
          </div>
        </header>

        {/* ERROR */}

        {error && (
          <div className="flex shrink-0 items-center justify-between gap-3 border-b border-red-400/20 bg-red-400/5 px-4 py-3 text-xs text-red-200">
            <span>
              {error}
            </span>

            <button
              type="button"
              onClick={() =>
                setError("")
              }
              className="shrink-0 text-white/35 transition hover:text-white"
              aria-label="Dismiss error"
            >
              <X size={15} />
            </button>
          </div>
        )}

        {/* MESSAGES */}

        <main className="flex-1 overflow-y-auto px-4 py-5 sm:px-6">
          {messages.length ===
          0 ? (
            <EmptyConversation
              name={
                conversation.name
              }
            />
          ) : (
            <div className="mx-auto flex max-w-2xl flex-col gap-3">
              {messages.map(
                (message) => {
                  const mine =
                    message.sender_id ===
                    user.id;

                  return (
                    <MessageBubble
                      key={
                        message.id
                      }
                      message={
                        message
                      }
                      mine={mine}
                    />
                  );
                }
              )}

              <div
                ref={bottomRef}
              />
            </div>
          )}
        </main>

        {/* COMPOSER */}

        <form
          onSubmit={
            sendMessage
          }
          className="shrink-0 border-t border-white/10 bg-[#090909] p-3 sm:p-4"
        >
          <div className="mx-auto flex max-w-2xl items-end gap-2">
            <div className="relative flex-1">
              <textarea
                ref={
                  textareaRef
                }
                value={text}
                onChange={(
                  event
                ) =>
                  setText(
                    event.target
                      .value
                  )
                }
                onKeyDown={
                  handleKeyDown
                }
                maxLength={
                  MAX_MESSAGE_LENGTH
                }
                rows={1}
                placeholder="Write a message..."
                disabled={
                  sending
                }
                className="max-h-32 min-h-12 w-full resize-none rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 pr-16 text-sm text-white outline-none placeholder:text-white/25 transition focus:border-[#BDFF00]/40 disabled:opacity-50"
              />

              <span
                className={[
                  "pointer-events-none absolute bottom-2 right-3 text-[8px] font-bold",
                  text.length >=
                  MAX_MESSAGE_LENGTH
                    ? "text-red-300"
                    : "text-white/15",
                ].join(" ")}
              >
                {text.length}/
                {MAX_MESSAGE_LENGTH}
              </span>
            </div>

            <button
              type="submit"
              disabled={
                !text.trim() ||
                sending
              }
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#BDFF00] text-black transition hover:bg-[#d1ff45] disabled:cursor-not-allowed disabled:opacity-30"
              aria-label="Send message"
            >
              {sending ? (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-black/20 border-t-black" />
              ) : (
                <Send
                  size={17}
                />
              )}
            </button>
          </div>

          <p className="mx-auto mt-2 max-w-2xl text-[9px] text-white/20">
            Text and links only ·
            Enter to send · Shift +
            Enter for a new line
          </p>
        </form>
      </div>
    </div>
  );
}

/*
 * =========================================================
 * HELPERS
 * =========================================================
 */

function sortMessages(
  list
) {
  return [...list].sort(
    (a, b) =>
      new Date(
        a.created_at
      ).getTime() -
      new Date(
        b.created_at
      ).getTime()
  );
}

/*
 * =========================================================
 * EMPTY CONVERSATION
 * =========================================================
 */

function EmptyConversation({
  name,
}) {
  return (
    <div className="flex min-h-[40vh] flex-col items-center justify-center text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#BDFF00]/20 bg-[#BDFF00]/5 text-[#BDFF00]">
        <Send size={22} />
      </div>

      <p className="text-[10px] font-black uppercase tracking-[0.25em] text-[#BDFF00]">
        First move
      </p>

      <h2 className="mt-2 text-xl font-black uppercase italic">
        SAY HELLO.
      </h2>

      <p className="mt-2 max-w-xs text-sm leading-6 text-white/35">
        Say hello to {name},
        share an idea, or start
        planning what you'll build.
      </p>
    </div>
  );
}

/*
 * =========================================================
 * MESSAGE BUBBLE
 * =========================================================
 */

function MessageBubble({
  message,
  mine,
}) {
  return (
    <div
      className={`flex ${
        mine
          ? "justify-end"
          : "justify-start"
      }`}
    >
      <div
        className={[
          "max-w-[82%] rounded-2xl px-4 py-3 sm:max-w-[70%]",
          mine
            ? "rounded-br-md bg-[#BDFF00] text-black"
            : "rounded-bl-md border border-white/10 bg-white/[0.04] text-white",
        ].join(" ")}
      >
        <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">
          {message.message}
        </p>

        <p
          className={[
            "mt-1.5 text-[9px]",
            mine
              ? "text-black/45"
              : "text-white/20",
          ].join(" ")}
        >
          {formatMessageTime(
            message.created_at
          )}

          {mine &&
            message.read ===
              true && (
              <span className="ml-2">
                Read
              </span>
            )}
        </p>
      </div>
    </div>
  );
}

/*
 * =========================================================
 * TIME FORMAT
 * =========================================================
 */

function formatMessageTime(
  value
) {
  if (!value) {
    return "";
  }

  const date =
    new Date(value);

  if (
    Number.isNaN(
      date.getTime()
    )
  ) {
    return "";
  }

  return date.toLocaleTimeString(
    [],
    {
      hour: "numeric",
      minute: "2-digit",
    }
  );
}

/*
 * =========================================================
 * LOADING
 * =========================================================
 */

function PageLoading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0A0A0A] text-white">
      <div className="flex flex-col items-center gap-4">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-white/10 border-t-[#BDFF00]" />

        <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-white/40">
          Loading chat
        </p>
      </div>
    </div>
  );
}