import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  Compass,
  Heart,
  MessageCircle,
  Users,
  UserRound,
  Settings,
  Bell,
  LogOut,
  Code2,
  Menu,
  X,
} from "lucide-react";
import { useState } from "react";

const navigation = [
  {
    label: "Discover",
    path: "/app/discover",
    icon: Compass,
  },
  {
    label: "Likes",
    path: "/app/likes",
    icon: Heart,
  },
  {
    label: "Matches",
    path: "/app/matches",
    icon: Users,
  },
  {
    label: "Messages",
    path: "/app/messages",
    icon: MessageCircle,
  },
];

const secondaryNavigation = [
  {
    label: "Profile",
    path: "/app/profile",
    icon: UserRound,
  },
  {
    label: "Notifications",
    path: "/app/notifications",
    icon: Bell,
  },
  {
    label: "Settings",
    path: "/app/settings",
    icon: Settings,
  },
];

export default function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const closeMobile = () => setMobileOpen(false);

  const handleLogout = () => {
    navigate("/login");
  };

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-white">
      {/* Ambient background */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-40 -top-40 h-96 w-96 rounded-full bg-[#BDFF00]/5 blur-[120px]" />
        <div className="absolute -bottom-40 -right-40 h-96 w-96 rounded-full bg-[#BDFF00]/5 blur-[120px]" />

        <div
          className="absolute inset-0 opacity-[0.025]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.8) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.8) 1px, transparent 1px)",
            backgroundSize: "50px 50px",
          }}
        />
      </div>

      {/* Mobile top bar */}
      <header className="fixed left-0 right-0 top-0 z-50 flex h-16 items-center justify-between border-b border-white/10 bg-[#0A0A0A]/90 px-5 backdrop-blur-xl lg:hidden">
        <button
          onClick={() => navigate("/app/discover")}
          className="flex items-center gap-2"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#BDFF00] text-black">
            <Code2 size={18} strokeWidth={2.5} />
          </div>

          <span className="text-lg font-black italic tracking-tight">
            DEVLY<span className="text-[#BDFF00]">.</span>
          </span>
        </button>

        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="rounded-lg border border-white/10 p-2 text-white/70 hover:border-[#BDFF00]/40 hover:text-[#BDFF00]"
        >
          {mobileOpen ? <X size={21} /> : <Menu size={21} />}
        </button>
      </header>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 bg-[#0A0A0A] pt-16 lg:hidden">
          <div className="flex h-full flex-col justify-between p-5">
            <div>
              <NavigationGroup
                items={navigation}
                onNavigate={closeMobile}
              />

              <div className="my-6 h-px bg-white/10" />

              <NavigationGroup
                items={secondaryNavigation}
                onNavigate={closeMobile}
              />
            </div>

            <LogoutButton onClick={handleLogout} />
          </div>
        </div>
      )}

      {/* Desktop sidebar */}
      <aside className="fixed bottom-0 left-0 top-0 z-40 hidden w-64 border-r border-white/10 bg-[#090909] lg:flex lg:flex-col">
        {/* Logo */}
        <div className="flex h-20 items-center border-b border-white/10 px-6">
          <button
            onClick={() => navigate("/app/discover")}
            className="flex items-center gap-3"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#BDFF00] text-black">
              <Code2 size={20} strokeWidth={2.5} />
            </div>

            <div className="text-xl font-black italic tracking-tight">
              DEVLY<span className="text-[#BDFF00]">.</span>
            </div>
          </button>
        </div>

        {/* Main navigation */}
        <div className="flex-1 overflow-y-auto px-4 py-7">
          <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.25em] text-white/30">
            Workspace
          </p>

          <NavigationGroup items={navigation} />

          <div className="my-7 h-px bg-white/10" />

          <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.25em] text-white/30">
            Account
          </p>

          <NavigationGroup items={secondaryNavigation} />
        </div>

        {/* User area */}
        <div className="border-t border-white/10 p-4">
          <div className="mb-3 flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.02] p-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#BDFF00] font-black text-black">
              A
            </div>

            <div className="min-w-0">
              <p className="truncate text-sm font-bold">Your Profile</p>
              <p className="truncate text-[11px] text-white/40">
                Developer
              </p>
            </div>
          </div>

          <LogoutButton onClick={handleLogout} />
        </div>
      </aside>

      {/* Main content */}
      <main className="relative min-h-screen lg:ml-64">
        <Outlet />
      </main>
    </div>
  );
}

function NavigationGroup({ items, onNavigate }) {
  return (
    <nav className="space-y-1">
      {items.map((item) => {
        const Icon = item.icon;

        return (
          <NavLink
            key={item.path}
            to={item.path}
            onClick={onNavigate}
            className={({ isActive }) =>
              [
                "group flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition-all",
                isActive
                  ? "bg-[#BDFF00] text-black"
                  : "text-white/50 hover:bg-white/[0.04] hover:text-white",
              ].join(" ")
            }
          >
            {({ isActive }) => (
              <>
                <Icon
                  size={18}
                  strokeWidth={isActive ? 2.5 : 2}
                  className={
                    isActive
                      ? "text-black"
                      : "text-white/40 group-hover:text-[#BDFF00]"
                  }
                />

                <span>{item.label}</span>

                {item.label === "Likes" && (
                  <span
                    className={`ml-auto rounded-full px-2 py-0.5 text-[9px] font-black ${
                      isActive
                        ? "bg-black/10 text-black"
                        : "bg-[#BDFF00]/10 text-[#BDFF00]"
                    }`}
                  >
                    20
                  </span>
                )}
              </>
            )}
          </NavLink>
        );
      })}
    </nav>
  );
}

function LogoutButton({ onClick }) {
  return (
    <button
      onClick={onClick}
      className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-white/40 transition hover:bg-red-500/5 hover:text-red-400"
    >
      <LogOut size={18} />
      <span>Log out</span>
    </button>
  );
}