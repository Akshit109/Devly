// src/pages/app/Discover.jsx

import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Code2,
  ExternalLink,
  Filter,
  Globe,
  Heart,
  Loader2,
  MapPin,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  UserRound,
  X,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import {
  getMyCompleteProfile,
  getRoles,
  getTechnologies,
  getLookingForOptions,
} from "../../services/profile";
import { supabase } from "../../lib/supabase";
import ProfileAvatar from "../../components/common/ProfileAvatar";

const PAGE_SIZE = 100;
const DAILY_LIKE_LIMIT = 20;

const AGE_OPTIONS = [
  { label: "Any age", min: 13, max: 100 },
  { label: "13–17", min: 13, max: 17 },
  { label: "18–24", min: 18, max: 24 },
  { label: "18–30", min: 18, max: 30 },
  { label: "25–34", min: 25, max: 34 },
  { label: "30–44", min: 30, max: 44 },
  { label: "45+", min: 45, max: 100 },
];

const RADIUS_OPTIONS = [5, 10, 25, 50, 100];

const LOCATION_MODES = [
  {
    value: "nearby",
    label: "Nearby",
    description: "People around you",
  },
  {
    value: "city",
    label: "City",
    description: "People in your city",
  },
  {
    value: "global",
    label: "Global",
    description: "Anyone on Devly",
  },
];

function normalizeName(value) {
  return String(value || "")
    .trim()
    .toLowerCase();
}

function uniqueStrings(values = []) {
  return [
    ...new Set(
      values
        .map((value) => String(value || "").trim())
        .filter(Boolean)
    ),
  ];
}

function getRoleNames(profile) {
  if (Array.isArray(profile?.roles)) {
    return uniqueStrings(
      profile.roles.map((role) =>
        typeof role === "string" ? role : role?.name
      )
    );
  }

  if (profile?.role) {
    return [profile.role];
  }

  return [];
}

function getLookingForNames(profile) {
  if (Array.isArray(profile?.looking_for)) {
    return uniqueStrings(
      profile.looking_for.map((item) =>
        typeof item === "string" ? item : item?.name
      )
    );
  }

  if (Array.isArray(profile?.lookingFor)) {
    return uniqueStrings(
      profile.lookingFor.map((item) =>
        typeof item === "string" ? item : item?.name
      )
    );
  }

  return [];
}

function getTechnologyNames(profile) {
  const result = [];

  if (Array.isArray(profile?.tech_known)) {
    result.push(...profile.tech_known);
  }

  if (Array.isArray(profile?.tech_learning)) {
    result.push(...profile.tech_learning);
  }

  if (Array.isArray(profile?.tech_want)) {
    result.push(...profile.tech_want);
  }

  if (Array.isArray(profile?.technologies)) {
    result.push(
      ...profile.technologies.map((item) =>
        typeof item === "string"
          ? item
          : item?.technologies?.name || item?.name
      )
    );
  }

  return uniqueStrings(result);
}

function normalizeProject(project) {
  if (!project) return null;

  const tech = Array.isArray(project?.tech)
    ? project.tech
    : Array.isArray(project?.techStack)
      ? project.techStack
      : Array.isArray(project?.project_technologies)
        ? project.project_technologies.map(
            (item) =>
              item?.technologies?.name || item?.name
          )
        : [];

  return {
    name: project?.name || "",
    description: project?.description || "",
    techStack: uniqueStrings(tech),
  };
}

function normalizeProfile(profile) {
  const projects = Array.isArray(profile?.projects)
    ? profile.projects
        .map(normalizeProject)
        .filter(Boolean)
    : profile?.project
      ? [normalizeProject(profile.project)]
      : [];

  const roles = getRoleNames(profile);
  const lookingFor = getLookingForNames(profile);

  const techKnown = uniqueStrings(
    profile?.tech_known || []
  );

  const techLearning = uniqueStrings(
    profile?.tech_learning || []
  );

  const techWant = uniqueStrings(
    profile?.tech_want || []
  );

  const allTechnologies = uniqueStrings([
    ...techKnown,
    ...techLearning,
    ...techWant,
    ...getTechnologyNames(profile),
  ]);

  return {
    ...profile,

    roles,
    role: roles[0] || profile?.role || "",

    lookingFor,

    techKnown,
    techLearning,
    techWant,

    technologies: allTechnologies,

    projects,

    distanceKm:
      profile?.distance_km ??
      profile?.distanceKm ??
      null,
  };
}

function FilterSection({
  title,
  icon: Icon,
  children,
  defaultOpen = true,
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="border-b border-white/10 py-5 last:border-b-0">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="flex w-full items-center justify-between"
      >
        <span className="flex items-center gap-2">
          {Icon && (
            <Icon
              size={14}
              className="text-[#BDFF00]"
            />
          )}

          <span className="text-[10px] font-black uppercase tracking-[0.16em] text-white">
            {title}
          </span>
        </span>

        {open ? (
          <ChevronUp
            size={14}
            className="text-white/30"
          />
        ) : (
          <ChevronDown
            size={14}
            className="text-white/30"
          />
        )}
      </button>

      {open && (
        <div className="mt-4">
          {children}
        </div>
      )}
    </div>
  );
}

function SelectBox({
  value,
  onChange,
  children,
}) {
  return (
    <select
      value={value}
      onChange={onChange}
      className="w-full appearance-none rounded-xl border border-white/10 bg-white/[0.03] px-3 py-3 text-xs font-semibold text-white outline-none transition focus:border-[#BDFF00]/40"
    >
      {children}
    </select>
  );
}

function FilterChip({
  active,
  children,
  onClick,
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        "rounded-lg border px-2.5 py-2 text-[9px] font-black uppercase tracking-wider transition",
        active
          ? "border-[#BDFF00]/50 bg-[#BDFF00]/10 text-[#BDFF00]"
          : "border-white/10 bg-white/[0.02] text-white/40 hover:border-white/20 hover:text-white/70",
      ].join(" ")}
    >
      {children}
    </button>
  );
}

function ProfileInfoRow({
  icon: Icon,
  children,
}) {
  return (
    <div className="flex items-center gap-2 text-[10px] font-semibold text-white/45">
      <Icon
        size={13}
        className="shrink-0 text-white/25"
      />

      <span className="truncate">
        {children}
      </span>
    </div>
  );
}

function Tag({
  children,
  highlighted = false,
}) {
  return (
    <span
      className={[
        "rounded-lg border px-2.5 py-1.5 text-[9px] font-bold",
        highlighted
          ? "border-[#BDFF00]/20 bg-[#BDFF00]/[0.06] text-[#BDFF00]"
          : "border-white/10 bg-white/[0.025] text-white/45",
      ].join(" ")}
    >
      {children}
    </span>
  );
}

export default function Discover() {
  const { user } = useAuth();

  const [myProfile, setMyProfile] = useState(null);

  const [profiles, setProfiles] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);

  const [roleOptions, setRoleOptions] = useState([]);
  const [technologyOptions, setTechnologyOptions] = useState([]);
  const [lookingForOptions, setLookingForOptions] =
    useState([]);

  const [loading, setLoading] = useState(true);
  const [loadingFilters, setLoadingFilters] =
    useState(true);

  const [error, setError] = useState("");
  const [filterError, setFilterError] =
    useState("");

  const [showFilters, setShowFilters] =
    useState(false);

  const [showDetails, setShowDetails] =
    useState(false);

  const [showMatch, setShowMatch] =
    useState(false);

  const [matchedProfile, setMatchedProfile] =
    useState(null);

  const [processingSwipe, setProcessingSwipe] =
    useState(false);

  const [undoing, setUndoing] = useState(false);

  const [lastSwipe, setLastSwipe] =
    useState(null);

  const [searchTech, setSearchTech] =
    useState("");

  const [searchRole, setSearchRole] =
    useState("");

  const [searchLookingFor, setSearchLookingFor] =
    useState("");

  const [
    expandedTechCategories,
    setExpandedTechCategories,
  ] = useState({});

  const [likesUsed, setLikesUsed] = useState(0);
  const [likesRemaining, setLikesRemaining] =
    useState(DAILY_LIKE_LIMIT);

  const [loadingLikeStats, setLoadingLikeStats] =
    useState(true);

  const [filters, setFilters] = useState({
    mode: "nearby",
    city: "",
    radius: 25,
    age: AGE_OPTIONS[0],
    role: "",
    technologies: [],
    lookingFor: [],
  });

  /*
   * Browser timezone.
   *
   * This is sent to the secure RPC so the
   * daily limit resets according to the user's
   * local calendar day.
   */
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

  /*
   * Load user's complete profile.
   */
  useEffect(() => {
    async function loadMyProfile() {
      try {
        const result =
          await getMyCompleteProfile();

        setMyProfile(result?.profile || null);

        const savedProfile =
          result?.profile || {};

        setFilters((current) => ({
          ...current,

          mode:
            savedProfile.location_mode ||
            current.mode,

          city:
            savedProfile.city || "",

          radius:
            savedProfile.radius_km || 25,
        }));
      } catch (profileError) {
        console.error(
          "Failed to load own profile:",
          profileError
        );
      }
    }

    if (user?.id) {
      loadMyProfile();
    }
  }, [user?.id]);

  /*
   * Load daily like statistics from Supabase.
   *
   * IMPORTANT:
   * The displayed value is informational.
   * The actual limit is enforced by the RPC.
   */
  useEffect(() => {
    if (!user?.id) return;

    let cancelled = false;

    async function loadLikeStats() {
      setLoadingLikeStats(true);

      try {
        const timezone = getTimezone();

        const {
          data,
          error: statsError,
        } = await supabase.rpc(
          "get_my_swipe_stats",
          {
            p_timezone: timezone,
          }
        );

        if (statsError) {
          throw statsError;
        }

        if (cancelled) return;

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
        if (cancelled) return;

        console.error(
          "Failed to load like stats:",
          statsError
        );

        /*
         * Do not block discovery if the stats
         * widget fails. The secure RPC still
         * enforces the actual limit.
         */
        setLikesUsed(0);
        setLikesRemaining(
          DAILY_LIKE_LIMIT
        );
      } finally {
        if (!cancelled) {
          setLoadingLikeStats(false);
        }
      }
    }

    loadLikeStats();

    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  /*
   * Load all filter options directly from
   * Supabase catalog tables.
   */
  useEffect(() => {
    async function loadFilterOptions() {
      setLoadingFilters(true);
      setFilterError("");

      try {
        const [
          roles,
          technologies,
          lookingFor,
        ] = await Promise.all([
          getRoles(),
          getTechnologies(),
          getLookingForOptions(),
        ]);

        setRoleOptions(roles || []);
        setTechnologyOptions(
          technologies || []
        );
        setLookingForOptions(
          lookingFor || []
        );
      } catch (optionsError) {
        console.error(
          "Failed to load discovery filter options:",
          optionsError
        );

        setFilterError(
          optionsError?.message ||
            "Couldn't load filter options."
        );
      } finally {
        setLoadingFilters(false);
      }
    }

    loadFilterOptions();
  }, []);

  /*
   * Group technologies by category.
   */
  const technologyCategories = useMemo(() => {
    const groups = {};

    technologyOptions.forEach((technology) => {
      const category =
        technology?.tech_categories?.name ||
        technology?.category?.name ||
        technology?.category_name ||
        "Other Technologies";

      if (!groups[category]) {
        groups[category] = [];
      }

      groups[category].push(technology);
    });

    return Object.entries(groups)
      .sort(([a], [b]) =>
        a.localeCompare(b)
      )
      .map(([name, items]) => ({
        name,
        items: items.sort((a, b) =>
          String(a?.name || "").localeCompare(
            String(b?.name || "")
          )
        ),
      }));
  }, [technologyOptions]);

  /*
   * Search roles.
   */
  const filteredRoleOptions = useMemo(() => {
    const query = normalizeName(searchRole);

    if (!query) {
      return roleOptions;
    }

    return roleOptions.filter((role) =>
      normalizeName(role?.name).includes(
        query
      )
    );
  }, [roleOptions, searchRole]);

  /*
   * Search looking-for options.
   */
  const filteredLookingForOptions = useMemo(() => {
    const query =
      normalizeName(searchLookingFor);

    if (!query) {
      return lookingForOptions;
    }

    return lookingForOptions.filter((item) =>
      normalizeName(item?.name).includes(
        query
      )
    );
  }, [
    lookingForOptions,
    searchLookingFor,
  ]);

  function getFilteredTechnologies(items) {
    const query = normalizeName(searchTech);

    if (!query) {
      return items;
    }

    return items.filter((technology) =>
      normalizeName(
        technology?.name
      ).includes(query)
    );
  }

  /*
   * Fetch discovery profiles page-by-page.
   */
  async function fetchAllDiscoveryProfiles() {
    if (!user?.id) {
      return [];
    }

    let offset = 0;
    const allProfiles = [];

    while (true) {
      const { data, error: rpcError } =
        await supabase.rpc(
          "get_discovery_profiles",
          {
            p_mode: filters.mode,

            p_city:
              filters.mode === "city"
                ? filters.city ||
                  myProfile?.city ||
                  null
                : null,

            p_latitude:
              filters.mode === "nearby"
                ? myProfile?.latitude ||
                  null
                : null,

            p_longitude:
              filters.mode === "nearby"
                ? myProfile?.longitude ||
                  null
                : null,

            p_radius_km:
              filters.radius,

            p_min_age:
              filters.age.min,

            p_max_age:
              filters.age.max,

            p_role:
              filters.role || null,

            p_technologies:
              filters.technologies,

            p_looking_for:
              filters.lookingFor,

            p_limit: PAGE_SIZE,

            p_offset: offset,
          }
        );

      if (rpcError) {
        throw rpcError;
      }

      const page = Array.isArray(data)
        ? data
        : [];

      allProfiles.push(...page);

      if (page.length < PAGE_SIZE) {
        break;
      }

      offset += PAGE_SIZE;
    }

    return allProfiles;
  }

  /*
   * Load discovery deck whenever filters change.
   */
  useEffect(() => {
    if (!user?.id) return;

    let cancelled = false;

    async function loadProfiles() {
      setLoading(true);
      setError("");
      setCurrentIndex(0);
      setLastSwipe(null);
      setShowDetails(false);

      try {
        const data =
          await fetchAllDiscoveryProfiles();

        if (cancelled) return;

        const normalized = data
          .map(normalizeProfile)
          .filter(
            (profile) =>
              profile.id !== user.id
          );

        setProfiles(normalized);
      } catch (loadError) {
        if (cancelled) return;

        console.error(
          "Discovery loading failed:",
          loadError
        );

        setError(
          loadError?.message ||
            "Couldn't load discovery profiles."
        );

        setProfiles([]);
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadProfiles();

    return () => {
      cancelled = true;
    };
  }, [
    user?.id,
    myProfile?.latitude,
    myProfile?.longitude,
    myProfile?.city,
    filters.mode,
    filters.city,
    filters.radius,
    filters.age.min,
    filters.age.max,
    filters.role,
    JSON.stringify(filters.technologies),
    JSON.stringify(filters.lookingFor),
  ]);

  const currentProfile =
    profiles[currentIndex] || null;

  const remainingCount = Math.max(
    profiles.length - currentIndex,
    0
  );

  const selectedFilterCount =
    (filters.role ? 1 : 0) +
    filters.technologies.length +
    filters.lookingFor.length +
    (filters.age.label !== "Any age"
      ? 1
      : 0);

  function toggleTechnology(name) {
    setFilters((current) => {
      const exists =
        current.technologies.some(
          (item) =>
            normalizeName(item) ===
            normalizeName(name)
        );

      return {
        ...current,

        technologies: exists
          ? current.technologies.filter(
              (item) =>
                normalizeName(item) !==
                normalizeName(name)
            )
          : [
              ...current.technologies,
              name,
            ],
      };
    });
  }

  function toggleLookingFor(name) {
    setFilters((current) => {
      const exists =
        current.lookingFor.some(
          (item) =>
            normalizeName(item) ===
            normalizeName(name)
        );

      return {
        ...current,

        lookingFor: exists
          ? current.lookingFor.filter(
              (item) =>
                normalizeName(item) !==
                normalizeName(name)
            )
          : [
              ...current.lookingFor,
              name,
            ],
      };
    });
  }

  function clearFilters() {
    setFilters((current) => ({
      ...current,

      role: "",
      technologies: [],
      lookingFor: [],
      age: AGE_OPTIONS[0],

      mode:
        myProfile?.location_mode ||
        "nearby",

      city:
        myProfile?.city || "",

      radius:
        myProfile?.radius_km || 25,
    }));

    setSearchTech("");
    setSearchRole("");
    setSearchLookingFor("");
  }

  /*
   * SECURE SWIPE
   *
   * No direct client-side write to swipes.
   *
   * The database RPC handles:
   * - authentication
   * - self-swipe protection
   * - target validation
   * - daily 20-like limit
   * - duplicate handling
   * - mutual matching
   * - match creation
   */
  async function handleSwipe(action) {
    if (
      !currentProfile ||
      processingSwipe ||
      undoing
    ) {
      return;
    }

    if (
      action === "like" &&
      likesRemaining <= 0
    ) {
      setError(
        "You've used all 20 likes for today. Your likes reset at midnight."
      );
      return;
    }

    const targetId = currentProfile.id;

    setProcessingSwipe(true);
    setError("");

    try {
      const timezone = getTimezone();

      const {
        data,
        error: swipeError,
      } = await supabase.rpc(
        "perform_swipe",
        {
          p_target_id: targetId,
          p_action: action,
          p_timezone: timezone,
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
        Number(result.likes_used ?? likesUsed)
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

      setLikesUsed(serverLikesUsed);
      setLikesRemaining(
        serverLikesRemaining
      );

      /*
       * RPC rejected the action.
       */
      if (!result.success) {
        setError(
          result.message ||
            "This action couldn't be completed."
        );

        return;
      }

      /*
       * Remember the swipe for undo.
       */
      setLastSwipe({
        profile: currentProfile,
        action,
      });

      /*
       * Move to next profile.
       */
      setCurrentIndex(
        (index) => index + 1
      );

      setShowDetails(false);

      /*
       * Mutual match.
       */
      if (
        action === "like" &&
        result.matched &&
        result.match_id
      ) {
        setMatchedProfile(
          currentProfile
        );
        setShowMatch(true);
      }
    } catch (swipeError) {
      console.error(
        "Secure swipe failed:",
        swipeError
      );

      setError(
        swipeError?.message ||
          "Couldn't save your swipe. Please try again."
      );
    } finally {
      setProcessingSwipe(false);
    }
  }

  /*
   * Undo.
   *
   * This removes the current user's previous
   * swipe. It does NOT directly create a like.
   *
   * NOTE:
   * Undoing a like will not consume another
   * like when the user later likes again.
   * The next like is simply processed through
   * perform_swipe normally.
   */
  async function handleUndo() {
    if (
      !lastSwipe ||
      undoing ||
      processingSwipe
    ) {
      return;
    }

    setUndoing(true);
    setError("");

    try {
      const {
        error: deleteError,
      } = await supabase
        .from("swipes")
        .delete()
        .eq("swiper_id", user.id)
        .eq(
          "target_id",
          lastSwipe.profile.id
        );

      if (deleteError) {
        throw deleteError;
      }

      setCurrentIndex((index) =>
        Math.max(index - 1, 0)
      );

      setLastSwipe(null);
    } catch (undoError) {
      console.error(
        "Undo failed:",
        undoError
      );

      setError(
        undoError?.message ||
          "Couldn't undo that swipe."
      );
    } finally {
      setUndoing(false);
    }
  }

  function toggleCategory(categoryName) {
    setExpandedTechCategories(
      (current) => ({
        ...current,
        [categoryName]:
          !current[categoryName],
      })
    );
  }

  function openDetails() {
    if (!currentProfile) return;

    setShowDetails(true);
  }

  function closeDetails() {
    setShowDetails(false);
  }

  const cardRoles =
    currentProfile?.roles || [];

  const cardLookingFor =
    currentProfile?.lookingFor || [];

  const cardTech =
    currentProfile?.technologies || [];

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-white">
      {/* HEADER */}

      <div className="border-b border-white/10 bg-[#090909]/95 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <div>
            <p className="text-[9px] font-black uppercase tracking-[0.25em] text-[#BDFF00]">
              Devly
            </p>

            <h1 className="mt-1 text-xl font-black italic uppercase tracking-tight sm:text-2xl">
              Discover
            </h1>
          </div>

          <div className="flex items-center gap-2">
            {/* DAILY LIKE COUNTER */}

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
                {loadingLikeStats
                  ? "Checking likes..."
                  : `${likesRemaining}/${DAILY_LIKE_LIMIT} likes`}
              </span>
            </div>

            {/* PROFILES LEFT */}

            <div className="hidden items-center gap-2 rounded-xl border border-white/10 bg-white/[0.02] px-3 py-2 md:flex">
              <Sparkles
                size={13}
                className="text-[#BDFF00]"
              />

              <span className="text-[9px] font-black uppercase tracking-wider text-white/40">
                {remainingCount}{" "}
                {remainingCount === 1
                  ? "profile"
                  : "profiles"}{" "}
                left
              </span>
            </div>

            <button
              type="button"
              onClick={() =>
                setShowFilters(
                  (value) => !value
                )
              }
              className="relative flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5 text-[9px] font-black uppercase tracking-wider text-white/60 transition hover:border-[#BDFF00]/30 hover:text-[#BDFF00]"
            >
              <SlidersHorizontal
                size={14}
              />

              <span className="hidden sm:inline">
                Filters
              </span>

              {selectedFilterCount > 0 && (
                <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-[#BDFF00] px-1 text-[8px] font-black text-black">
                  {selectedFilterCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* MOBILE LIKE COUNTER */}

      <div className="border-b border-white/10 bg-[#090909] px-4 py-2 sm:hidden">
        <div className="mx-auto flex max-w-xl items-center justify-between">
          <div className="flex items-center gap-2">
            <Heart
              size={12}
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

            <span className="text-[8px] font-black uppercase tracking-wider text-white/40">
              {loadingLikeStats
                ? "Checking..."
                : `${likesRemaining}/${DAILY_LIKE_LIMIT} likes left today`}
            </span>
          </div>

          <span className="text-[8px] font-black uppercase tracking-wider text-white/25">
            {remainingCount} left
          </span>
        </div>
      </div>

      {/* MAIN */}

      <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
        <div
          className={[
            "grid gap-5",
            showFilters
              ? "lg:grid-cols-[310px_minmax(0,1fr)]"
              : "grid-cols-1",
          ].join(" ")}
        >
          {/* FILTER SIDEBAR */}

          {showFilters && (
            <aside className="h-fit rounded-3xl border border-white/10 bg-[#090909] p-5 lg:sticky lg:top-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[9px] font-black uppercase tracking-[0.2em] text-[#BDFF00]">
                    Discovery
                  </p>

                  <h2 className="mt-1 text-lg font-black italic uppercase">
                    Filters
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={clearFilters}
                  className="text-[8px] font-black uppercase tracking-wider text-white/30 transition hover:text-[#BDFF00]"
                >
                  Clear all
                </button>
              </div>

              {filterError && (
                <div className="mt-4 rounded-xl border border-red-400/20 bg-red-400/[0.04] px-3 py-2 text-[9px] text-red-200">
                  {filterError}
                </div>
              )}

              {/* LOCATION */}

              <FilterSection
                title="Location"
                icon={MapPin}
              >
                <div className="grid grid-cols-3 gap-2">
                  {LOCATION_MODES.map(
                    (mode) => (
                      <button
                        key={mode.value}
                        type="button"
                        onClick={() =>
                          setFilters(
                            (current) => ({
                              ...current,
                              mode: mode.value,
                            })
                          )
                        }
                        className={[
                          "rounded-xl border p-3 text-left transition",
                          filters.mode ===
                          mode.value
                            ? "border-[#BDFF00]/40 bg-[#BDFF00]/[0.07]"
                            : "border-white/10 bg-white/[0.02] hover:border-white/20",
                        ].join(" ")}
                      >
                        <p
                          className={[
                            "text-[9px] font-black uppercase",
                            filters.mode ===
                            mode.value
                              ? "text-[#BDFF00]"
                              : "text-white/60",
                          ].join(" ")}
                        >
                          {mode.label}
                        </p>

                        <p className="mt-1 text-[8px] leading-4 text-white/20">
                          {mode.description}
                        </p>
                      </button>
                    )
                  )}
                </div>

                {filters.mode ===
                  "city" && (
                  <div className="mt-3">
                    <label className="mb-2 block text-[8px] font-black uppercase tracking-wider text-white/25">
                      City
                    </label>

                    <input
                      value={filters.city}
                      onChange={(event) =>
                        setFilters(
                          (current) => ({
                            ...current,
                            city:
                              event.target.value,
                          })
                        )
                      }
                      placeholder={
                        myProfile?.city ||
                        "Enter city"
                      }
                      className="w-full rounded-xl border border-white/10 bg-white/[0.03] px-3 py-3 text-xs text-white outline-none placeholder:text-white/20 focus:border-[#BDFF00]/40"
                    />
                  </div>
                )}

                {filters.mode ===
                  "nearby" && (
                  <div className="mt-4">
                    <div className="mb-2 flex items-center justify-between">
                      <label className="text-[8px] font-black uppercase tracking-wider text-white/25">
                        Radius
                      </label>

                      <span className="text-[9px] font-black text-[#BDFF00]">
                        {filters.radius} km
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {RADIUS_OPTIONS.map(
                        (radius) => (
                          <FilterChip
                            key={radius}
                            active={
                              filters.radius ===
                              radius
                            }
                            onClick={() =>
                              setFilters(
                                (current) => ({
                                  ...current,
                                  radius,
                                })
                              )
                            }
                          >
                            {radius} km
                          </FilterChip>
                        )
                      )}
                    </div>
                  </div>
                )}
              </FilterSection>

              {/* AGE */}

              <FilterSection
                title="Age"
                icon={UserRound}
              >
                <SelectBox
                  value={filters.age.label}
                  onChange={(event) => {
                    const selected =
                      AGE_OPTIONS.find(
                        (option) =>
                          option.label ===
                          event.target.value
                      );

                    if (selected) {
                      setFilters(
                        (current) => ({
                          ...current,
                          age: selected,
                        })
                      );
                    }
                  }}
                >
                  {AGE_OPTIONS.map(
                    (option) => (
                      <option
                        key={option.label}
                        value={option.label}
                        className="bg-[#090909]"
                      >
                        {option.label}
                      </option>
                    )
                  )}
                </SelectBox>
              </FilterSection>

              {/* ROLE */}

              <FilterSection
                title="Profession / Role"
                icon={BriefcaseIcon}
              >
                <div className="relative">
                  <Search
                    size={13}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-white/20"
                  />

                  <input
                    value={searchRole}
                    onChange={(event) =>
                      setSearchRole(
                        event.target.value
                      )
                    }
                    placeholder="Search every role..."
                    className="w-full rounded-xl border border-white/10 bg-white/[0.03] py-3 pl-9 pr-3 text-xs text-white outline-none placeholder:text-white/20 focus:border-[#BDFF00]/40"
                  />
                </div>

                <div className="mt-3 max-h-56 space-y-1 overflow-y-auto pr-1">
                  <button
                    type="button"
                    onClick={() =>
                      setFilters(
                        (current) => ({
                          ...current,
                          role: "",
                        })
                      )
                    }
                    className={[
                      "w-full rounded-lg px-3 py-2 text-left text-[9px] font-black uppercase tracking-wider transition",
                      !filters.role
                        ? "bg-[#BDFF00]/10 text-[#BDFF00]"
                        : "text-white/40 hover:bg-white/[0.03] hover:text-white/70",
                    ].join(" ")}
                  >
                    Any role
                  </button>

                  {filteredRoleOptions.map(
                    (role) => (
                      <button
                        key={role.id}
                        type="button"
                        onClick={() =>
                          setFilters(
                            (current) => ({
                              ...current,
                              role: role.name,
                            })
                          )
                        }
                        className={[
                          "w-full rounded-lg px-3 py-2 text-left text-[9px] font-bold transition",
                          normalizeName(
                            filters.role
                          ) ===
                          normalizeName(
                            role.name
                          )
                            ? "bg-[#BDFF00]/10 text-[#BDFF00]"
                            : "text-white/40 hover:bg-white/[0.03] hover:text-white/70",
                        ].join(" ")}
                      >
                        {role.name}
                      </button>
                    )
                  )}

                  {filteredRoleOptions.length ===
                    0 && (
                    <p className="px-3 py-3 text-[9px] text-white/20">
                      No roles found.
                    </p>
                  )}
                </div>
              </FilterSection>

              {/* TECH STACK */}

              <FilterSection
                title="Tech Stack"
                icon={Code2}
              >
                <div className="relative">
                  <Search
                    size={13}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-white/20"
                  />

                  <input
                    value={searchTech}
                    onChange={(event) =>
                      setSearchTech(
                        event.target.value
                      )
                    }
                    placeholder="Search every technology..."
                    className="w-full rounded-xl border border-white/10 bg-white/[0.03] py-3 pl-9 pr-3 text-xs text-white outline-none placeholder:text-white/20 focus:border-[#BDFF00]/40"
                  />
                </div>

                {filters.technologies.length >
                  0 && (
                  <div className="mt-3 rounded-xl border border-[#BDFF00]/10 bg-[#BDFF00]/[0.03] p-3">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-[8px] font-black uppercase tracking-wider text-[#BDFF00]">
                        Selected
                      </span>

                      <button
                        type="button"
                        onClick={() =>
                          setFilters(
                            (current) => ({
                              ...current,
                              technologies:
                                [],
                            })
                          )
                        }
                        className="text-[8px] font-black uppercase text-white/30 hover:text-white"
                      >
                        Clear
                      </button>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {filters.technologies.map(
                        (technology) => (
                          <button
                            key={technology}
                            type="button"
                            onClick={() =>
                              toggleTechnology(
                                technology
                              )
                            }
                            className="flex items-center gap-1 rounded-md bg-[#BDFF00] px-2 py-1 text-[8px] font-black text-black"
                          >
                            {technology}
                            <X size={9} />
                          </button>
                        )
                      )}
                    </div>
                  </div>
                )}

                <div className="mt-3 max-h-[420px] space-y-3 overflow-y-auto pr-1">
                  {technologyCategories.map(
                    (category) => {
                      const categoryItems =
                        getFilteredTechnologies(
                          category.items
                        );

                      if (
                        categoryItems.length ===
                        0
                      ) {
                        return null;
                      }

                      const expanded =
                        Boolean(searchTech) ||
                        Boolean(
                          expandedTechCategories[
                            category.name
                          ]
                        );

                      return (
                        <div
                          key={category.name}
                          className="rounded-xl border border-white/10 bg-white/[0.015]"
                        >
                          <button
                            type="button"
                            onClick={() =>
                              toggleCategory(
                                category.name
                              )
                            }
                            className="flex w-full items-center justify-between px-3 py-2.5"
                          >
                            <span className="text-[8px] font-black uppercase tracking-wider text-white/40">
                              {category.name}
                            </span>

                            <span className="text-[8px] text-white/20">
                              {
                                categoryItems.length
                              }
                            </span>
                          </button>

                          {expanded && (
                            <div className="flex flex-wrap gap-1.5 border-t border-white/10 p-3">
                              {categoryItems.map(
                                (technology) => (
                                  <FilterChip
                                    key={
                                      technology.id
                                    }
                                    active={filters.technologies.some(
                                      (item) =>
                                        normalizeName(
                                          item
                                        ) ===
                                        normalizeName(
                                          technology.name
                                        )
                                    )}
                                    onClick={() =>
                                      toggleTechnology(
                                        technology.name
                                      )
                                    }
                                  >
                                    {
                                      technology.name
                                    }
                                  </FilterChip>
                                )
                              )}
                            </div>
                          )}
                        </div>
                      );
                    }
                  )}

                  {!loadingFilters &&
                    technologyCategories.length ===
                      0 && (
                      <p className="py-4 text-center text-[9px] text-white/20">
                        No technologies found.
                      </p>
                    )}
                </div>
              </FilterSection>

              {/* LOOKING FOR */}

              <FilterSection
                title="Looking For"
                icon={Heart}
              >
                <div className="relative">
                  <Search
                    size={13}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-white/20"
                  />

                  <input
                    value={searchLookingFor}
                    onChange={(event) =>
                      setSearchLookingFor(
                        event.target.value
                      )
                    }
                    placeholder="Search every option..."
                    className="w-full rounded-xl border border-white/10 bg-white/[0.03] py-3 pl-9 pr-3 text-xs text-white outline-none placeholder:text-white/20 focus:border-[#BDFF00]/40"
                  />
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  {filteredLookingForOptions.map(
                    (item) => (
                      <FilterChip
                        key={item.id}
                        active={filters.lookingFor.some(
                          (selected) =>
                            normalizeName(
                              selected
                            ) ===
                            normalizeName(
                              item.name
                            )
                        )}
                        onClick={() =>
                          toggleLookingFor(
                            item.name
                          )
                        }
                      >
                        {item.name}
                      </FilterChip>
                    )
                  )}
                </div>

                {filteredLookingForOptions.length ===
                  0 && (
                  <p className="py-3 text-[9px] text-white/20">
                    No options found.
                  </p>
                )}
              </FilterSection>
            </aside>
          )}

          {/* DISCOVERY */}

          <main className="min-w-0">
            {error && (
              <div className="mb-4 flex items-start justify-between gap-3 rounded-2xl border border-red-400/20 bg-red-400/[0.04] px-4 py-3">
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

            {/* ACTIVE FILTERS */}

            {selectedFilterCount > 0 && (
              <div className="mb-4 flex flex-wrap items-center gap-2">
                <span className="flex items-center gap-1.5 text-[8px] font-black uppercase tracking-wider text-white/25">
                  <Filter size={11} />
                  Active
                </span>

                {filters.role && (
                  <button
                    type="button"
                    onClick={() =>
                      setFilters(
                        (current) => ({
                          ...current,
                          role: "",
                        })
                      )
                    }
                    className="flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5 text-[8px] font-bold text-white/50 hover:text-white"
                  >
                    {filters.role}
                    <X size={9} />
                  </button>
                )}

                {filters.technologies.map(
                  (technology) => (
                    <button
                      key={technology}
                      type="button"
                      onClick={() =>
                        toggleTechnology(
                          technology
                        )
                      }
                      className="flex items-center gap-1 rounded-lg border border-[#BDFF00]/20 bg-[#BDFF00]/[0.05] px-2.5 py-1.5 text-[8px] font-bold text-[#BDFF00]"
                    >
                      {technology}
                      <X size={9} />
                    </button>
                  )
                )}

                {filters.lookingFor.map(
                  (item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() =>
                        toggleLookingFor(
                          item
                        )
                      }
                      className="flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5 text-[8px] font-bold text-white/50"
                    >
                      {item}
                      <X size={9} />
                    </button>
                  )
                )}
              </div>
            )}

            {/* LOADING */}

            {loading ? (
              <div className="flex min-h-[70vh] items-center justify-center rounded-3xl border border-white/10 bg-[#090909]">
                <div className="flex flex-col items-center gap-3">
                  <Loader2
                    size={28}
                    className="animate-spin text-[#BDFF00]"
                  />

                  <p className="text-[9px] font-black uppercase tracking-[0.2em] text-white/30">
                    Finding your people
                  </p>
                </div>
              </div>
            ) : !currentProfile ? (
              /* EMPTY */

              <div className="flex min-h-[70vh] items-center justify-center rounded-3xl border border-white/10 bg-[#090909] p-8">
                <div className="max-w-md text-center">
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-[#BDFF00]/20 bg-[#BDFF00]/[0.05]">
                    <Sparkles
                      size={28}
                      className="text-[#BDFF00]"
                    />
                  </div>

                  <p className="mt-6 text-[9px] font-black uppercase tracking-[0.25em] text-[#BDFF00]">
                    End of the deck
                  </p>

                  <h2 className="mt-2 text-3xl font-black italic uppercase tracking-tight">
                    No more profiles
                  </h2>

                  <p className="mt-3 text-sm leading-6 text-white/35">
                    You've seen every profile
                    matching your current
                    filters. Change your filters
                    or check back when new people
                    join Devly.
                  </p>

                  <div className="mt-6 flex flex-wrap justify-center gap-3">
                    {selectedFilterCount >
                      0 && (
                      <button
                        type="button"
                        onClick={clearFilters}
                        className="rounded-xl bg-[#BDFF00] px-5 py-3 text-[9px] font-black uppercase tracking-wider text-black"
                      >
                        Clear Filters
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() =>
                        setShowFilters(true)
                      }
                      className="rounded-xl border border-white/10 px-5 py-3 text-[9px] font-black uppercase tracking-wider text-white/50 hover:border-white/20 hover:text-white"
                    >
                      Adjust Discovery
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              /* PROFILE CARD */

              <div className="mx-auto w-full max-w-xl">
                <div className="relative">
                  <article className="overflow-hidden rounded-[2rem] border border-white/10 bg-[#090909] shadow-2xl">
                    {/* IMAGE */}

                    <div className="relative aspect-[4/5] max-h-[650px] overflow-hidden bg-black">
                      <ProfileAvatar
                        path={
                          currentProfile.profile_image_path
                        }
                        name={
                          currentProfile.name
                        }
                        size="2xl"
                        rounded="square"
                        className="absolute inset-0 h-full w-full rounded-none border-0"
                      />

                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent" />

                      {/* PROFILE COUNT */}

                      <div className="absolute left-4 top-4 flex items-center gap-2 rounded-full border border-white/10 bg-black/60 px-3 py-2 backdrop-blur-md">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#BDFF00]" />

                        <span className="text-[8px] font-black uppercase tracking-[0.16em] text-white/70">
                          {remainingCount}{" "}
                          left
                        </span>
                      </div>

                      {/* DETAILS */}

                      <button
                        type="button"
                        onClick={openDetails}
                        className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-black/60 text-white/60 backdrop-blur-md transition hover:border-[#BDFF00]/40 hover:text-[#BDFF00]"
                        aria-label="View profile details"
                      >
                        <ExternalLink
                          size={15}
                        />
                      </button>

                      {/* PROFILE TEXT */}

                      <div className="absolute inset-x-0 bottom-0 p-5 sm:p-7">
                        <div className="flex flex-wrap items-end gap-x-3 gap-y-1">
                          <h2 className="text-3xl font-black italic uppercase tracking-tight text-white drop-shadow-lg sm:text-4xl">
                            {
                              currentProfile.name
                            }
                          </h2>

                          {currentProfile.age && (
                            <span className="mb-1 text-xl font-bold text-white/60">
                              {
                                currentProfile.age
                              }
                            </span>
                          )}
                        </div>

                        {currentProfile.username && (
                          <p className="mt-1 text-[11px] font-bold text-[#BDFF00]">
                            @
                            {
                              currentProfile.username
                            }
                          </p>
                        )}

                        {cardRoles.length >
                          0 && (
                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {cardRoles
                              .slice(0, 4)
                              .map(
                                (role) => (
                                  <span
                                    key={role}
                                    className="rounded-full border border-[#BDFF00]/20 bg-[#BDFF00]/10 px-2.5 py-1 text-[8px] font-black uppercase tracking-wider text-[#BDFF00]"
                                  >
                                    {role}
                                  </span>
                                )
                              )}

                            {cardRoles.length >
                              4 && (
                              <span className="rounded-full border border-white/10 bg-black/50 px-2.5 py-1 text-[8px] font-black text-white/50">
                                +
                                {cardRoles.length -
                                  4}
                              </span>
                            )}
                          </div>
                        )}

                        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2">
                          {currentProfile.city && (
                            <ProfileInfoRow
                              icon={MapPin}
                            >
                              {
                                currentProfile.city
                              }

                              {currentProfile.distanceKm !=
                                null &&
                                ` · ${Number(
                                  currentProfile.distanceKm
                                ).toFixed(
                                  1
                                )} km`}
                            </ProfileInfoRow>
                          )}

                          {currentProfile.college_company && (
                            <ProfileInfoRow
                              icon={
                                BriefcaseIcon
                              }
                            >
                              {
                                currentProfile.college_company
                              }
                            </ProfileInfoRow>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* CARD BODY */}

                    <div className="p-5">
                      {currentProfile.bio && (
                        <p className="line-clamp-3 text-sm leading-6 text-white/45">
                          {
                            currentProfile.bio
                          }
                        </p>
                      )}

                      {cardLookingFor.length >
                        0 && (
                        <div className="mt-4">
                          <p className="mb-2 text-[8px] font-black uppercase tracking-[0.15em] text-white/20">
                            Looking For
                          </p>

                          <div className="flex flex-wrap gap-1.5">
                            {cardLookingFor
                              .slice(0, 6)
                              .map(
                                (item) => (
                                  <Tag
                                    key={item}
                                    highlighted
                                  >
                                    {item}
                                  </Tag>
                                )
                              )}

                            {cardLookingFor.length >
                              6 && (
                              <Tag>
                                +
                                {cardLookingFor.length -
                                  6}
                              </Tag>
                            )}
                          </div>
                        </div>
                      )}

                      {cardTech.length >
                        0 && (
                        <div className="mt-4">
                          <p className="mb-2 text-[8px] font-black uppercase tracking-[0.15em] text-white/20">
                            Tech Stack
                          </p>

                          <div className="flex flex-wrap gap-1.5">
                            {cardTech
                              .slice(0, 10)
                              .map(
                                (technology) => (
                                  <Tag
                                    key={
                                      technology
                                    }
                                  >
                                    {
                                      technology
                                    }
                                  </Tag>
                                )
                              )}

                            {cardTech.length >
                              10 && (
                              <Tag>
                                +
                                {cardTech.length -
                                  10}
                              </Tag>
                            )}
                          </div>
                        </div>
                      )}

                      {/* PROJECT */}

                      {currentProfile.projects?.[0] && (
                        <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.02] p-3">
                          <div className="flex items-start gap-3">
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#BDFF00]/10 text-[#BDFF00]">
                              <Code2
                                size={15}
                              />
                            </div>

                            <div className="min-w-0">
                              <p className="text-[8px] font-black uppercase tracking-wider text-white/20">
                                Project
                              </p>

                              <p className="mt-1 truncate text-xs font-black uppercase italic text-white/70">
                                {
                                  currentProfile
                                    .projects[0]
                                    .name
                                }
                              </p>

                              {currentProfile
                                .projects[0]
                                .description && (
                                <p className="mt-1 line-clamp-2 text-[10px] leading-5 text-white/30">
                                  {
                                    currentProfile
                                      .projects[0]
                                      .description
                                  }
                                </p>
                              )}
                            </div>
                          </div>
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={openDetails}
                        className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 py-3 text-[9px] font-black uppercase tracking-[0.15em] text-white/35 transition hover:border-white/20 hover:text-white"
                      >
                        View Full Profile

                        <ArrowLeft
                          size={12}
                          className="rotate-180"
                        />
                      </button>
                    </div>
                  </article>

                  {/* ACTIONS */}

                  <div className="mt-5 flex items-center justify-center gap-4">
                    {/* PASS */}

                    <button
                      type="button"
                      disabled={
                        processingSwipe ||
                        undoing
                      }
                      onClick={() =>
                        handleSwipe("pass")
                      }
                      className="flex h-14 w-14 items-center justify-center rounded-full border border-white/10 bg-[#090909] text-white/40 shadow-xl transition hover:border-red-400/30 hover:text-red-300 disabled:cursor-not-allowed disabled:opacity-40"
                      aria-label="Pass"
                    >
                      <X size={22} />
                    </button>

                    {/* UNDO */}

                    <button
                      type="button"
                      disabled={
                        processingSwipe ||
                        undoing ||
                        !lastSwipe
                      }
                      onClick={handleUndo}
                      className="flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-[#090909] text-white/25 shadow-xl transition hover:border-yellow-300/30 hover:text-yellow-200 disabled:cursor-not-allowed disabled:opacity-20"
                      aria-label="Undo"
                    >
                      {undoing ? (
                        <Loader2
                          size={17}
                          className="animate-spin"
                        />
                      ) : (
                        <RotateCcw
                          size={17}
                        />
                      )}
                    </button>

                    {/* LIKE */}

                    <button
                      type="button"
                      disabled={
                        processingSwipe ||
                        undoing ||
                        likesRemaining <= 0
                      }
                      onClick={() =>
                        handleSwipe("like")
                      }
                      className="relative flex h-14 w-14 items-center justify-center rounded-full bg-[#BDFF00] text-black shadow-[0_0_35px_rgba(189,255,0,0.15)] transition hover:bg-[#d3ff48] disabled:cursor-not-allowed disabled:opacity-40"
                      aria-label={
                        likesRemaining <= 0
                          ? "No likes remaining today"
                          : "Like"
                      }
                    >
                      {processingSwipe ? (
                        <Loader2
                          size={22}
                          className="animate-spin"
                        />
                      ) : (
                        <Heart
                          size={22}
                          fill="currentColor"
                        />
                      )}
                    </button>
                  </div>

                  {/* LIMIT MESSAGE */}

                  {likesRemaining <= 0 && (
                    <p className="mt-3 text-center text-[8px] font-black uppercase tracking-wider text-white/25">
                      Daily likes exhausted ·
                      resets at midnight
                    </p>
                  )}
                </div>
              </div>
            )}
          </main>
        </div>
      </div>

      {/* DETAILS MODAL */}

      {showDetails &&
        currentProfile && (
          <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/80 p-4 backdrop-blur-md">
            <div className="max-h-[90vh] w-full max-w-2xl overflow-hidden rounded-3xl border border-white/10 bg-[#090909] shadow-2xl">
              <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
                <div>
                  <p className="text-[8px] font-black uppercase tracking-[0.2em] text-[#BDFF00]">
                    Developer Profile
                  </p>

                  <h2 className="mt-1 text-lg font-black italic uppercase">
                    Full Details
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={closeDetails}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 text-white/40 hover:text-white"
                  aria-label="Close details"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="max-h-[calc(90vh-80px)] overflow-y-auto p-5">
                <div className="flex flex-col gap-5 sm:flex-row">
                  <ProfileAvatar
                    path={
                      currentProfile.profile_image_path
                    }
                    name={
                      currentProfile.name
                    }
                    size="xl"
                    rounded="soft"
                  />

                  <div className="min-w-0 flex-1">
                    <h3 className="text-2xl font-black italic uppercase">
                      {currentProfile.name}

                      {currentProfile.age &&
                        `, ${currentProfile.age}`}
                    </h3>

                    {currentProfile.username && (
                      <p className="mt-1 text-xs font-bold text-[#BDFF00]">
                        @
                        {
                          currentProfile.username
                        }
                      </p>
                    )}

                    {currentProfile.city && (
                      <div className="mt-3">
                        <ProfileInfoRow
                          icon={MapPin}
                        >
                          {
                            currentProfile.city
                          }

                          {currentProfile.distanceKm !=
                            null &&
                            ` · ${Number(
                              currentProfile.distanceKm
                            ).toFixed(
                              1
                            )} km`}
                        </ProfileInfoRow>
                      </div>
                    )}

                    {currentProfile.college_company && (
                      <div className="mt-2">
                        <ProfileInfoRow
                          icon={
                            BriefcaseIcon
                          }
                        >
                          {
                            currentProfile.college_company
                          }
                        </ProfileInfoRow>
                      </div>
                    )}

                    <div className="mt-4">
                      {cardRoles.map(
                        (role) => (
                          <span
                            key={role}
                            className="mr-1.5 inline-block rounded-lg border border-[#BDFF00]/20 bg-[#BDFF00]/[0.05] px-2.5 py-1.5 text-[8px] font-black uppercase text-[#BDFF00]"
                          >
                            {role}
                          </span>
                        )
                      )}
                    </div>
                  </div>
                </div>

                {/* ABOUT */}

                {currentProfile.bio && (
                  <section className="mt-6">
                    <p className="mb-2 text-[8px] font-black uppercase tracking-wider text-white/20">
                      About
                    </p>

                    <p className="text-sm leading-7 text-white/50">
                      {
                        currentProfile.bio
                      }
                    </p>
                  </section>
                )}

                {/* LOOKING FOR */}

                {cardLookingFor.length >
                  0 && (
                  <section className="mt-6">
                    <p className="mb-2 text-[8px] font-black uppercase tracking-wider text-white/20">
                      Looking For
                    </p>

                    <div className="flex flex-wrap gap-2">
                      {cardLookingFor.map(
                        (item) => (
                          <Tag
                            key={item}
                            highlighted
                          >
                            {item}
                          </Tag>
                        )
                      )}
                    </div>
                  </section>
                )}

                {/* TECH */}

                {cardTech.length >
                  0 && (
                  <section className="mt-6">
                    <p className="mb-2 text-[8px] font-black uppercase tracking-wider text-white/20">
                      Tech Stack
                    </p>

                    <div className="flex flex-wrap gap-2">
                      {cardTech.map(
                        (technology) => (
                          <Tag
                            key={
                              technology
                            }
                          >
                            {
                              technology
                            }
                          </Tag>
                        )
                      )}
                    </div>
                  </section>
                )}

                {/* PROJECTS */}

                {currentProfile.projects?.length >
                  0 && (
                  <section className="mt-6">
                    <p className="mb-2 text-[8px] font-black uppercase tracking-wider text-white/20">
                      Projects
                    </p>

                    <div className="space-y-3">
                      {currentProfile.projects.map(
                        (
                          project,
                          index
                        ) => (
                          <div
                            key={`${project.name}-${index}`}
                            className="rounded-2xl border border-white/10 bg-white/[0.02] p-4"
                          >
                            <h4 className="text-sm font-black italic uppercase">
                              {
                                project.name
                              }
                            </h4>

                            {project.description && (
                              <p className="mt-2 text-xs leading-6 text-white/40">
                                {
                                  project.description
                                }
                              </p>
                            )}

                            {project.techStack
                              ?.length >
                              0 && (
                              <div className="mt-3 flex flex-wrap gap-1.5">
                                {project.techStack.map(
                                  (
                                    technology
                                  ) => (
                                    <Tag
                                      key={`${project.name}-${technology}`}
                                    >
                                      {
                                        technology
                                      }
                                    </Tag>
                                  )
                                )}
                              </div>
                            )}
                          </div>
                        )
                      )}
                    </div>
                  </section>
                )}

                {/* LINKS */}

                {(currentProfile.github_url ||
                  currentProfile.linkedin_url ||
                  currentProfile.portfolio_url ||
                  currentProfile.resume_url) && (
                  <section className="mt-6">
                    <p className="mb-2 text-[8px] font-black uppercase tracking-wider text-white/20">
                      Links
                    </p>

                    <div className="grid gap-2 sm:grid-cols-2">
                      {currentProfile.github_url && (
                        <a
                          href={
                            currentProfile.github_url
                          }
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center gap-2 rounded-xl border border-white/10 p-3 text-[9px] font-bold text-white/45 hover:border-[#BDFF00]/30 hover:text-[#BDFF00]"
                        >
                          <Globe
                            size={13}
                          />
                          GitHub
                          <ExternalLink
                            size={11}
                            className="ml-auto"
                          />
                        </a>
                      )}

                      {currentProfile.linkedin_url && (
                        <a
                          href={
                            currentProfile.linkedin_url
                          }
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center gap-2 rounded-xl border border-white/10 p-3 text-[9px] font-bold text-white/45 hover:border-[#BDFF00]/30 hover:text-[#BDFF00]"
                        >
                          <Globe
                            size={13}
                          />
                          LinkedIn
                          <ExternalLink
                            size={11}
                            className="ml-auto"
                          />
                        </a>
                      )}

                      {currentProfile.portfolio_url && (
                        <a
                          href={
                            currentProfile.portfolio_url
                          }
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center gap-2 rounded-xl border border-white/10 p-3 text-[9px] font-bold text-white/45 hover:border-[#BDFF00]/30 hover:text-[#BDFF00]"
                        >
                          <Globe
                            size={13}
                          />
                          Portfolio
                          <ExternalLink
                            size={11}
                            className="ml-auto"
                          />
                        </a>
                      )}

                      {currentProfile.resume_url && (
                        <a
                          href={
                            currentProfile.resume_url
                          }
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center gap-2 rounded-xl border border-white/10 p-3 text-[9px] font-bold text-white/45 hover:border-[#BDFF00]/30 hover:text-[#BDFF00]"
                        >
                          <Globe
                            size={13}
                          />
                          Resume
                          <ExternalLink
                            size={11}
                            className="ml-auto"
                          />
                        </a>
                      )}
                    </div>
                  </section>
                )}

                {/* ACTIONS */}

                <div className="mt-7 grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    disabled={
                      processingSwipe ||
                      undoing
                    }
                    onClick={() => {
                      closeDetails();
                      handleSwipe(
                        "pass"
                      );
                    }}
                    className="rounded-xl border border-white/10 py-3 text-[9px] font-black uppercase tracking-wider text-white/40 hover:border-red-400/30 hover:text-red-300 disabled:opacity-40"
                  >
                    Pass
                  </button>

                  <button
                    type="button"
                    disabled={
                      processingSwipe ||
                      undoing ||
                      likesRemaining <= 0
                    }
                    onClick={() => {
                      closeDetails();
                      handleSwipe(
                        "like"
                      );
                    }}
                    className="rounded-xl bg-[#BDFF00] py-3 text-[9px] font-black uppercase tracking-wider text-black hover:bg-[#d4ff55] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Like
                  </button>
                </div>

                {likesRemaining <= 0 && (
                  <p className="mt-3 text-center text-[8px] font-black uppercase tracking-wider text-white/25">
                    No likes remaining today.
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

      {/* MATCH MODAL */}

      {showMatch &&
        matchedProfile && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 p-4 backdrop-blur-lg">
            <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-[#BDFF00]/20 bg-[#090909] p-6 text-center shadow-[0_0_80px_rgba(189,255,0,0.08)]">
              <button
                type="button"
                onClick={() =>
                  setShowMatch(false)
                }
                className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full border border-white/10 text-white/30 hover:text-white"
                aria-label="Close match"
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
                    matchedProfile.profile_image_path
                  }
                  name={
                    matchedProfile.name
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
                    matchedProfile.name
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
                  Keep Discovering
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

/*
 * Local briefcase icon.
 *
 * We intentionally keep this as a local SVG
 * instead of depending on a particular Lucide
 * export name.
 */
function BriefcaseIcon(props) {
  return (
    <svg
      {...props}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect
        width="20"
        height="14"
        x="2"
        y="7"
        rx="2"
      />

      <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />

      <path d="M2 12h20" />
    </svg>
  );
}