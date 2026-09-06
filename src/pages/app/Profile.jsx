import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  BriefcaseBusiness,
  Code2,
  Edit3,
  ExternalLink,
  FileText,
  GitBranch,
  Globe,
  Loader2,
  MapPin,
  UserRound,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import { getMyCompleteProfile } from "../../services/profile";
import ProfileAvatar from "../../components/common/ProfileAvatar";

const TECH_STATES = [
  {
    key: "know",
    label: "I Know",
  },
  {
    key: "learning",
    label: "I'm Learning",
  },
  {
    key: "want",
    label: "I Want to Learn",
  },
];

function SectionTitle({ icon: Icon, children }) {
  return (
    <div className="mb-4 flex items-center gap-2">
      <Icon size={15} className="text-[#BDFF00]" />

      <h2 className="text-[11px] font-black uppercase italic tracking-[0.18em] text-white">
        {children}
      </h2>
    </div>
  );
}

function EmptyState({ children }) {
  return (
    <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.02] px-4 py-5 text-center">
      <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-white/25">
        {children}
      </p>
    </div>
  );
}

function ExternalProfileLink({
  href,
  icon: Icon,
  label,
}) {
  if (!href) return null;

  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="group flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.02] px-4 py-3 transition hover:border-[#BDFF00]/30 hover:bg-[#BDFF00]/[0.03]"
    >
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-white/40 transition group-hover:border-[#BDFF00]/30 group-hover:text-[#BDFF00]">
        <Icon size={16} />
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-[9px] font-black uppercase tracking-[0.15em] text-white/30">
          {label}
        </p>

        <p className="mt-0.5 truncate text-xs font-semibold text-white/70 group-hover:text-white">
          {href}
        </p>
      </div>

      <ExternalLink
        size={13}
        className="shrink-0 text-white/20 transition group-hover:text-[#BDFF00]"
      />
    </a>
  );
}

export default function Profile() {
  const { user } = useAuth();

  const [completeProfile, setCompleteProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadProfile() {
    setLoading(true);
    setError("");

    try {
      const data = await getMyCompleteProfile();

      setCompleteProfile(data);
    } catch (profileError) {
      console.error(
        "Failed to load profile:",
        profileError
      );

      setError(
        profileError?.message ||
          "Couldn't load your profile."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProfile();
  }, [user?.id]);

  const profile = completeProfile?.profile || {};
  const roles = completeProfile?.roles || [];
  const technologies = completeProfile?.technologies || [];
  const lookingFor = completeProfile?.lookingFor || [];
  const projects = completeProfile?.projects || [];

  const technologiesByState = useMemo(() => {
    const grouped = {
      know: [],
      learning: [],
      want: [],
    };

    technologies.forEach((technology) => {
      const state = technology?.state;

      const name =
        technology?.technologies?.name ||
        technology?.name;

      if (
        name &&
        Object.prototype.hasOwnProperty.call(grouped, state)
      ) {
        grouped[state].push(name);
      }
    });

    return grouped;
  }, [technologies]);

  const projectData = useMemo(() => {
    return projects.map((project) => ({
      ...project,

      techStack: (
        project?.project_technologies || []
      )
        .map(
          (item) =>
            item?.technologies?.name ||
            item?.name
        )
        .filter(Boolean),
    }));
  }, [projects]);

  const locationText = useMemo(() => {
    if (profile.location_mode === "city") {
      return profile.city || "City not added";
    }

    if (profile.location_mode === "nearby") {
      if (profile.city) {
        return `${profile.city} · Within ${
          profile.radius_km || 25
        } km`;
      }

      return `Within ${
        profile.radius_km || 25
      } km`;
    }

    return "Global";
  }, [
    profile.location_mode,
    profile.city,
    profile.radius_km,
  ]);

  const memberSince = useMemo(() => {
    if (!profile.created_at) return null;

    const date = new Date(profile.created_at);

    if (Number.isNaN(date.getTime())) {
      return null;
    }

    return date.toLocaleDateString("en-US", {
      month: "short",
      year: "numeric",
    });
  }, [profile.created_at]);

  if (loading) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center bg-[#0A0A0A]">
        <div className="flex flex-col items-center gap-3">
          <Loader2
            size={26}
            className="animate-spin text-[#BDFF00]"
          />

          <p className="text-[9px] font-black uppercase tracking-[0.2em] text-white/30">
            Loading profile
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-[70vh] bg-[#0A0A0A] px-4 py-10">
        <div className="mx-auto max-w-3xl">
          <div className="rounded-2xl border border-red-400/20 bg-red-400/[0.04] p-6">
            <p className="text-xs font-bold uppercase tracking-wider text-red-300">
              {error}
            </p>

            <button
              type="button"
              onClick={loadProfile}
              className="mt-4 rounded-lg bg-[#BDFF00] px-4 py-2 text-[9px] font-black uppercase tracking-wider text-black"
            >
              Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!profile?.id) {
    return (
      <div className="min-h-[70vh] bg-[#0A0A0A] px-4 py-10">
        <div className="mx-auto max-w-3xl">
          <EmptyState>
            Profile not found
          </EmptyState>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0A0A0A] px-4 pb-16 pt-6 text-white sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        {/* Header */}
        <div className="mb-8 flex items-center justify-between gap-4">
          <div>
            <Link
              to="/app/discover"
              className="inline-flex items-center gap-2 text-[9px] font-black uppercase tracking-[0.18em] text-white/35 transition hover:text-[#BDFF00]"
            >
              <ArrowLeft size={14} />
              Back to Discover
            </Link>

            <p className="mt-5 text-[9px] font-black uppercase tracking-[0.25em] text-[#BDFF00]">
              Your Devly Profile
            </p>

            <h1 className="mt-1 text-3xl font-black italic uppercase tracking-tight text-white sm:text-4xl">
              Profile
            </h1>
          </div>

          <Link
            to="/app/profile/edit"
            className="flex items-center gap-2 rounded-xl border border-[#BDFF00]/30 bg-[#BDFF00]/[0.06] px-4 py-3 text-[9px] font-black uppercase tracking-[0.15em] text-[#BDFF00] transition hover:bg-[#BDFF00] hover:text-black"
          >
            <Edit3 size={14} />
            <span className="hidden sm:inline">
              Edit Profile
            </span>
            <span className="sm:hidden">Edit</span>
          </Link>
        </div>

        {/* Hero */}
        <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#090909]">
          {/* Ambient glow */}
          <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-[#BDFF00]/10 blur-3xl" />

          <div className="relative p-5 sm:p-8">
            <div className="flex flex-col gap-7 sm:flex-row sm:items-center">
              {/* Profile Image */}
              <div className="shrink-0">
                <ProfileAvatar
                  path={profile.profile_image_path}
                  name={profile.name}
                  size="2xl"
                  rounded="soft"
                  className="border-[#BDFF00]/20 shadow-[0_0_50px_rgba(189,255,0,0.08)]"
                />
              </div>

              {/* Basic info */}
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <h2 className="text-3xl font-black italic uppercase tracking-tight text-white sm:text-4xl">
                    {profile.name || "Unnamed User"}
                  </h2>

                  {profile.age && (
                    <span className="text-lg font-bold text-white/40">
                      {profile.age}
                    </span>
                  )}
                </div>

                {profile.username && (
                  <p className="mt-1 text-sm font-semibold text-[#BDFF00]">
                    @{profile.username}
                  </p>
                )}

                {roles.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {roles.map((role) => (
                      <span
                        key={role.id || role.name}
                        className="rounded-full border border-[#BDFF00]/20 bg-[#BDFF00]/[0.06] px-3 py-1.5 text-[9px] font-black uppercase tracking-wider text-[#BDFF00]"
                      >
                        {role.name}
                      </span>
                    ))}
                  </div>
                )}

                <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-[10px] font-semibold uppercase tracking-wider text-white/35">
                  <span className="flex items-center gap-1.5">
                    <MapPin size={13} />
                    {locationText}
                  </span>

                  {profile.college_company && (
                    <span className="flex items-center gap-1.5">
                      <BriefcaseBusiness size={13} />
                      {profile.college_company}
                    </span>
                  )}
                </div>

                {memberSince && (
                  <p className="mt-3 text-[9px] font-bold uppercase tracking-[0.14em] text-white/20">
                    On Devly since {memberSince}
                  </p>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Main grid */}
        <div className="mt-6 grid gap-6 lg:grid-cols-[1.5fr_1fr]">
          {/* LEFT COLUMN */}
          <div className="space-y-6">
            {/* Bio */}
            <section className="rounded-3xl border border-white/10 bg-[#090909] p-5 sm:p-6">
              <SectionTitle icon={UserRound}>
                About
              </SectionTitle>

              {profile.bio ? (
                <p className="whitespace-pre-wrap text-sm leading-7 text-white/60">
                  {profile.bio}
                </p>
              ) : (
                <EmptyState>
                  No bio added yet
                </EmptyState>
              )}
            </section>

            {/* Tech Stack */}
            <section className="rounded-3xl border border-white/10 bg-[#090909] p-5 sm:p-6">
              <SectionTitle icon={Code2}>
                Tech Stack
              </SectionTitle>

              <div className="space-y-6">
                {TECH_STATES.map((state) => {
                  const items =
                    technologiesByState[state.key];

                  return (
                    <div key={state.key}>
                      <div className="mb-3 flex items-center gap-2">
                        <div
                          className={`h-1.5 w-1.5 rounded-full ${
                            state.key === "know"
                              ? "bg-[#BDFF00]"
                              : state.key === "learning"
                              ? "bg-white/50"
                              : "bg-white/20"
                          }`}
                        />

                        <p className="text-[9px] font-black uppercase tracking-[0.16em] text-white/35">
                          {state.label}
                        </p>
                      </div>

                      {items.length > 0 ? (
                        <div className="flex flex-wrap gap-2">
                          {items.map((technology) => (
                            <span
                              key={`${state.key}-${technology}`}
                              className="rounded-lg border border-white/10 bg-white/[0.025] px-3 py-2 text-[10px] font-bold text-white/60 transition hover:border-[#BDFF00]/20 hover:text-[#BDFF00]"
                            >
                              {technology}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <p className="text-[10px] text-white/15">
                          Nothing added
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Projects */}
            <section className="rounded-3xl border border-white/10 bg-[#090909] p-5 sm:p-6">
              <SectionTitle icon={Code2}>
                Projects
              </SectionTitle>

              {projectData.length > 0 ? (
                <div className="space-y-4">
                  {projectData.map((project, index) => (
                    <article
                      key={
                        project.id ||
                        `${project.name}-${index}`
                      }
                      className="rounded-2xl border border-white/10 bg-white/[0.02] p-4 transition hover:border-white/15"
                    >
                      <div className="flex items-start gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#BDFF00]/10 text-[#BDFF00]">
                          <Code2 size={17} />
                        </div>

                        <div className="min-w-0 flex-1">
                          <h3 className="text-sm font-black uppercase italic tracking-tight text-white">
                            {project.name}
                          </h3>

                          {project.description && (
                            <p className="mt-2 text-xs leading-6 text-white/45">
                              {project.description}
                            </p>
                          )}

                          {project.techStack.length > 0 && (
                            <div className="mt-4 flex flex-wrap gap-1.5">
                              {project.techStack.map(
                                (technology) => (
                                  <span
                                    key={`${project.id}-${technology}`}
                                    className="rounded-md border border-white/10 px-2 py-1 text-[8px] font-black uppercase tracking-wider text-white/35"
                                  >
                                    {technology}
                                  </span>
                                )
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <EmptyState>
                  No projects added yet
                </EmptyState>
              )}
            </section>
          </div>

          {/* RIGHT COLUMN */}
          <div className="space-y-6">
            {/* Looking For */}
            <section className="rounded-3xl border border-white/10 bg-[#090909] p-5 sm:p-6">
              <SectionTitle icon={Globe}>
                Looking For
              </SectionTitle>

              {lookingFor.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {lookingFor.map((item) => (
                    <span
                      key={item.id || item.name}
                      className="rounded-xl border border-white/10 bg-white/[0.025] px-3 py-2 text-[9px] font-black uppercase tracking-wider text-white/55"
                    >
                      {item.name}
                    </span>
                  ))}
                </div>
              ) : (
                <EmptyState>
                  Nothing selected
                </EmptyState>
              )}
            </section>

            {/* Location */}
            <section className="rounded-3xl border border-white/10 bg-[#090909] p-5 sm:p-6">
              <SectionTitle icon={MapPin}>
                Discovery
              </SectionTitle>

              <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-4">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-[9px] font-black uppercase tracking-[0.15em] text-white/25">
                      Discovery Mode
                    </p>

                    <p className="mt-1 text-sm font-bold uppercase text-white/70">
                      {profile.location_mode ===
                      "nearby"
                        ? "Nearby"
                        : profile.location_mode ===
                          "city"
                        ? "City"
                        : "Global"}
                    </p>
                  </div>

                  <MapPin
                    size={18}
                    className="text-[#BDFF00]"
                  />
                </div>

                {profile.location_mode ===
                  "nearby" && (
                  <div className="mt-4 border-t border-white/10 pt-4">
                    <p className="text-[9px] font-black uppercase tracking-[0.15em] text-white/25">
                      Radius
                    </p>

                    <p className="mt-1 text-sm font-bold text-white/60">
                      {profile.radius_km || 25} km
                    </p>
                  </div>
                )}

                {profile.city && (
                  <div className="mt-4 border-t border-white/10 pt-4">
                    <p className="text-[9px] font-black uppercase tracking-[0.15em] text-white/25">
                      City
                    </p>

                    <p className="mt-1 text-sm font-bold text-white/60">
                      {profile.city}
                    </p>
                  </div>
                )}
              </div>
            </section>

            {/* Links */}
            <section className="rounded-3xl border border-white/10 bg-[#090909] p-5 sm:p-6">
              <SectionTitle icon={ExternalLink}>
                Links
              </SectionTitle>

              <div className="space-y-2">
                <ExternalProfileLink
                  href={profile.github_url}
                  icon={GitBranch}
                  label="GitHub"
                />

                <ExternalProfileLink
                  href={profile.linkedin_url}
                  icon={BriefcaseBusiness}
                  label="LinkedIn"
                />

                <ExternalProfileLink
                  href={profile.portfolio_url}
                  icon={Globe}
                  label="Portfolio"
                />

                <ExternalProfileLink
                  href={profile.resume_url}
                  icon={FileText}
                  label="Resume"
                />

                {!profile.github_url &&
                  !profile.linkedin_url &&
                  !profile.portfolio_url &&
                  !profile.resume_url && (
                    <EmptyState>
                      No links added yet
                    </EmptyState>
                  )}
              </div>
            </section>

            {/* Connected Accounts */}
            {(profile.github_connected ||
              profile.linkedin_connected) && (
              <section className="rounded-3xl border border-white/10 bg-[#090909] p-5 sm:p-6">
                <SectionTitle icon={UserRound}>
                  Connected Accounts
                </SectionTitle>

                <div className="space-y-2">
                  {profile.github_connected && (
                    <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.02] px-4 py-3">
                      <div className="flex items-center gap-3">
                        <GitBranch
                          size={16}
                          className="text-white/40"
                        />

                        <span className="text-[9px] font-black uppercase tracking-wider text-white/50">
                          GitHub
                        </span>
                      </div>

                      <span className="text-[8px] font-black uppercase tracking-wider text-[#BDFF00]">
                        Connected
                      </span>
                    </div>
                  )}

                  {profile.linkedin_connected && (
                    <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.02] px-4 py-3">
                      <div className="flex items-center gap-3">
                        <BriefcaseBusiness
                          size={16}
                          className="text-white/40"
                        />

                        <span className="text-[9px] font-black uppercase tracking-wider text-white/50">
                          LinkedIn
                        </span>
                      </div>

                      <span className="text-[8px] font-black uppercase tracking-wider text-[#BDFF00]">
                        Connected
                      </span>
                    </div>
                  )}
                </div>
              </section>
            )}
          </div>
        </div>

        {/* Bottom edit CTA */}
        <div className="mt-8 flex justify-center">
          <Link
            to="/app/profile/edit"
            className="inline-flex items-center gap-2 rounded-xl bg-[#BDFF00] px-6 py-3 text-[9px] font-black uppercase tracking-[0.18em] text-black transition hover:bg-[#d4ff55]"
          >
            <Edit3 size={14} />
            Update Profile
          </Link>
        </div>
      </div>
    </div>
  );
}