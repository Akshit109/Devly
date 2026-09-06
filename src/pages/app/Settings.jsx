// src/pages/app/Settings.jsx

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Bell,
  Check,
  ChevronRight,
  Eye,
  EyeOff,
  LogOut,
  Shield,
  Trash2,
  UserRound,
  LoaderCircle,
  AlertTriangle,
} from "lucide-react";

import { supabase } from "../../lib/supabase";

const DEFAULT_SETTINGS = {
  showAge: true,
  showLocation: true,
  showOnlineStatus: true,
  likeNotifications: true,
  matchNotifications: true,
  messageNotifications: true,
};

export default function Settings() {
  const navigate = useNavigate();

  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [savedSettings, setSavedSettings] = useState(DEFAULT_SETTINGS);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showDeleteModal, setShowDeleteModal] = useState(false);

  useEffect(() => {
    loadPreferences();
  }, []);

  async function loadPreferences() {
    setLoading(true);
    setError("");
    setSuccess("");

    const { data, error: preferencesError } = await supabase.rpc(
      "get_my_preferences"
    );

    if (preferencesError) {
      console.error("Failed to load preferences:", preferencesError);
      setError(
        preferencesError.message || "Failed to load your preferences."
      );
      setLoading(false);
      return;
    }

    const row = Array.isArray(data) ? data[0] : data;

    if (row) {
      const loadedSettings = {
        showAge: row.show_age ?? true,
        showLocation: row.show_location ?? true,
        showOnlineStatus: row.show_online_status ?? true,
        likeNotifications: row.like_notifications ?? true,
        matchNotifications: row.match_notifications ?? true,
        messageNotifications: row.message_notifications ?? true,
      };

      setSettings(loadedSettings);
      setSavedSettings(loadedSettings);
    }

    setLoading(false);
  }

  function updateSetting(key, value) {
    setSettings((current) => ({
      ...current,
      [key]: value,
    }));

    setSuccess("");
    setError("");
  }

  async function saveSettings() {
    if (saving) return;

    setSaving(true);
    setError("");
    setSuccess("");

    const { error: saveError } = await supabase.rpc(
      "update_my_preferences",
      {
        p_show_age: settings.showAge,
        p_show_location: settings.showLocation,
        p_show_online_status: settings.showOnlineStatus,
        p_like_notifications: settings.likeNotifications,
        p_match_notifications: settings.matchNotifications,
        p_message_notifications: settings.messageNotifications,
      }
    );

    if (saveError) {
      console.error("Failed to save preferences:", saveError);
      setError(
        saveError.message || "Failed to save your preferences."
      );
      setSaving(false);
      return;
    }

    setSavedSettings(settings);
    setSuccess("Settings saved successfully.");
    setSaving(false);

    window.setTimeout(() => {
      setSuccess("");
    }, 2500);
  }

  function hasUnsavedChanges() {
    return (
      settings.showAge !== savedSettings.showAge ||
      settings.showLocation !== savedSettings.showLocation ||
      settings.showOnlineStatus !== savedSettings.showOnlineStatus ||
      settings.likeNotifications !== savedSettings.likeNotifications ||
      settings.matchNotifications !== savedSettings.matchNotifications ||
      settings.messageNotifications !== savedSettings.messageNotifications
    );
  }

  async function handleLogout() {
    if (loggingOut) return;

    setLoggingOut(true);
    setError("");

    const { error: logoutError } = await supabase.auth.signOut();

    if (logoutError) {
      console.error("Logout failed:", logoutError);
      setError(logoutError.message || "Failed to log out.");
      setLoggingOut(false);
      return;
    }

    navigate("/login", { replace: true });
  }

  function handleDeleteAccount() {
    /*
      Account deletion will be implemented separately.

      Do NOT delete auth.users directly from the browser.
      The final implementation should use a secure backend/RPC
      flow with proper authentication and cascading cleanup.
    */

    setShowDeleteModal(false);

    setError(
      "Account deletion is not enabled yet. Your account is safe and unchanged."
    );
  }

  if (loading) {
    return (
      <div className="min-h-[calc(100vh-80px)] bg-[#0A0A0A] text-white">
        <div className="mx-auto flex min-h-[calc(100vh-80px)] max-w-4xl items-center justify-center px-4">
          <div className="flex items-center gap-3 text-white/50">
            <LoaderCircle className="animate-spin" size={20} />
            <span className="text-sm uppercase tracking-wider">
              Loading settings...
            </span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-80px)] bg-[#0A0A0A] text-white">
      <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="mb-6 inline-flex items-center gap-2 text-sm text-white/50 transition hover:text-white"
          >
            <ArrowLeft size={17} />
            Back
          </button>

          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-[0.25em] text-[#BDFF00]">
                Account
              </p>

              <h1 className="text-4xl font-black italic uppercase tracking-tight sm:text-5xl">
                Settings
              </h1>

              <p className="mt-3 max-w-xl text-sm leading-6 text-white/45">
                Control your privacy, notifications, account access and
                security preferences.
              </p>
            </div>

            <div className="hidden h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.03] sm:flex">
              <UserRound
                size={25}
                className="text-[#BDFF00]"
                strokeWidth={1.5}
              />
            </div>
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="mb-6 flex items-start gap-3 rounded-2xl border border-red-500/20 bg-red-500/[0.06] p-4">
            <AlertTriangle
              size={18}
              className="mt-0.5 shrink-0 text-red-400"
            />

            <p className="text-sm leading-5 text-red-300">
              {error}
            </p>
          </div>
        )}

        {/* Success */}
        {success && (
          <div className="mb-6 flex items-center gap-3 rounded-2xl border border-[#BDFF00]/20 bg-[#BDFF00]/[0.06] p-4">
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#BDFF00] text-black">
              <Check size={15} strokeWidth={3} />
            </div>

            <p className="text-sm text-[#BDFF00]">{success}</p>
          </div>
        )}

        <div className="space-y-6">
          {/* Privacy */}
          <SettingsSection
            icon={Eye}
            title="Privacy"
            description="Control what other developers can see on your profile."
          >
            <SettingToggle
              icon={settings.showAge ? Eye : EyeOff}
              title="Show age"
              description="Display your age on your profile and discovery cards."
              checked={settings.showAge}
              onChange={(value) => updateSetting("showAge", value)}
            />

            <SettingToggle
              icon={settings.showLocation ? Eye : EyeOff}
              title="Show location"
              description="Display your city to other developers."
              checked={settings.showLocation}
              onChange={(value) =>
                updateSetting("showLocation", value)
              }
            />

            <SettingToggle
              icon={settings.showOnlineStatus ? Eye : EyeOff}
              title="Show online status"
              description="Allow others to see whether you are currently online."
              checked={settings.showOnlineStatus}
              onChange={(value) =>
                updateSetting("showOnlineStatus", value)
              }
            />
          </SettingsSection>

          {/* Notifications */}
          <SettingsSection
            icon={Bell}
            title="Notifications"
            description="Choose which activity notifications you want to receive."
          >
            <SettingToggle
              icon={Bell}
              title="New likes"
              description="Get notified when someone likes your profile."
              checked={settings.likeNotifications}
              onChange={(value) =>
                updateSetting("likeNotifications", value)
              }
            />

            <SettingToggle
              icon={Bell}
              title="New matches"
              description="Get notified when you and another developer match."
              checked={settings.matchNotifications}
              onChange={(value) =>
                updateSetting("matchNotifications", value)
              }
            />

            <SettingToggle
              icon={Bell}
              title="New messages"
              description="Get notified when you receive a new message."
              checked={settings.messageNotifications}
              onChange={(value) =>
                updateSetting("messageNotifications", value)
              }
            />
          </SettingsSection>

          {/* Daily Likes */}
          <SettingsSection
            icon={Shield}
            title="Daily likes"
            description="Your free Devly account includes 20 likes every day."
          >
            <div className="flex items-center justify-between gap-4 px-1 py-2">
              <div>
                <p className="text-sm font-semibold text-white">
                  Free plan
                </p>

                <p className="mt-1 text-xs text-white/40">
                  20 right swipes reset at midnight in your local
                  timezone.
                </p>
              </div>

              <span className="shrink-0 rounded-full border border-[#BDFF00]/20 bg-[#BDFF00]/[0.06] px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-[#BDFF00]">
                20 / day
              </span>
            </div>
          </SettingsSection>

          {/* Account */}
          <SettingsSection
            icon={UserRound}
            title="Account"
            description="Manage your Devly account and session."
          >
            <ActionRow
              icon={UserRound}
              title="Edit profile"
              description="Update your profile, tech stack, projects and links."
              onClick={() => navigate("/app/profile")}
            />

            <ActionRow
              icon={LogOut}
              title={loggingOut ? "Logging out..." : "Log out"}
              description="Sign out of your current Devly session."
              onClick={handleLogout}
              disabled={loggingOut}
              danger
              loading={loggingOut}
            />
          </SettingsSection>

          {/* Safety */}
          <SettingsSection
            icon={Shield}
            title="Safety & security"
            description="A few things to keep your Devly account secure."
          >
            <div className="space-y-3">
              <SecurityPoint>
                Never share your Devly password with anyone.
              </SecurityPoint>

              <SecurityPoint>
                Report or block users who violate community rules.
              </SecurityPoint>

              <SecurityPoint>
                Only matched users can access your private chat.
              </SecurityPoint>

              <SecurityPoint>
                Keep your profile links accurate and up to date.
              </SecurityPoint>
            </div>
          </SettingsSection>

          {/* Danger Zone */}
          <section className="overflow-hidden rounded-3xl border border-red-500/20 bg-red-500/[0.025]">
            <div className="border-b border-red-500/10 px-5 py-5 sm:px-6">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-red-500/20 bg-red-500/[0.06]">
                  <Trash2 size={18} className="text-red-400" />
                </div>

                <div>
                  <h2 className="text-sm font-black uppercase tracking-wider text-red-300">
                    Danger zone
                  </h2>

                  <p className="mt-1 text-xs leading-5 text-white/40">
                    Destructive account actions. These cannot be undone.
                  </p>
                </div>
              </div>
            </div>

            <div className="px-5 py-5 sm:px-6">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <p className="text-sm font-semibold text-white">
                    Delete account
                  </p>

                  <p className="mt-1 max-w-lg text-xs leading-5 text-white/40">
                    Permanently remove your Devly account and associated
                    data.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setShowDeleteModal(true)}
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-red-500/25 bg-red-500/[0.06] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-red-300 transition hover:border-red-500/40 hover:bg-red-500/[0.1]"
                >
                  <Trash2 size={15} />
                  Delete account
                </button>
              </div>
            </div>
          </section>

          {/* Save */}
          <div className="sticky bottom-4 z-20 pt-2">
            <div className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-[#090909]/95 p-3 shadow-2xl backdrop-blur-xl sm:flex-row sm:items-center sm:justify-between">
              <div className="px-2">
                {hasUnsavedChanges() ? (
                  <p className="text-xs text-white/45">
                    You have unsaved changes.
                  </p>
                ) : (
                  <p className="text-xs text-white/25">
                    Your preferences are up to date.
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={saveSettings}
                disabled={saving || !hasUnsavedChanges()}
                className={[
                  "inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-xs font-black uppercase tracking-wider transition",
                  saving || !hasUnsavedChanges()
                    ? "cursor-not-allowed bg-white/10 text-white/30"
                    : "bg-[#BDFF00] text-black hover:bg-[#caff33]",
                ].join(" ")}
              >
                {saving ? (
                  <>
                    <LoaderCircle
                      size={15}
                      className="animate-spin"
                    />
                    Saving...
                  </>
                ) : (
                  <>
                    <Check size={15} strokeWidth={3} />
                    Save settings
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Delete modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-4 backdrop-blur-sm">
          <div className="w-full max-w-md overflow-hidden rounded-3xl border border-white/10 bg-[#090909] shadow-2xl">
            <div className="border-b border-white/10 px-6 py-6">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-red-500/20 bg-red-500/[0.06]">
                <Trash2 size={21} className="text-red-400" />
              </div>

              <h2 className="text-xl font-black italic uppercase">
                Delete account?
              </h2>

              <p className="mt-3 text-sm leading-6 text-white/45">
                This action will permanently delete your Devly account
                and associated data. This cannot be undone.
              </p>
            </div>

            <div className="flex flex-col-reverse gap-3 px-6 py-5 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setShowDeleteModal(false)}
                className="rounded-xl border border-white/10 px-4 py-3 text-xs font-bold uppercase tracking-wider text-white/60 transition hover:bg-white/[0.04] hover:text-white"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleDeleteAccount}
                className="rounded-xl border border-red-500/20 bg-red-500/[0.08] px-4 py-3 text-xs font-black uppercase tracking-wider text-red-300 transition hover:bg-red-500/[0.14]"
              >
                Delete account
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Components                                                                  */
/* -------------------------------------------------------------------------- */

function SettingsSection({
  icon: Icon,
  title,
  description,
  children,
}) {
  return (
    <section className="overflow-hidden rounded-3xl border border-white/10 bg-[#090909]">
      <div className="border-b border-white/10 px-5 py-5 sm:px-6">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#BDFF00]/15 bg-[#BDFF00]/[0.05]">
            <Icon
              size={18}
              className="text-[#BDFF00]"
              strokeWidth={1.8}
            />
          </div>

          <div>
            <h2 className="text-sm font-black uppercase tracking-wider text-white">
              {title}
            </h2>

            <p className="mt-1 text-xs leading-5 text-white/40">
              {description}
            </p>
          </div>
        </div>
      </div>

      <div className="divide-y divide-white/[0.07] px-5 sm:px-6">
        {children}
      </div>
    </section>
  );
}

function SettingToggle({
  icon: Icon,
  title,
  description,
  checked,
  onChange,
}) {
  return (
    <div className="flex items-center justify-between gap-5 py-5">
      <div className="flex min-w-0 items-start gap-3">
        <div className="mt-0.5 hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/[0.03] text-white/30 sm:flex">
          <Icon size={17} strokeWidth={1.7} />
        </div>

        <div className="min-w-0">
          <p className="text-sm font-semibold text-white">
            {title}
          </p>

          <p className="mt-1 max-w-xl text-xs leading-5 text-white/40">
            {description}
          </p>
        </div>
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={`${title}: ${checked ? "enabled" : "disabled"}`}
        onClick={() => onChange(!checked)}
        className={[
          "relative h-7 w-12 shrink-0 rounded-full border transition",
          checked
            ? "border-[#BDFF00]/30 bg-[#BDFF00]"
            : "border-white/10 bg-white/10",
        ].join(" ")}
      >
        <span
          className={[
            "absolute top-1/2 h-5 w-5 -translate-y-1/2 rounded-full transition-all",
            checked
              ? "left-[25px] bg-black"
              : "left-[3px] bg-white/40",
          ].join(" ")}
        />
      </button>
    </div>
  );
}

function ActionRow({
  icon: Icon,
  title,
  description,
  onClick,
  disabled = false,
  danger = false,
  loading = false,
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={[
        "group flex w-full items-center gap-4 py-5 text-left transition",
        disabled ? "cursor-not-allowed opacity-50" : "",
      ].join(" ")}
    >
      <div
        className={[
          "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border",
          danger
            ? "border-red-500/15 bg-red-500/[0.04] text-red-400"
            : "border-white/10 bg-white/[0.03] text-white/45",
        ].join(" ")}
      >
        {loading ? (
          <LoaderCircle size={18} className="animate-spin" />
        ) : (
          <Icon size={18} strokeWidth={1.7} />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <p
          className={[
            "text-sm font-semibold",
            danger ? "text-red-300" : "text-white",
          ].join(" ")}
        >
          {title}
        </p>

        <p className="mt-1 text-xs leading-5 text-white/40">
          {description}
        </p>
      </div>

      {!disabled && (
        <ChevronRight
          size={17}
          className="shrink-0 text-white/20 transition group-hover:translate-x-0.5 group-hover:text-white/50"
        />
      )}
    </button>
  );
}

function SecurityPoint({ children }) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] px-4 py-3">
      <div className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#BDFF00]" />

      <p className="text-xs leading-5 text-white/45">
        {children}
      </p>
    </div>
  );
}