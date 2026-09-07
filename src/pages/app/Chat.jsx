import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ExternalLink,
  Flag,
  MoreVertical,
  Send,
  UserRound,
  UserX,
  X,
} from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";

import { supabase } from "../../lib/supabase";
import { useAuth } from "../../context/AuthContext";
import ProfileAvatar from "../../components/common/ProfileAvatar";

const MAX_MESSAGE_LENGTH = 2000;

export default function Chat() {
  const { conversationId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [conversation, setConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");

  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState("");
  const [reportDetails, setReportDetails] = useState("");
  const [selectedMessageIds, setSelectedMessageIds] = useState([]);
  const [reporting, setReporting] = useState(false);
  const [unmatching, setUnmatching] = useState(false);

  const bottomRef = useRef(null);
  const textareaRef = useRef(null);

  const loadChat = useCallback(async () => {
    if (!user?.id || !conversationId) return;

    setLoading(true);
    setError("");

    try {
      const [
        {
          data: conversationData,
          error: conversationError,
        },
        {
          data: messageData,
          error: messageError,
        },
      ] = await Promise.all([
        supabase.rpc("get_conversation", {
          p_conversation_id: conversationId,
        }),

        supabase.rpc("get_conversation_messages", {
          p_conversation_id: conversationId,
        }),
      ]);

      if (conversationError) {
        throw conversationError;
      }

      if (messageError) {
        throw messageError;
      }

      setConversation(conversationData?.[0] || null);
      setMessages(messageData || []);
    } catch (loadError) {
      console.error("Failed to load chat:", loadError);

      setConversation(null);

      setError(
        loadError?.message ||
          "We couldn't load this conversation."
      );
    } finally {
      setLoading(false);
    }
  }, [conversationId, user?.id]);

  useEffect(() => {
    loadChat();
  }, [loadChat]);

  /*
   * Realtime message listener.
   */
  useEffect(() => {
    if (!conversationId) return;

    const channel = supabase
      .channel(`conversation-${conversationId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          const incomingMessage = payload.new;

          setMessages((current) => {
            if (
              current.some(
                (message) =>
                  message.id === incomingMessage.id
              )
            ) {
              return current;
            }

            return [...current, incomingMessage];
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [conversationId]);

  /*
   * Keep the latest message visible.
   */
  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages.length]);

  /*
   * Focus textarea after opening the chat.
   */
  useEffect(() => {
    if (!loading && conversation) {
      textareaRef.current?.focus();
    }
  }, [loading, conversation]);

  async function sendMessage(event) {
    event?.preventDefault();

    const value = text.trim();

    if (
      !value ||
      !user?.id ||
      !conversationId ||
      sending
    ) {
      return;
    }

    if (value.length > MAX_MESSAGE_LENGTH) {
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
          conversation_id: conversationId,
          sender_id: user.id,
          message: value,
        })
        .select(
          "id, conversation_id, sender_id, message, created_at, read"
        )
        .single();

      if (insertError) {
        throw insertError;
      }

      setMessages((current) => {
        if (
          current.some(
            (message) => message.id === data.id
          )
        ) {
          return current;
        }

        return [...current, data];
      });

      setText("");

      requestAnimationFrame(() => {
        textareaRef.current?.focus();
      });
    } catch (sendError) {
      console.error("Failed to send message:", sendError);

      setError(
        sendError?.message ||
          "Message could not be sent. Try again."
      );
    } finally {
      setSending(false);
    }
  }

  function toggleReportMessage(messageId) {
    setSelectedMessageIds((current) =>
      current.includes(String(messageId))
        ? current.filter((id) => id !== String(messageId))
        : [...current, String(messageId)]
    );
  }

  function openReport() {
    setMenuOpen(false);
    setError("");
    setSuccess("");
    setReportReason("");
    setReportDetails("");
    setSelectedMessageIds([]);
    setReportOpen(true);
  }

  async function submitReport(event) {
    event?.preventDefault();

    if (!reportReason || reporting || !user?.id || !conversation?.profile_id) {
      return;
    }

    setReporting(true);
    setError("");
    setSuccess("");

    try {
      const evidence = messages
        .filter((message) => selectedMessageIds.includes(String(message.id)))
        .map((message) => ({
          message_id: String(message.id),
          sender_id: message.sender_id,
          message: message.message,
          created_at: message.created_at,
        }));

      const { error: reportError } = await supabase.rpc("submit_user_report", {
        p_reported_user_id: conversation.profile_id,
        p_conversation_id: conversationId,
        p_reason: reportReason,
        p_description: reportDetails.trim() || null,
        p_evidence: evidence,
      });

      if (reportError) throw reportError;

      setReportOpen(false);
      setMenuOpen(false);
      setReportReason("");
      setReportDetails("");
      setSelectedMessageIds([]);
      setSuccess("Report submitted successfully. Our team will review it.");
    } catch (reportError) {
      console.error("Failed to submit report:", reportError);
      setError(reportError?.message || reportError?.details || reportError?.hint || "Couldn't submit the report.");
    } finally {
      setReporting(false);
    }
  }

  async function unmatchUser() {
    if (unmatching || !user?.id || !conversationId) return;

    const confirmed = window.confirm(
      `Unmatch with ${conversation.name || "this user"}? This will end the match and remove the conversation from your active chats.`
    );

    if (!confirmed) return;

    setUnmatching(true);
    setMenuOpen(false);
    setError("");

    try {
      const { error: unmatchError } = await supabase.rpc("unmatch_conversation", {
        p_conversation_id: conversationId,
      });

      if (unmatchError) throw unmatchError;

      navigate("/app/messages", { replace: true });
    } catch (unmatchError) {
      console.error("Failed to unmatch:", unmatchError);
      setError(unmatchError?.message || "Couldn't remove this match.");
    } finally {
      setUnmatching(false);
    }
  }

  function handleKeyDown(event) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      sendMessage(event);
    }
  }

  if (loading) {
    return <PageLoading />;
  }

  if (!conversation) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0A0A0A] px-5 text-white">
        <div className="text-center">
          <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-red-300">
            Conversation unavailable
          </p>

          <p className="mt-3 text-sm text-white/40">
            This conversation doesn't exist or you don't
            have access to it.
          </p>

          {success && (
          <div className="mx-auto mb-4 flex max-w-2xl items-start gap-3 rounded-xl border border-[#BDFF00]/20 bg-[#BDFF00]/[0.06] p-3">
            <p className="flex-1 text-xs font-semibold text-[#BDFF00]">{success}</p>
            <button type="button" onClick={() => setSuccess("")} className="text-[#BDFF00]/50 hover:text-[#BDFF00]" aria-label="Dismiss success">
              <X size={15} />
            </button>
          </div>
        )}

        {error && (
            <p className="mx-auto mt-3 max-w-md text-xs text-red-200/70">
              {error}
            </p>
          )}

          <button
            type="button"
            onClick={() =>
              navigate("/app/messages")
            }
            className="mt-5 rounded-xl bg-[#BDFF00] px-5 py-3 text-xs font-black uppercase tracking-wider text-black transition hover:bg-[#d1ff45]"
          >
            Back to messages
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#0A0A0A] px-4 pb-4 pt-20 text-white sm:px-6 lg:px-10 lg:pt-6">
      <div className="relative mx-auto flex min-h-[calc(100vh-7rem)] w-full max-w-4xl flex-1 flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#090909]">
        {/* Header */}
        <header className="flex items-center gap-3 border-b border-white/10 px-4 py-4 sm:px-5">
          <button
            type="button"
            onClick={() =>
              navigate("/app/messages")
            }
            className="rounded-xl border border-white/10 p-2 text-white/50 transition hover:border-white/20 hover:text-white"
            aria-label="Back to messages"
          >
            <ArrowLeft size={17} />
          </button>

          <button
            type="button"
            onClick={() =>
              navigate("/app/profile")
            }
            className="shrink-0 rounded-xl"
            aria-label={`Open ${conversation.name}'s profile`}
          >
            <ProfileAvatar
              path={conversation.profile_image_path}
              publicUrl={conversation.profile_image_url}
              name={conversation.name}
              size="sm"
              rounded="soft"
              className="h-11 w-11 transition group-hover:border-[#BDFF00]/40"
            />
          </button>

          <div className="min-w-0">
            <h1 className="truncate text-sm font-black uppercase italic">
              {conversation.name}
            </h1>

            <p className="mt-0.5 truncate text-[10px] font-bold text-[#BDFF00]">
              {conversation.role || "Devly match"}
            </p>
          </div>

          <div className="ml-auto flex items-center gap-2">
            <div className="hidden items-center gap-2 text-[9px] font-bold uppercase tracking-wider text-white/20 sm:flex">
              <span className="h-1.5 w-1.5 rounded-full bg-[#BDFF00]" />
              Matched
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((open) => !open)}
                className="rounded-xl border border-white/10 p-2 text-white/45 transition hover:border-white/20 hover:text-white"
                aria-label="Conversation actions"
              >
                <MoreVertical size={17} />
              </button>

              {menuOpen && (
                <div className="absolute right-0 top-11 z-30 w-48 overflow-hidden rounded-xl border border-white/10 bg-zinc-950 p-1 shadow-2xl">
                  <button
                    type="button"
                    onClick={openReport}
                    className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[10px] font-black uppercase tracking-wider text-white/65 transition hover:bg-white/5 hover:text-white"
                  >
                    <Flag size={14} />
                    Report User
                  </button>
                  <button
                    type="button"
                    onClick={unmatchUser}
                    disabled={unmatching}
                    className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[10px] font-black uppercase tracking-wider text-red-300/75 transition hover:bg-red-400/5 hover:text-red-300 disabled:opacity-40"
                  >
                    <UserX size={14} />
                    {unmatching ? "Removing..." : "Unmatch"}
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Success */}
        {success && (
          <div className="flex items-center justify-between gap-3 border-b border-[#BDFF00]/20 bg-[#BDFF00]/[0.06] px-4 py-3 text-xs text-[#BDFF00]">
            <span>{success}</span>

            <button
              type="button"
              onClick={() => setSuccess("")}
              className="shrink-0 text-[#BDFF00]/50 transition hover:text-[#BDFF00]"
              aria-label="Dismiss success"
            >
              <X size={15} />
            </button>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="flex items-center justify-between gap-3 border-b border-red-400/20 bg-red-400/5 px-4 py-3 text-xs text-red-200">
            <span>{error}</span>

            <button
              type="button"
              onClick={() => setError("")}
              className="shrink-0 text-white/35 transition hover:text-white"
              aria-label="Dismiss error"
            >
              <X size={15} />
            </button>
          </div>
        )}

        {/* Messages */}
        <main className="flex-1 overflow-y-auto px-4 py-5 sm:px-6">
          {messages.length === 0 ? (
            <EmptyConversation
              name={conversation.name}
            />
          ) : (
            <div className="mx-auto flex max-w-2xl flex-col gap-3">
              {messages.map((message) => {
                const mine =
                  message.sender_id === user.id;

                return (
                  <MessageBubble
                    key={message.id}
                    message={message}
                    mine={mine}
                  />
                );
              })}

              <div ref={bottomRef} />
            </div>
          )}
        </main>

        {reportOpen && (
          <ReportModal
            name={conversation.name}
            messages={messages}
            reason={reportReason}
            details={reportDetails}
            selectedMessageIds={selectedMessageIds}
            submitting={reporting}
            onReasonChange={setReportReason}
            onDetailsChange={setReportDetails}
            onToggleMessage={toggleReportMessage}
            onClose={() => setReportOpen(false)}
            onSubmit={submitReport}
          />
        )}

        {/* Composer */}
        <form
          onSubmit={sendMessage}
          className="border-t border-white/10 bg-[#090909] p-3 sm:p-4"
        >
          <div className="mx-auto flex max-w-2xl items-end gap-2">
            <div className="relative flex-1">
              <textarea
                ref={textareaRef}
                value={text}
                onChange={(event) =>
                  setText(event.target.value)
                }
                onKeyDown={handleKeyDown}
                maxLength={MAX_MESSAGE_LENGTH}
                rows={1}
                placeholder="Write a message..."
                disabled={sending}
                className="max-h-32 min-h-12 w-full resize-none rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 pr-16 text-sm text-white outline-none placeholder:text-white/25 transition focus:border-[#BDFF00]/40 disabled:opacity-50"
              />

              <span
                className={`pointer-events-none absolute bottom-2 right-3 text-[8px] font-bold ${
                  text.length >= MAX_MESSAGE_LENGTH
                    ? "text-red-300"
                    : "text-white/15"
                }`}
              >
                {text.length}/{MAX_MESSAGE_LENGTH}
              </span>
            </div>

            <button
              type="submit"
              disabled={!text.trim() || sending}
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#BDFF00] text-black transition hover:bg-[#d1ff45] disabled:cursor-not-allowed disabled:opacity-30"
              aria-label="Send message"
            >
              {sending ? (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-black/20 border-t-black" />
              ) : (
                <Send size={17} />
              )}
            </button>
          </div>

          <p className="mx-auto mt-2 max-w-2xl text-[9px] text-white/20">
            Text and links only · Enter to send · Shift +
            Enter for a new line
          </p>
        </form>
      </div>
    </div>
  );
}

function ReportModal({
  name,
  messages,
  reason,
  details,
  selectedMessageIds,
  submitting,
  onReasonChange,
  onDetailsChange,
  onToggleMessage,
  onClose,
  onSubmit,
}) {
  const reasons = [
    { value: "Harassment or abuse", label: "Harassment or abuse" },
    {
      value: "Sexual or inappropriate content",
      label: "Sexual or inappropriate content",
    },
    { value: "Spam or scam", label: "Spam or scam" },
    {
      value: "Hate or discrimination",
      label: "Hate or discrimination",
    },
    {
      value: "Threats or dangerous behavior",
      label: "Threats or dangerous behavior",
    },
    {
      value: "Fake or misleading profile",
      label: "Fake or misleading profile",
    },
    {
      value: "Unwanted solicitation",
      label: "Unwanted solicitation",
    },
    { value: "Other", label: "Other" },
  ];

  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <form onSubmit={onSubmit} className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-white/10 bg-zinc-950 p-5 shadow-2xl sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.25em] text-red-300">Safety report</p>
            <h2 className="mt-2 text-xl font-black uppercase italic">Report {name || "this user"}.</h2>
            <p className="mt-2 text-xs leading-5 text-white/35">Tell us what happened. You can optionally select messages as evidence.</p>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-2 text-white/30 hover:text-white" aria-label="Close report">
            <X size={17} />
          </button>
        </div>

        <div className="mt-6 space-y-2">
          {reasons.map((item) => (
            <button
              type="button"
              key={item.value}
              onClick={() => onReasonChange(item.value)}
              className={`w-full rounded-xl border px-3 py-3 text-left text-[10px] font-black uppercase tracking-wider transition ${reason === item.value ? "border-[#BDFF00] bg-[#BDFF00]/10 text-[#BDFF00]" : "border-white/10 bg-black text-white/50 hover:border-white/20 hover:text-white"}`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {messages.length > 0 && (
          <div className="mt-6">
            <p className="mb-2 text-[9px] font-black uppercase tracking-wider text-white/30">Select evidence (optional)</p>
            <div className="max-h-48 space-y-2 overflow-y-auto">
              {messages.map((message) => {
                const selected = selectedMessageIds.includes(String(message.id));
                return (
                  <button
                    type="button"
                    key={message.id}
                    onClick={() => onToggleMessage(message.id)}
                    className={`flex w-full gap-3 rounded-xl border p-3 text-left transition ${selected ? "border-[#BDFF00]/50 bg-[#BDFF00]/5" : "border-white/10 bg-black hover:border-white/20"}`}
                  >
                    <span className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${selected ? "border-[#BDFF00] bg-[#BDFF00] text-black" : "border-white/15"}`}>
                      {selected && <span className="text-[9px] font-black">✓</span>}
                    </span>
                    <span className="line-clamp-3 text-xs leading-5 text-white/55">{message.message}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <textarea
          value={details}
          onChange={(event) => onDetailsChange(event.target.value)}
          maxLength={1000}
          rows={4}
          placeholder="Additional details (optional)"
          className="mt-5 w-full resize-none rounded-xl border border-white/10 bg-black p-3 text-xs text-white outline-none placeholder:text-white/20 focus:border-[#BDFF00]/40"
        />

        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-xl border border-white/10 px-4 py-3 text-[10px] font-black uppercase tracking-wider text-white/45 hover:text-white">Cancel</button>
          <button type="submit" disabled={!reason || submitting} className="rounded-xl bg-[#BDFF00] px-5 py-3 text-[10px] font-black uppercase tracking-wider text-black disabled:cursor-not-allowed disabled:opacity-40">
            {submitting ? "Submitting..." : "Submit Report"}
          </button>
        </div>
      </form>
    </div>
  );
}

function EmptyConversation({ name }) {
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

      <p className="mt-2 max-w-xs text-sm text-white/35">
        Say hello to {name}, share an idea, or start planning
        what you'll build.
      </p>
    </div>
  );
}

function MessageBubble({ message, mine }) {
  return (
    <div
      className={`flex ${
        mine ? "justify-end" : "justify-start"
      }`}
    >
      <div
        className={`max-w-[82%] rounded-2xl px-4 py-3 sm:max-w-[70%] ${
          mine
            ? "rounded-br-md bg-[#BDFF00] text-black"
            : "rounded-bl-md border border-white/10 bg-white/[0.04] text-white"
        }`}
      >
        <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">
          {message.message}
        </p>

        <p
          className={`mt-1.5 text-[9px] ${
            mine
              ? "text-black/45"
              : "text-white/20"
          }`}
        >
          {formatMessageTime(message.created_at)}
        </p>
      </div>
    </div>
  );
}

function formatMessageTime(value) {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return date.toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });
}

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