import { useCallback, useEffect, useState } from "react";
import {
  Bell,
  Check,
  Heart,
  MessageCircle,
  Users,
  X,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import { supabase } from "../../lib/supabase";
import { useAuth } from "../../context/AuthContext";

const TYPE_META = {
  like: {
    icon: Heart,
    label: "New like",
  },
  match: {
    icon: Users,
    label: "New match",
  },
  message: {
    icon: MessageCircle,
    label: "New message",
  },
};

export default function Notifications() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadNotifications = useCallback(async () => {
    if (!user?.id) return;

    setLoading(true);
    setError("");

    try {
      const { data, error: rpcError } = await supabase.rpc(
        "get_my_notifications"
      );

      if (rpcError) throw rpcError;

      setNotifications(data || []);
    } catch (loadError) {
      console.error("Failed to load notifications:", loadError);
      setError(
        loadError?.message ||
          "We couldn't load your notifications right now."
      );
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  useEffect(() => {
    if (!user?.id) return;

    const channel = supabase
      .channel(`notifications-${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          setNotifications((current) => {
            if (current.some((item) => item.id === payload.new.id)) {
              return current;
            }

            return [payload.new, ...current];
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user?.id]);

  async function markRead(notificationId) {
    const { error: updateError } = await supabase.rpc(
      "mark_notification_read",
      {
        p_notification_id: notificationId,
      }
    );

    if (updateError) {
      console.error("Failed to mark notification read:", updateError);
      return;
    }

    setNotifications((current) =>
      current.map((item) =>
        item.id === notificationId ? { ...item, read: true } : item
      )
    );
  }

  async function markAllRead() {
    const { error: updateError } = await supabase.rpc(
      "mark_all_notifications_read"
    );

    if (updateError) {
      setError(updateError.message);
      return;
    }

    setNotifications((current) =>
      current.map((item) => ({ ...item, read: true }))
    );
  }

  async function openNotification(notification) {
    await markRead(notification.id);

    if (
      notification.type === "message" &&
      notification.conversation_id
    ) {
      navigate(`/app/messages/${notification.conversation_id}`);
      return;
    }

    if (
      notification.type === "match" &&
      notification.match_id
    ) {
      navigate("/app/matches");
      return;
    }

    if (notification.type === "like") {
      navigate("/app/likes");
    }
  }

  const unreadCount = notifications.filter((item) => !item.read).length;

  if (loading) return <PageLoading />;

  return (
    <div className="min-h-screen px-4 pb-10 pt-20 sm:px-6 lg:px-10 lg:pt-8">
      <div className="mx-auto max-w-4xl">
        <header className="mb-7 flex flex-col gap-4 border-b border-white/10 pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="mb-2 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.25em] text-[#BDFF00]">
              <Bell size={13} />
              Notifications
            </div>

            <h1 className="text-3xl font-black uppercase italic tracking-tight sm:text-4xl">
              STAY IN THE LOOP.
            </h1>

            <p className="mt-2 text-sm text-white/40">
              Likes, matches and messages that need your attention.
            </p>
          </div>

          {unreadCount > 0 && (
            <button
              type="button"
              onClick={markAllRead}
              className="flex items-center gap-2 self-start rounded-xl border border-white/10 bg-white/[0.02] px-4 py-2.5 text-[10px] font-black uppercase tracking-wider text-white/50 transition hover:border-[#BDFF00]/30 hover:text-[#BDFF00] sm:self-auto"
            >
              <Check size={14} />
              Mark all read
            </button>
          )}
        </header>

        {error && <ErrorBanner message={error} onClose={() => setError("")} />}

        {notifications.length === 0 ? (
          <EmptyNotifications />
        ) : (
          <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#090909]">
            {notifications.map((notification, index) => (
              <NotificationRow
                key={notification.id}
                notification={notification}
                onOpen={() => openNotification(notification)}
                isLast={index === notifications.length - 1}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function NotificationRow({ notification, onOpen, isLast }) {
  const meta = TYPE_META[notification.type] || TYPE_META.message;
  const Icon = meta.icon;

  return (
    <button
      type="button"
      onClick={onOpen}
      className={`flex w-full items-center gap-4 px-4 py-4 text-left transition hover:bg-white/[0.03] sm:px-5 ${
        !isLast ? "border-b border-white/10" : ""
      } ${!notification.read ? "bg-[#BDFF00]/[0.025]" : ""}`}
    >
      <div
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
          notification.read
            ? "border border-white/10 bg-white/[0.03] text-white/30"
            : "bg-[#BDFF00] text-black"
        }`}
      >
        <Icon size={18} fill={notification.type === "like" ? "currentColor" : "none"} />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="text-[9px] font-black uppercase tracking-[0.2em] text-[#BDFF00]">
            {meta.label}
          </p>

          {!notification.read && (
            <span className="h-1.5 w-1.5 rounded-full bg-[#BDFF00]" />
          )}
        </div>

        <p className="mt-1 text-sm font-semibold text-white/80">
          {notification.title}
        </p>

        {notification.body && (
          <p className="mt-1 truncate text-xs text-white/35">
            {notification.body}
          </p>
        )}

        <p className="mt-2 text-[9px] text-white/20">
          {formatNotificationTime(notification.created_at)}
        </p>
      </div>

      <span className="shrink-0 text-[9px] font-bold uppercase tracking-wider text-white/20">
        Open
      </span>
    </button>
  );
}

function formatNotificationTime(value) {
  if (!value) return "";

  const date = new Date(value);
  const now = new Date();
  const diff = now.getTime() - date.getTime();

  if (diff < 60_000) return "Just now";
  if (diff < 3_600_000) {
    return `${Math.floor(diff / 60_000)}m ago`;
  }
  if (diff < 86_400_000) {
    return `${Math.floor(diff / 3_600_000)}h ago`;
  }

  return date.toLocaleDateString([], {
    day: "numeric",
    month: "short",
  });
}

function EmptyNotifications() {
  return (
    <div className="flex min-h-[55vh] flex-col items-center justify-center text-center">
      <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.02] text-white/25">
        <Bell size={28} />
      </div>

      <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-white/30">
        All quiet
      </p>

      <h2 className="mt-3 text-3xl font-black uppercase italic">
        NOTHING NEW.
      </h2>

      <p className="mt-3 max-w-md text-sm leading-relaxed text-white/35">
        New likes, matches and messages will show up here.
      </p>
    </div>
  );
}

function PageLoading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0A0A0A] text-white">
      <div className="flex flex-col items-center gap-4">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-white/10 border-t-[#BDFF00]" />
        <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-white/40">
          Loading notifications
        </p>
      </div>
    </div>
  );
}

function ErrorBanner({ message, onClose }) {
  return (
    <div className="mb-5 flex items-center justify-between gap-4 rounded-xl border border-red-400/20 bg-red-400/5 px-4 py-3 text-xs text-red-200">
      <span>{message}</span>
      <button
        type="button"
        onClick={onClose}
        className="text-white/40 hover:text-white"
        aria-label="Dismiss error"
      >
        <X size={15} />
      </button>
    </div>
  );
}
