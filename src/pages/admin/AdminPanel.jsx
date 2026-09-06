import { useEffect, useState } from "react";
import {
  Search,
  ShieldCheck,
  Ban,
  CheckCircle2,
  Trash2,
  KeyRound,
  LogOut,
  RefreshCw,
  UserRound,
  X,
  AlertTriangle,
  LoaderCircle,
} from "lucide-react";

import { supabase } from "../../lib/supabase";
import ProfileAvatar from "../../components/common/ProfileAvatar";

export default function AdminPanel() {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  const [selectedUser, setSelectedUser] = useState(null);

  const [banModal, setBanModal] = useState(false);
  const [passwordModal, setPasswordModal] = useState(false);
  const [deleteModal, setDeleteModal] = useState(false);

  const [banMessage, setBanMessage] = useState(
    "Your Devly account has been banned. Please contact the admin for assistance."
  );

  const [newPassword, setNewPassword] = useState("");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    loadUsers();
  }, []);

  async function loadUsers(searchTerm = search) {
    setLoading(true);
    setError("");

    const { data, error: rpcError } = await supabase.rpc(
      "admin_search_users",
      {
        p_search: searchTerm.trim(),
        p_limit: 100,
        p_offset: 0,
      }
    );

    if (rpcError) {
      console.error(rpcError);
      setError(rpcError.message || "Unable to load users.");
      setUsers([]);
    } else {
      setUsers(data || []);
    }

    setLoading(false);
  }

  async function handleSearch(event) {
    event.preventDefault();
    await loadUsers(search);
  }

  async function runEdgeAction(action, userId, extra = {}) {
    setActionLoading(true);
    setError("");
    setSuccess("");

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.access_token) {
        throw new Error("Admin session expired.");
      }

      const { data, error: functionError } =
        await supabase.functions.invoke(
          "admin-user-action",
          {
            body: {
              action,
              userId,
              ...extra,
            },
          }
        );

      if (functionError) {
        throw functionError;
      }

      if (data?.error) {
        throw new Error(data.error);
      }

      return data;
    } catch (err) {
      console.error(err);

      setError(
        err?.message ||
          "The admin action could not be completed."
      );

      return null;
    } finally {
      setActionLoading(false);
    }
  }

  async function banUser() {
    if (!selectedUser) return;

    setActionLoading(true);
    setError("");
    setSuccess("");

    const { error: rpcError } = await supabase.rpc(
      "admin_ban_user",
      {
        p_user_id: selectedUser.id,
        p_message:
          banMessage.trim() ||
          "Your Devly account has been banned. Please contact the admin for assistance.",
      }
    );

    setActionLoading(false);

    if (rpcError) {
      setError(rpcError.message || "Failed to ban user.");
      return;
    }

    setBanModal(false);

    setSuccess(
      `${selectedUser.name || "User"} has been banned.`
    );

    setSelectedUser(null);

    await loadUsers();
  }

  async function unbanUser(user) {
    setActionLoading(true);
    setError("");
    setSuccess("");

    const { error: rpcError } = await supabase.rpc(
      "admin_unban_user",
      {
        p_user_id: user.id,
      }
    );

    setActionLoading(false);

    if (rpcError) {
      setError(rpcError.message || "Failed to unban user.");
      return;
    }

    setSuccess(`${user.name || "User"} has been unbanned.`);

    await loadUsers();
  }

  async function changePassword() {
    if (!selectedUser) return;

    if (newPassword.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    const result = await runEdgeAction(
      "change_password",
      selectedUser.id,
      {
        newPassword,
      }
    );

    if (!result) return;

    setPasswordModal(false);
    setNewPassword("");

    setSuccess(
      `Password changed for ${selectedUser.name || "user"}.`
    );
  }

  async function deleteUser() {
    if (!selectedUser) return;

    const userName = selectedUser.name || "User";

    const result = await runEdgeAction(
      "delete_user",
      selectedUser.id
    );

    if (!result) return;

    setDeleteModal(false);
    setSelectedUser(null);

    setSuccess(`${userName} has been permanently deleted.`);

    await loadUsers();
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    window.location.href = "/login";
  }

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-white">
      {/* Header */}

      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0A0A0A]/95 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#BDFF00] text-black">
              <ShieldCheck size={21} />
            </div>

            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#BDFF00]">
                Devly
              </p>

              <h1 className="text-lg font-black italic uppercase">
                Admin Panel
              </h1>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-xs font-bold uppercase tracking-wider text-white/50 transition hover:bg-white/[0.04] hover:text-white"
          >
            <LogOut size={15} />
            Logout
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Page heading */}

        <div className="mb-8">
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.25em] text-[#BDFF00]">
            Management
          </p>

          <h2 className="text-4xl font-black italic uppercase tracking-tight">
            Users
          </h2>

          <p className="mt-2 text-sm text-white/40">
            Search and manage Devly users.
          </p>
        </div>

        {/* Alerts */}

        {error && (
          <div className="mb-5 flex items-start gap-3 rounded-2xl border border-red-500/20 bg-red-500/[0.06] p-4">
            <AlertTriangle
              size={18}
              className="mt-0.5 shrink-0 text-red-400"
            />

            <p className="text-sm text-red-300">
              {error}
            </p>

            <button
              type="button"
              onClick={() => setError("")}
              className="ml-auto text-white/30 hover:text-white"
            >
              <X size={17} />
            </button>
          </div>
        )}

        {success && (
          <div className="mb-5 flex items-center gap-3 rounded-2xl border border-[#BDFF00]/20 bg-[#BDFF00]/[0.06] p-4">
            <CheckCircle2
              size={18}
              className="text-[#BDFF00]"
            />

            <p className="text-sm text-[#BDFF00]">
              {success}
            </p>

            <button
              type="button"
              onClick={() => setSuccess("")}
              className="ml-auto text-white/30 hover:text-white"
            >
              <X size={17} />
            </button>
          </div>
        )}

        {/* Search */}

        <form
          onSubmit={handleSearch}
          className="mb-6 flex flex-col gap-3 sm:flex-row"
        >
          <div className="relative flex-1">
            <Search
              size={18}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-white/30"
            />

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name or username..."
              className="h-12 w-full rounded-xl border border-white/10 bg-[#090909] pl-11 pr-4 text-sm text-white outline-none transition placeholder:text-white/25 focus:border-[#BDFF00]/40"
            />
          </div>

          <button
            type="submit"
            className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#BDFF00] px-6 text-xs font-black uppercase tracking-wider text-black transition hover:bg-[#caff33]"
          >
            <Search size={16} />
            Search
          </button>

          <button
            type="button"
            onClick={() => loadUsers()}
            className="inline-flex h-12 items-center justify-center rounded-xl border border-white/10 bg-[#090909] px-4 text-white/50 transition hover:bg-white/[0.04] hover:text-white"
          >
            <RefreshCw
              size={17}
              className={loading ? "animate-spin" : ""}
            />
          </button>
        </form>

        {/* Users */}

        <div className="overflow-hidden rounded-3xl border border-white/10 bg-[#090909]">
          <div className="border-b border-white/10 px-5 py-4">
            <p className="text-xs font-bold uppercase tracking-wider text-white/40">
              {users.length} users
            </p>
          </div>

          {loading ? (
            <div className="flex min-h-64 items-center justify-center">
              <div className="flex items-center gap-3 text-white/40">
                <LoaderCircle
                  size={19}
                  className="animate-spin"
                />
                Loading users...
              </div>
            </div>
          ) : users.length === 0 ? (
            <div className="flex min-h-64 flex-col items-center justify-center px-6 text-center">
              <UserRound
                size={35}
                className="mb-3 text-white/15"
              />

              <p className="text-sm font-semibold text-white/60">
                No users found
              </p>

              <p className="mt-1 text-xs text-white/30">
                Try a different name or username.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-white/[0.06]">
              {users.map((user) => (
                <AdminUserRow
                  key={user.id}
                  user={user}
                  onBan={() => {
                    setSelectedUser(user);
                    setBanMessage(
                      user.ban_message ||
                        "Your Devly account has been banned. Please contact the admin for assistance."
                    );
                    setBanModal(true);
                  }}
                  onUnban={() => unbanUser(user)}
                  onPassword={() => {
                    setSelectedUser(user);
                    setNewPassword("");
                    setPasswordModal(true);
                  }}
                  onDelete={() => {
                    setSelectedUser(user);
                    setDeleteModal(true);
                  }}
                />
              ))}
            </div>
          )}
        </div>
      </main>

      {/* Ban Modal */}

      {banModal && selectedUser && (
        <Modal
          title="Ban user"
          icon={Ban}
          onClose={() => setBanModal(false)}
        >
          <p className="mb-5 text-sm leading-6 text-white/45">
            Ban{" "}
            <span className="font-semibold text-white">
              {selectedUser.name}
            </span>
            ? They will see the ban message when they try to
            access Devly.
          </p>

          <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-white/40">
            Message shown to user
          </label>

          <textarea
            value={banMessage}
            onChange={(e) =>
              setBanMessage(e.target.value)
            }
            rows={4}
            maxLength={500}
            className="w-full resize-none rounded-xl border border-white/10 bg-white/[0.03] p-4 text-sm text-white outline-none placeholder:text-white/20 focus:border-[#BDFF00]/40"
          />

          <div className="mt-2 text-right text-[11px] text-white/25">
            {banMessage.length}/500
          </div>

          <div className="mt-5 flex justify-end gap-3">
            <ModalButton
              onClick={() => setBanModal(false)}
            >
              Cancel
            </ModalButton>

            <ModalButton
              primary
              disabled={actionLoading}
              onClick={banUser}
            >
              {actionLoading ? (
                <LoaderCircle
                  size={15}
                  className="animate-spin"
                />
              ) : (
                <Ban size={15} />
              )}
              Ban user
            </ModalButton>
          </div>
        </Modal>
      )}

      {/* Password Modal */}

      {passwordModal && selectedUser && (
        <Modal
          title="Change password"
          icon={KeyRound}
          onClose={() => setPasswordModal(false)}
        >
          <p className="mb-5 text-sm leading-6 text-white/45">
            Set a new password for{" "}
            <span className="font-semibold text-white">
              {selectedUser.name}
            </span>
            .
          </p>

          <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-white/40">
            New password
          </label>

          <input
            type="password"
            value={newPassword}
            onChange={(e) =>
              setNewPassword(e.target.value)
            }
            placeholder="Minimum 8 characters"
            minLength={8}
            className="h-12 w-full rounded-xl border border-white/10 bg-white/[0.03] px-4 text-sm text-white outline-none placeholder:text-white/20 focus:border-[#BDFF00]/40"
          />

          <p className="mt-2 text-xs text-white/25">
            The user's current password will immediately stop
            working.
          </p>

          <div className="mt-5 flex justify-end gap-3">
            <ModalButton
              onClick={() => setPasswordModal(false)}
            >
              Cancel
            </ModalButton>

            <ModalButton
              primary
              disabled={
                actionLoading ||
                newPassword.length < 8
              }
              onClick={changePassword}
            >
              {actionLoading ? (
                <LoaderCircle
                  size={15}
                  className="animate-spin"
                />
              ) : (
                <KeyRound size={15} />
              )}
              Change password
            </ModalButton>
          </div>
        </Modal>
      )}

      {/* Delete Modal */}

      {deleteModal && selectedUser && (
        <Modal
          title="Delete account"
          icon={Trash2}
          danger
          onClose={() => setDeleteModal(false)}
        >
          <p className="text-sm leading-6 text-white/45">
            Permanently delete{" "}
            <span className="font-semibold text-white">
              {selectedUser.name}
            </span>
            ?
          </p>

          <div className="mt-4 rounded-xl border border-red-500/15 bg-red-500/[0.05] p-4">
            <p className="text-xs leading-5 text-red-300">
              This removes the user's Devly account. This action
              cannot be undone.
            </p>
          </div>

          <div className="mt-5 flex justify-end gap-3">
            <ModalButton
              onClick={() => setDeleteModal(false)}
            >
              Cancel
            </ModalButton>

            <ModalButton
              danger
              disabled={actionLoading}
              onClick={deleteUser}
            >
              {actionLoading ? (
                <LoaderCircle
                  size={15}
                  className="animate-spin"
                />
              ) : (
                <Trash2 size={15} />
              )}
              Delete permanently
            </ModalButton>
          </div>
        </Modal>
      )}
    </div>
  );
}

function AdminUserRow({
  user,
  onBan,
  onUnban,
  onPassword,
  onDelete,
}) {
  return (
    <div className="flex flex-col gap-4 px-5 py-5 lg:flex-row lg:items-center lg:px-6">
      <div className="flex min-w-0 flex-1 items-center gap-4">
        <ProfileAvatar
          path={user.profile_image_path}
          name={user.name}
          size="md"
        />

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="truncate text-sm font-bold text-white">
              {user.name || "Unnamed user"}
            </h3>

            {user.is_banned && (
              <span className="rounded-full border border-red-500/20 bg-red-500/[0.06] px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-red-300">
                Banned
              </span>
            )}
          </div>

          <p className="mt-1 truncate text-xs text-white/35">
            @{user.username || "no-username"}
          </p>

          <p className="mt-1 truncate text-xs text-white/25">
            {user.college_company ||
              user.city ||
              "No additional information"}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {user.is_banned ? (
          <AdminActionButton
            icon={CheckCircle2}
            label="Unban"
            onClick={onUnban}
          />
        ) : (
          <AdminActionButton
            icon={Ban}
            label="Ban"
            onClick={onBan}
          />
        )}

        <AdminActionButton
          icon={KeyRound}
          label="Password"
          onClick={onPassword}
        />

        <AdminActionButton
          icon={Trash2}
          label="Delete"
          danger
          onClick={onDelete}
        />
      </div>
    </div>
  );
}

function AdminActionButton({
  icon: Icon,
  label,
  onClick,
  danger = false,
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        "inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-[11px] font-bold uppercase tracking-wider transition",
        danger
          ? "border-red-500/15 bg-red-500/[0.04] text-red-300 hover:bg-red-500/[0.1]"
          : "border-white/10 bg-white/[0.02] text-white/45 hover:bg-white/[0.05] hover:text-white",
      ].join(" ")}
    >
      <Icon size={14} />
      {label}
    </button>
  );
}

function Modal({
  title,
  icon: Icon,
  danger = false,
  onClose,
  children,
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-4 backdrop-blur-sm">
      <div className="w-full max-w-md overflow-hidden rounded-3xl border border-white/10 bg-[#090909] shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-5">
          <div className="flex items-center gap-3">
            <div
              className={[
                "flex h-10 w-10 items-center justify-center rounded-xl border",
                danger
                  ? "border-red-500/20 bg-red-500/[0.05] text-red-400"
                  : "border-[#BDFF00]/15 bg-[#BDFF00]/[0.04] text-[#BDFF00]",
              ].join(" ")}
            >
              <Icon size={18} />
            </div>

            <h2 className="text-sm font-black uppercase tracking-wider">
              {title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="text-white/30 transition hover:text-white"
          >
            <X size={19} />
          </button>
        </div>

        <div className="px-6 py-6">
          {children}
        </div>
      </div>
    </div>
  );
}

function ModalButton({
  children,
  onClick,
  primary = false,
  danger = false,
  disabled = false,
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={[
        "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs font-black uppercase tracking-wider transition",
        disabled
          ? "cursor-not-allowed bg-white/10 text-white/25"
          : primary
          ? "bg-[#BDFF00] text-black hover:bg-[#caff33]"
          : danger
          ? "bg-red-500/[0.08] text-red-300 hover:bg-red-500/[0.14]"
          : "border border-white/10 text-white/50 hover:bg-white/[0.04] hover:text-white",
      ].join(" ")}
    >
      {children}
    </button>
  );
}