import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Code2,
  GitBranch,
  BriefcaseBusiness,
  MapPin,
  Plus,
  Sparkles,
  Terminal,
  X,
  Heart,
} from "lucide-react";

import {
  saveProfile,
  replaceRoles,
  replaceTechnologies,
  replaceLookingFor,
  replaceProjects,
} from "../services/profile";

import { useAuth } from "../context/AuthContext";

/* =========================================================
   CONSTANTS
========================================================= */

const STEPS = [
  "About You",
  "Your Role",
  "Tech Stack",
  "Looking For",
  "Location",
  "Projects",
];

const EMPTY_PROFILE = {
  name: "",
  username: "",
  age: "",
  collegeCompany: "",
  bio: "",

  roles: [],

  techKnown: [],
  techLearning: [],
  techWant: [],

  lookingFor: [],

  locationMode: "nearby",
  city: "",
  radius: 25,

  github: "",
  linkedin: "",
  portfolio: "",
  resume: "",

  projects: [],
};

const ROLES = [
  "Software Developer",
  "Frontend Developer",
  "Backend Developer",
  "Full Stack Developer",
  "AI / ML Engineer",
  "Data Scientist",
  "DevOps Engineer",
  "Mobile Developer",
  "UI / UX Designer",
  "Product Designer",
  "Founder",
  "Student",
  "Freelancer",
  "Other",
];

const LOOKING_FOR = [
  "Project Partner",
  "Coding Partner",
  "Hackathon Teammate",
  "Co-founder",
  "Learning Partner",
  "Freelance / Work Partner",
  "Networking",
  "Open to Anything",
];

const TECH_CATEGORIES = {
  Languages: [
    "JavaScript",
    "Python",
    "Java",
    "C++",
    "C",
    "Go",
    "Rust",
    "TypeScript",
    "PHP",
    "Kotlin",
  ],

  Frontend: [
    "React",
    "Next.js",
    "Vue",
    "Angular",
    "Svelte",
    "Tailwind CSS",
  ],

  Backend: [
    "Node.js",
    "Express",
    "Django",
    "FastAPI",
    "Spring Boot",
    "Laravel",
  ],

  Database: [
    "PostgreSQL",
    "MongoDB",
    "MySQL",
    "Redis",
    "Firebase",
    "Supabase",
  ],

  "Cloud / DevOps": [
    "AWS",
    "Azure",
    "Google Cloud",
    "Docker",
    "Kubernetes",
    "GitHub Actions",
  ],

  "AI / ML": [
    "PyTorch",
    "TensorFlow",
    "OpenAI",
    "Hugging Face",
    "LangChain",
  ],
};

/*
 * UI names -> exact names used in the Supabase catalog.
 */
const ROLE_ALIASES = {
  "AI / ML Engineer": "AI Engineer",
  "Co-founder": "Co-Founder",
  "Freelance / Work Partner": "Freelance Partner",
};

const TECH_ALIASES = {
  Vue: "Vue.js",
  Express: "Express.js",
};

function getDraftKey(userId) {
  return `devly:onboarding-draft:${userId}`;
}

function getStepKey(userId) {
  return `devly:onboarding-step:${userId}`;
}

function getProjectDraftKey(userId) {
  return `devly:onboarding-project-draft:${userId}`;
}

/* =========================================================
   MAIN COMPONENT
========================================================= */

export default function Onboarding() {
  const navigate = useNavigate();
  const { user, refreshProfile } = useAuth();

  const draftKey = user?.id ? getDraftKey(user.id) : null;
  const stepKey = user?.id ? getStepKey(user.id) : null;

  /*
   * Restore the current step.
   */
  const [step, setStep] = useState(() => {
    if (!user?.id) {
      return 0;
    }

    try {
      const savedStep = localStorage.getItem(
        getStepKey(user.id)
      );

      if (savedStep !== null) {
        const parsedStep = Number(savedStep);

        if (
          Number.isInteger(parsedStep) &&
          parsedStep >= 0 &&
          parsedStep < STEPS.length
        ) {
          return parsedStep;
        }
      }
    } catch (error) {
      console.error(
        "Failed to restore onboarding step:",
        error
      );
    }

    return 0;
  });

  /*
   * Restore the complete onboarding draft.
   */
  const [profile, setProfile] = useState(() => {
    if (!user?.id) {
      return EMPTY_PROFILE;
    }

    try {
      const savedDraft = localStorage.getItem(
        getDraftKey(user.id)
      );

      if (savedDraft) {
        const parsedDraft = JSON.parse(savedDraft);

        return {
          ...EMPTY_PROFILE,
          ...parsedDraft,

          name:
            typeof parsedDraft.name === "string"
              ? parsedDraft.name
              : "",

          username:
            typeof parsedDraft.username === "string"
              ? parsedDraft.username
              : "",

          age:
            typeof parsedDraft.age === "string" ||
            typeof parsedDraft.age === "number"
              ? parsedDraft.age
              : "",

          collegeCompany:
            typeof parsedDraft.collegeCompany === "string"
              ? parsedDraft.collegeCompany
              : "",

          bio:
            typeof parsedDraft.bio === "string"
              ? parsedDraft.bio
              : "",

          roles: Array.isArray(parsedDraft.roles)
            ? parsedDraft.roles.filter(
                (item) => typeof item === "string"
              )
            : [],

          techKnown: Array.isArray(parsedDraft.techKnown)
            ? parsedDraft.techKnown.filter(
                (item) => typeof item === "string"
              )
            : [],

          techLearning: Array.isArray(
            parsedDraft.techLearning
          )
            ? parsedDraft.techLearning.filter(
                (item) => typeof item === "string"
              )
            : [],

          techWant: Array.isArray(parsedDraft.techWant)
            ? parsedDraft.techWant.filter(
                (item) => typeof item === "string"
              )
            : [],

          lookingFor: Array.isArray(
            parsedDraft.lookingFor
          )
            ? parsedDraft.lookingFor.filter(
                (item) => typeof item === "string"
              )
            : [],

          locationMode:
            ["nearby", "city", "global"].includes(
              parsedDraft.locationMode
            )
              ? parsedDraft.locationMode
              : "nearby",

          city:
            typeof parsedDraft.city === "string"
              ? parsedDraft.city
              : "",

          radius:
            Number.isFinite(Number(parsedDraft.radius)) &&
            Number(parsedDraft.radius) >= 5 &&
            Number(parsedDraft.radius) <= 100
              ? Number(parsedDraft.radius)
              : 25,

          github:
            typeof parsedDraft.github === "string"
              ? parsedDraft.github
              : "",

          linkedin:
            typeof parsedDraft.linkedin === "string"
              ? parsedDraft.linkedin
              : "",

          portfolio:
            typeof parsedDraft.portfolio === "string"
              ? parsedDraft.portfolio
              : "",

          resume:
            typeof parsedDraft.resume === "string"
              ? parsedDraft.resume
              : "",

          projects: Array.isArray(parsedDraft.projects)
            ? parsedDraft.projects
                .filter(
                  (project) =>
                    project &&
                    typeof project === "object" &&
                    typeof project.name === "string"
                )
                .slice(0, 2)
                .map((project) => ({
                  name: project.name,
                  description:
                    typeof project.description === "string"
                      ? project.description
                      : "",
                  techStack:
                    typeof project.techStack === "string"
                      ? project.techStack
                      : "",
                }))
            : [],
        };
      }
    } catch (error) {
      console.error(
        "Failed to restore onboarding draft:",
        error
      );
    }

    return EMPTY_PROFILE;
  });

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  /*
   * Persist profile draft whenever it changes.
   */
  useEffect(() => {
    if (!draftKey) {
      return;
    }

    try {
      localStorage.setItem(
        draftKey,
        JSON.stringify(profile)
      );
    } catch (error) {
      console.error(
        "Failed to save onboarding draft:",
        error
      );
    }
  }, [profile, draftKey]);

  /*
   * Persist current onboarding step.
   */
  useEffect(() => {
    if (!stepKey) {
      return;
    }

    try {
      localStorage.setItem(
        stepKey,
        String(step)
      );
    } catch (error) {
      console.error(
        "Failed to save onboarding step:",
        error
      );
    }
  }, [step, stepKey]);

  /* =========================================================
     STATE HELPERS
  ========================================================= */

  const updateProfile = (key, value) => {
    setProfile((current) => ({
      ...current,
      [key]: value,
    }));

    if (error) {
      setError("");
    }
  };

  /*
   * Normal array toggle.
   */
  const toggleArrayValue = (key, value) => {
    setProfile((current) => {
      const currentValues = current[key];

      return {
        ...current,
        [key]: currentValues.includes(value)
          ? currentValues.filter(
              (item) => item !== value
            )
          : [...currentValues, value],
      };
    });

    if (error) {
      setError("");
    }
  };

  /*
   * Technologies have three mutually exclusive states.
   *
   * Example:
   *
   * JavaScript -> I Know
   *
   * If user clicks JavaScript under
   * "I'm Learning", it moves there instead
   * of existing in both states.
   */
  const toggleTechnology = (
    stateField,
    technology
  ) => {
    setProfile((current) => {
      const nextProfile = {
        ...current,
        [stateField]: [...current[stateField]],
      };

      const technologyFields = [
        "techKnown",
        "techLearning",
        "techWant",
      ];

      technologyFields.forEach((field) => {
        nextProfile[field] =
          nextProfile[field].filter(
            (item) => item !== technology
          );
      });

      if (!current[stateField].includes(technology)) {
        nextProfile[stateField].push(technology);
      }

      return nextProfile;
    });

    if (error) {
      setError("");
    }
  };

  /* =========================================================
     VALIDATION
  ========================================================= */

  const validateStep = () => {
    setError("");

    if (step === 0) {
      if (!profile.name.trim()) {
        setError("Please enter your name.");
        return false;
      }

      if (!profile.username.trim()) {
        setError("Please choose a username.");
        return false;
      }

      if (profile.username.trim().length < 3) {
        setError(
          "Username must contain at least 3 characters."
        );
        return false;
      }

      if (profile.age) {
        const age = Number(profile.age);

        if (
          Number.isNaN(age) ||
          age < 13 ||
          age > 100
        ) {
          setError("Please enter a valid age.");
          return false;
        }
      }

      return true;
    }

    if (step === 1) {
      if (!profile.roles.length) {
        setError(
          "Please select at least one role."
        );
        return false;
      }

      return true;
    }

    if (step === 2) {
      const totalTechnologies =
        profile.techKnown.length +
        profile.techLearning.length +
        profile.techWant.length;

      if (totalTechnologies === 0) {
        setError(
          "Select at least one technology."
        );
        return false;
      }

      return true;
    }

    if (step === 3) {
      if (!profile.lookingFor.length) {
        setError(
          "Please select at least one option."
        );
        return false;
      }

      return true;
    }

    if (step === 4) {
      if (
        profile.locationMode === "city" &&
        !profile.city.trim()
      ) {
        setError("Please enter your city.");
        return false;
      }

      return true;
    }

    if (step === 5) {
      return true;
    }

    return true;
  };

  /* =========================================================
     SAVE PROFILE
  ========================================================= */

  const handleSaveProfile = async () => {
    if (saving) {
      return;
    }

    if (!validateStep()) {
      return;
    }

    if (!user?.id) {
      setError("Your session is not ready. Please refresh and try again.");
      return;
    }

    setSaving(true);
    setError("");

    try {
      /*
       * Convert UI role names into DB names.
       *
       * "Other" is intentionally not sent because
       * there is currently no "Other" row in the
       * seeded roles table.
       */
      const databaseRoles = profile.roles
        .map(
          (role) =>
            ROLE_ALIASES[role] || role
        )
        .filter((role) => role !== "Other");

      /*
       * Convert UI technology names into DB names.
       */
      const databaseKnown =
        profile.techKnown.map(
          (technology) =>
            TECH_ALIASES[technology] ||
            technology
        );

      const databaseLearning =
        profile.techLearning.map(
          (technology) =>
            TECH_ALIASES[technology] ||
            technology
        );

      const databaseWant =
        profile.techWant.map(
          (technology) =>
            TECH_ALIASES[technology] ||
            technology
        );

      /*
       * Looking For aliases.
       */
      const databaseLookingFor =
        profile.lookingFor.map((item) => {
          if (item === "Co-founder") {
            return "Co-Founder";
          }

          if (
            item ===
            "Freelance / Work Partner"
          ) {
            return "Freelance Partner";
          }

          if (item === "Open to Anything") {
            return "Anything";
          }

          return item;
        });

      /*
       * 1. Save main profile.
       */
      await saveProfile({
        name: profile.name.trim(),

        username: profile.username
          .trim()
          .replace(/^@/, ""),

        age: profile.age
          ? Number(profile.age)
          : null,

        collegeCompany:
          profile.collegeCompany.trim(),

        bio: profile.bio.trim(),

        locationMode:
          profile.locationMode,

        city:
          profile.locationMode === "city"
            ? profile.city.trim()
            : "",

        radius: profile.radius,

        github: profile.github.trim(),

        linkedin:
          profile.linkedin.trim(),

        portfolio:
          profile.portfolio.trim(),

        resume: profile.resume.trim(),

        /*
         * These remain false because these fields
         * are not OAuth verification.
         */
        githubConnected: false,
        linkedinConnected: false,

        profileCompleted: true,
      });

      /*
       * 2. Save roles.
       */
      await replaceRoles(databaseRoles);

      /*
       * 3. Save technologies.
       */
      await replaceTechnologies({
        known: databaseKnown,
        learning: databaseLearning,
        want: databaseWant,
      });

      /*
       * 4. Save Looking For.
       */
      await replaceLookingFor(
        databaseLookingFor
      );

      /*
       * 5. Save projects.
       */
      const databaseProjects =
        profile.projects.map((project) => ({
          name: project.name,
          description: project.description,
          techStack: project.techStack,
        }));

      await replaceProjects(
        databaseProjects
      );

      /*
       * Everything was written successfully.
       *
       * IMPORTANT:
       * ProtectedRoute uses AuthContext.profile to decide
       * whether the user can enter /app. The database may
       * already contain profile_completed=true while the
       * React context still contains the previous profile.
       *
       * Refresh the context and verify the returned profile
       * before navigating. This prevents the completed
       * onboarding flow from immediately redirecting back
       * to /onboarding.
       */
      const refreshedProfile = await refreshProfile();

      if (!refreshedProfile?.profile_completed) {
        throw new Error(
          "Profile was saved, but completion could not be confirmed. Please try again."
        );
      }

      /*
       * Supabase is now the source of truth, so remove the
       * temporary browser drafts only after completion has
       * been confirmed.
       */
      if (draftKey) {
        localStorage.removeItem(draftKey);
      }

      if (stepKey) {
        localStorage.removeItem(stepKey);
      }

      localStorage.removeItem(
        getProjectDraftKey(user.id)
      );

      /*
       * Navigate only after AuthContext has the completed
       * profile.
       */
      navigate("/app/discover", {
        replace: true,
      });
    } catch (err) {
      console.error(
        "Devly profile save failed:",
        err
      );

      /*
       * Make common Supabase errors a little
       * easier to understand.
       */
      let message =
        err?.message ||
        "Something went wrong while saving your profile.";

      if (
        message
          .toLowerCase()
          .includes("duplicate") &&
        message
          .toLowerCase()
          .includes("username")
      ) {
        message =
          "That username is already taken. Please choose another one.";
      }

      setError(message);
    } finally {
      setSaving(false);
    }
  };

  /* =========================================================
     NAVIGATION
  ========================================================= */

  const nextStep = () => {
    if (!validateStep()) {
      return;
    }

    if (step < STEPS.length - 1) {
      setStep((current) => current + 1);

      window.scrollTo({
        top: 0,
        behavior: "smooth",
      });

      return;
    }

    handleSaveProfile();
  };

  const previousStep = () => {
    if (saving) {
      return;
    }

    setError("");

    if (step > 0) {
      setStep((current) => current - 1);

      window.scrollTo({
        top: 0,
        behavior: "smooth",
      });
    }
  };

  /* =========================================================
     RENDER
  ========================================================= */

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-white">
      {/* =====================================================
          BACKGROUND
      ====================================================== */}

      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-40 -top-40 h-[500px] w-[500px] rounded-full bg-[#BDFF00]/5 blur-[150px]" />

        <div className="absolute -bottom-40 -right-40 h-[500px] w-[500px] rounded-full bg-white/[0.03] blur-[150px]" />

        <div
          className="absolute inset-0 opacity-[0.025]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)",
            backgroundSize: "60px 60px",
          }}
        />
      </div>

      {/* =====================================================
          HEADER
      ====================================================== */}

      <header className="relative z-10 border-b border-white/10">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#BDFF00] text-black">
              <Code2 size={18} />
            </div>

            <span className="text-xl font-black italic uppercase tracking-tighter">
              DEV
              <span className="text-[#BDFF00]">
                LY
              </span>
            </span>
          </div>

          <span className="text-[10px] font-black uppercase tracking-[0.2em] text-white/30">
            Build your profile
          </span>
        </div>
      </header>

      {/* =====================================================
          MAIN
      ====================================================== */}

      <main className="relative z-10 mx-auto max-w-5xl px-6 py-10">
        {/* Progress */}

        <div className="mb-10">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#BDFF00]">
                Step {step + 1} /{" "}
                {STEPS.length}
              </p>

              <h1 className="mt-2 text-3xl font-black italic uppercase tracking-tighter sm:text-4xl">
                {STEPS[step]}
              </h1>
            </div>

            <span className="hidden text-xs font-bold text-white/25 sm:block">
              {Math.round(
                ((step + 1) /
                  STEPS.length) *
                  100
              )}
              %
            </span>
          </div>

          <div className="mt-6 flex gap-1.5">
            {STEPS.map((item, index) => (
              <div
                key={item}
                className={`h-1.5 flex-1 rounded-full transition ${
                  index <= step
                    ? "bg-[#BDFF00]"
                    : "bg-white/10"
                }`}
              />
            ))}
          </div>
        </div>

        {/* Error */}

        {error && (
          <div className="mb-6 rounded-2xl border border-red-400/20 bg-red-400/5 px-5 py-4">
            <p className="text-xs font-bold leading-5 text-red-300">
              {error}
            </p>
          </div>
        )}

        {/* Content */}

        <div className="rounded-[2rem] border border-white/10 bg-zinc-950 p-6 sm:p-8 lg:p-10">
          {step === 0 && (
            <AboutStep
              profile={profile}
              updateProfile={updateProfile}
            />
          )}

          {step === 1 && (
            <RoleStep
              profile={profile}
              toggleArrayValue={
                toggleArrayValue
              }
            />
          )}

          {step === 2 && (
            <TechStep
              profile={profile}
              toggleTechnology={
                toggleTechnology
              }
            />
          )}

          {step === 3 && (
            <LookingForStep
              profile={profile}
              toggleArrayValue={
                toggleArrayValue
              }
            />
          )}

          {step === 4 && (
            <LocationStep
              profile={profile}
              updateProfile={updateProfile}
            />
          )}

          {step === 5 && (
            <ProjectsStep
              profile={profile}
              updateProfile={updateProfile}
              userId={user?.id}
            />
          )}
        </div>

        {/* Navigation */}

        <div className="mt-6 flex items-center justify-between">
          <button
            type="button"
            onClick={previousStep}
            disabled={step === 0 || saving}
            className={`flex items-center gap-2 rounded-xl border border-white/10 px-5 py-3 text-xs font-black uppercase tracking-wider transition ${
              step === 0 || saving
                ? "cursor-not-allowed opacity-20"
                : "text-white/60 hover:bg-white/5 hover:text-white"
            }`}
          >
            <ArrowLeft size={15} />
            Back
          </button>

          <button
            type="button"
            onClick={nextStep}
            disabled={saving}
            className="group flex items-center gap-2 rounded-xl border border-[#BDFF00] bg-[#BDFF00] px-6 py-3 text-xs font-black uppercase tracking-wider text-black shadow-[0_0_25px_rgba(189,255,0,0.2)] transition hover:scale-[1.02] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:scale-100"
          >
            {saving
              ? "Saving Profile..."
              : step ===
                  STEPS.length - 1
                ? "Finish Profile"
                : "Continue"}

            {saving ? (
              <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-black/20 border-t-black" />
            ) : step ===
              STEPS.length - 1 ? (
              <Check size={15} />
            ) : (
              <ArrowRight
                size={15}
                className="transition-transform group-hover:translate-x-1"
              />
            )}
          </button>
        </div>

        {/* Draft indicator */}

        <div className="mt-5 text-center">
          <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-white/15">
            Your progress is automatically saved
          </p>
        </div>
      </main>
    </div>
  );
}

/* =========================================================
   STEP 1 — ABOUT YOU
========================================================= */

function AboutStep({
  profile,
  updateProfile,
}) {
  return (
    <div>
      <StepIntro
        icon={Sparkles}
        title="Let's start with the basics."
        description="Tell people who you are. You can change these details later."
      />

      <div className="mt-8 grid gap-5 sm:grid-cols-2">
        <Input
          label="Name"
          placeholder="Your name"
          value={profile.name}
          onChange={(value) =>
            updateProfile(
              "name",
              value
            )
          }
        />

        <Input
          label="Username"
          placeholder="@yourusername"
          value={profile.username}
          onChange={(value) =>
            updateProfile(
              "username",
              value
            )
          }
        />

        <Input
          label="Age"
          type="number"
          placeholder="21"
          value={profile.age}
          onChange={(value) =>
            updateProfile(
              "age",
              value
            )
          }
        />

        <Input
          label="College / Company"
          placeholder="Where do you study or work?"
          value={
            profile.collegeCompany
          }
          onChange={(value) =>
            updateProfile(
              "collegeCompany",
              value
            )
          }
        />
      </div>

      <div className="mt-5">
        <label className="text-[10px] font-black uppercase tracking-wider text-white/45">
          Bio
        </label>

        <textarea
          value={profile.bio}
          onChange={(event) =>
            updateProfile(
              "bio",
              event.target.value
            )
          }
          placeholder="What are you building, learning, or looking for?"
          rows={5}
          maxLength={300}
          className="mt-2 w-full resize-none rounded-2xl border border-white/10 bg-black p-4 text-sm font-medium outline-none placeholder:text-white/20 focus:border-[#BDFF00]/50"
        />

        <p className="mt-2 text-right text-[9px] font-bold text-white/20">
          {profile.bio.length}/300
        </p>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <SocialInput
          icon={GitBranch}
          label="GitHub"
          placeholder="https://github.com/username"
          value={profile.github}
          onChange={(value) =>
            updateProfile(
              "github",
              value
            )
          }
        />

        <SocialInput
          icon={BriefcaseBusiness}
          label="LinkedIn"
          placeholder="https://linkedin.com/in/username"
          value={profile.linkedin}
          onChange={(value) =>
            updateProfile(
              "linkedin",
              value
            )
          }
        />

        <SocialInput
          icon={Code2}
          label="Portfolio"
          placeholder="https://yourportfolio.com"
          value={profile.portfolio}
          onChange={(value) =>
            updateProfile(
              "portfolio",
              value
            )
          }
        />

        <SocialInput
          icon={Terminal}
          label="Resume"
          placeholder="Resume link"
          value={profile.resume}
          onChange={(value) =>
            updateProfile(
              "resume",
              value
            )
          }
        />
      </div>
    </div>
  );
}

/* =========================================================
   STEP 2 — ROLE
========================================================= */

function RoleStep({
  profile,
  toggleArrayValue,
}) {
  return (
    <div>
      <StepIntro
        icon={Terminal}
        title="What do you do?"
        description="Choose the roles that best describe you. You can select multiple."
      />

      <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {ROLES.map((role) => {
          const selected =
            profile.roles.includes(
              role
            );

          return (
            <SelectableCard
              key={role}
              label={role}
              selected={selected}
              onClick={() =>
                toggleArrayValue(
                  "roles",
                  role
                )
              }
            />
          );
        })}
      </div>

      <SelectedCount
        count={profile.roles.length}
        label="roles selected"
      />

      {profile.roles.includes(
        "Other"
      ) && (
        <p className="mt-3 text-[10px] font-bold uppercase tracking-wider text-white/25">
          Other is currently a visual-only
          option and will not be stored until
          it is added to the role catalog.
        </p>
      )}
    </div>
  );
}

/* =========================================================
   STEP 3 — TECH STACK
========================================================= */

function TechStep({
  profile,
  toggleTechnology,
}) {
  const [activeState, setActiveState] =
    useState("known");

  const states = [
    {
      key: "known",
      label: "I Know",
      field: "techKnown",
    },
    {
      key: "learning",
      label: "I'm Learning",
      field: "techLearning",
    },
    {
      key: "want",
      label: "I Want To Learn",
      field: "techWant",
    },
  ];

  const currentState = states.find(
    (item) =>
      item.key === activeState
  );

  return (
    <div>
      <StepIntro
        icon={Code2}
        title="What's in your stack?"
        description="Tell us what you know, what you're learning and what you want to learn."
      />

      {/* State tabs */}

      <div className="mt-8 grid grid-cols-3 gap-2 rounded-2xl border border-white/10 bg-black p-1.5">
        {states.map((state) => (
          <button
            type="button"
            key={state.key}
            onClick={() =>
              setActiveState(
                state.key
              )
            }
            className={`rounded-xl px-3 py-3 text-[10px] font-black uppercase tracking-wider transition ${
              activeState === state.key
                ? "bg-[#BDFF00] text-black"
                : "text-white/35 hover:text-white"
            }`}
          >
            {state.label}
          </button>
        ))}
      </div>

      {/* Categories */}

      <div className="mt-8 space-y-8">
        {Object.entries(
          TECH_CATEGORIES
        ).map(
          ([
            category,
            technologies,
          ]) => (
            <div key={category}>
              <div className="mb-3 flex items-center gap-3">
                <h3 className="text-xs font-black uppercase tracking-wider">
                  {category}
                </h3>

                <div className="h-px flex-1 bg-white/10" />
              </div>

              <div className="flex flex-wrap gap-2">
                {technologies.map(
                  (technology) => {
                    const selected =
                      profile[
                        currentState.field
                      ].includes(
                        technology
                      );

                    return (
                      <button
                        type="button"
                        key={technology}
                        onClick={() =>
                          toggleTechnology(
                            currentState.field,
                            technology
                          )
                        }
                        className={`rounded-xl border px-3 py-2 text-[10px] font-black uppercase tracking-wider transition ${
                          selected
                            ? "border-[#BDFF00] bg-[#BDFF00] text-black"
                            : "border-white/10 bg-black text-white/45 hover:border-white/25 hover:text-white"
                        }`}
                      >
                        {technology}
                      </button>
                    );
                  }
                )}
              </div>
            </div>
          )
        )}
      </div>

      <SelectedCount
        count={
          profile[
            currentState.field
          ].length
        }
        label={`${currentState.label} technologies`}
      />

      <p className="mt-3 text-[10px] leading-5 text-white/20">
        A technology can only have one state.
        Selecting it in another tab moves it
        to that state.
      </p>
    </div>
  );
}

/* =========================================================
   STEP 4 — LOOKING FOR
========================================================= */

function LookingForStep({
  profile,
  toggleArrayValue,
}) {
  return (
    <div>
      <StepIntro
        icon={Heart}
        title="What are you here for?"
        description="Choose everything you're open to. There are no wrong answers."
      />

      <div className="mt-8 grid gap-3 sm:grid-cols-2">
        {LOOKING_FOR.map((item) => {
          const selected =
            profile.lookingFor.includes(
              item
            );

          return (
            <SelectableCard
              key={item}
              label={item}
              selected={selected}
              onClick={() =>
                toggleArrayValue(
                  "lookingFor",
                  item
                )
              }
            />
          );
        })}
      </div>

      <SelectedCount
        count={
          profile.lookingFor.length
        }
        label="things selected"
      />
    </div>
  );
}

/* =========================================================
   STEP 5 — LOCATION
========================================================= */

function LocationStep({
  profile,
  updateProfile,
}) {
  const modes = [
    {
      key: "nearby",
      icon: MapPin,
      title: "Nearby",
      description:
        "Find builders around you",
    },
    {
      key: "city",
      icon: MapPin,
      title: "City",
      description:
        "Search a specific city",
    },
    {
      key: "global",
      icon: Globe,
      title: "Global",
      description:
        "Anywhere in the world",
    },
  ];

  return (
    <div>
      <StepIntro
        icon={MapPin}
        title="Where should we look?"
        description="Choose how you want Devly to discover people for you."
      />

      <div className="mt-8 grid gap-3 md:grid-cols-3">
        {modes.map((mode) => {
          const Icon = mode.icon;

          const selected =
            profile.locationMode ===
            mode.key;

          return (
            <button
              type="button"
              key={mode.key}
              onClick={() =>
                updateProfile(
                  "locationMode",
                  mode.key
                )
              }
              className={`rounded-2xl border p-5 text-left transition ${
                selected
                  ? "border-[#BDFF00] bg-[#BDFF00]/10"
                  : "border-white/10 bg-black hover:border-white/25"
              }`}
            >
              <Icon
                size={20}
                className={
                  selected
                    ? "text-[#BDFF00]"
                    : "text-white/30"
                }
              />

              <h3 className="mt-5 text-sm font-black uppercase">
                {mode.title}
              </h3>

              <p className="mt-1 text-xs text-white/35">
                {mode.description}
              </p>
            </button>
          );
        })}
      </div>

      {/* Nearby */}

      {profile.locationMode ===
        "nearby" && (
        <div className="mt-8 rounded-2xl border border-white/10 bg-black p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-black uppercase tracking-wider">
                Discovery radius
              </p>

              <p className="mt-1 text-[11px] text-white/35">
                How far should we search?
              </p>
            </div>

            <span className="text-lg font-black text-[#BDFF00]">
              {profile.radius} km
            </span>
          </div>

          <input
            type="range"
            min="5"
            max="100"
            step="5"
            value={profile.radius}
            onChange={(event) =>
              updateProfile(
                "radius",
                Number(
                  event.target.value
                )
              )
            }
            className="mt-6 w-full accent-[#BDFF00]"
          />

          <div className="mt-2 flex justify-between text-[9px] font-bold text-white/20">
            <span>5 KM</span>
            <span>100 KM</span>
          </div>
        </div>
      )}

      {/* City */}

      {profile.locationMode ===
        "city" && (
        <div className="mt-8">
          <Input
            label="City"
            placeholder="e.g. Bengaluru"
            value={profile.city}
            onChange={(value) =>
              updateProfile(
                "city",
                value
              )
            }
          />
        </div>
      )}

      {/* Global */}

      {profile.locationMode ===
        "global" && (
        <div className="mt-8 rounded-2xl border border-[#BDFF00]/20 bg-[#BDFF00]/5 p-5">
          <p className="text-xs font-black uppercase text-[#BDFF00]">
            Worldwide discovery enabled
          </p>

          <p className="mt-2 text-xs leading-5 text-white/45">
            Your discovery feed can include
            builders from anywhere in the world.
          </p>
        </div>
      )}
    </div>
  );
}

/* =========================================================
   STEP 6 — PROJECTS
========================================================= */

function ProjectsStep({
  profile,
  updateProfile,
  userId,
}) {
  const projectDraftKey = userId
    ? getProjectDraftKey(userId)
    : null;

  /*
   * Restore unfinished project draft.
   */
  const [project, setProject] =
    useState(() => {
      if (!userId) {
        return {
          name: "",
          description: "",
          techStack: "",
        };
      }

      try {
        const savedProject =
          localStorage.getItem(
            getProjectDraftKey(userId)
          );

        if (savedProject) {
          const parsedProject =
            JSON.parse(savedProject);

          return {
            name:
              parsedProject.name || "",
            description:
              parsedProject.description ||
              "",
            techStack:
              parsedProject.techStack ||
              "",
          };
        }
      } catch (error) {
        console.error(
          "Failed to restore project draft:",
          error
        );
      }

      return {
        name: "",
        description: "",
        techStack: "",
      };
    });

  /*
   * Persist unfinished project draft.
   */
  useEffect(() => {
    if (!projectDraftKey) {
      return;
    }

    /*
     * Don't keep an entirely empty project
     * in localStorage.
     */
    const isEmpty =
      !project.name.trim() &&
      !project.description.trim() &&
      !project.techStack.trim();

    try {
      if (isEmpty) {
        localStorage.removeItem(
          projectDraftKey
        );
      } else {
        localStorage.setItem(
          projectDraftKey,
          JSON.stringify(project)
        );
      }
    } catch (error) {
      console.error(
        "Failed to save project draft:",
        error
      );
    }
  }, [
    project,
    projectDraftKey,
  ]);

  const addProject = () => {
    if (!project.name.trim()) {
      return;
    }

    if (profile.projects.length >= 2) {
      return;
    }

    updateProfile("projects", [
      ...profile.projects,
      {
        name: project.name.trim(),
        description:
          project.description.trim(),
        techStack:
          project.techStack.trim(),
      },
    ]);

    /*
     * Clear the unfinished project draft
     * because it has now been added.
     */
    if (projectDraftKey) {
      localStorage.removeItem(
        projectDraftKey
      );
    }

    setProject({
      name: "",
      description: "",
      techStack: "",
    });
  };

  const removeProject = (index) => {
    updateProfile(
      "projects",
      profile.projects.filter(
        (_, projectIndex) =>
          projectIndex !== index
      )
    );
  };

  return (
    <div>
      <StepIntro
        icon={Code2}
        title="What have you built?"
        description="Add up to two projects. Keep it short — you can add more later."
      />

      {/* Existing projects */}

      {profile.projects.length >
        0 && (
        <div className="mt-8 space-y-3">
          {profile.projects.map(
            (item, index) => (
              <div
                key={`${item.name}-${index}`}
                className="flex items-start justify-between rounded-2xl border border-white/10 bg-black p-5"
              >
                <div className="min-w-0 pr-5">
                  <p className="text-sm font-black uppercase">
                    {item.name}
                  </p>

                  {item.description && (
                    <p className="mt-1 text-xs leading-5 text-white/40">
                      {item.description}
                    </p>
                  )}

                  {item.techStack && (
                    <p className="mt-3 text-[9px] font-black uppercase tracking-wider text-[#BDFF00]">
                      {item.techStack}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() =>
                    removeProject(
                      index
                    )
                  }
                  className="shrink-0 text-white/25 transition hover:text-white"
                >
                  <X size={17} />
                </button>
              </div>
            )
          )}
        </div>
      )}

      {/* Add project */}

      {profile.projects.length <
        2 && (
        <div className="mt-8 rounded-2xl border border-white/10 bg-black p-6">
          <p className="text-[10px] font-black uppercase tracking-wider text-[#BDFF00]">
            Project{" "}
            {profile.projects.length +
              1}
          </p>

          <div className="mt-5 space-y-4">
            <Input
              label="Project Name"
              placeholder="e.g. Devly"
              value={project.name}
              onChange={(value) =>
                setProject(
                  (current) => ({
                    ...current,
                    name: value,
                  })
                )
              }
            />

            <div>
              <label className="text-[10px] font-black uppercase tracking-wider text-white/45">
                Short Description
              </label>

              <textarea
                value={
                  project.description
                }
                onChange={(event) =>
                  setProject(
                    (current) => ({
                      ...current,
                      description:
                        event.target
                          .value,
                    })
                  )
                }
                placeholder="What does it do?"
                rows={3}
                maxLength={300}
                className="mt-2 w-full resize-none rounded-xl border border-white/10 bg-zinc-950 p-3 text-sm outline-none placeholder:text-white/20 focus:border-[#BDFF00]/50"
              />

              <p className="mt-1 text-right text-[9px] font-bold text-white/15">
                {
                  project
                    .description
                    .length
                }
                /300
              </p>
            </div>

            <Input
              label="Tech Stack"
              placeholder="React, Node.js, PostgreSQL"
              value={project.techStack}
              onChange={(value) =>
                setProject(
                  (current) => ({
                    ...current,
                    techStack: value,
                  })
                )
              }
            />

            <button
              type="button"
              onClick={addProject}
              disabled={
                !project.name.trim()
              }
              className="flex items-center gap-2 rounded-xl border border-white/10 bg-zinc-900 px-4 py-3 text-[10px] font-black uppercase tracking-wider text-white transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-30"
            >
              <Plus size={14} />
              Add Project
            </button>
          </div>
        </div>
      )}

      {profile.projects.length ===
        2 && (
        <div className="mt-6 rounded-xl border border-[#BDFF00]/20 bg-[#BDFF00]/5 p-4 text-[10px] font-bold uppercase tracking-wider text-[#BDFF00]">
          Maximum of 2 projects added.
        </div>
      )}

      {profile.projects.length ===
        0 && (
        <p className="mt-5 text-center text-[10px] font-bold uppercase tracking-wider text-white/20">
          Projects are optional — you can skip
          this step.
        </p>
      )}
    </div>
  );
}

/* =========================================================
   SHARED — STEP INTRO
========================================================= */

function StepIntro({
  icon: Icon,
  title,
  description,
}) {
  return (
    <div>
      <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#BDFF00]/30 bg-[#BDFF00]/10 text-[#BDFF00]">
        <Icon size={20} />
      </div>

      <h2 className="mt-6 text-2xl font-black italic uppercase tracking-tighter sm:text-3xl">
        {title}
      </h2>

      <p className="mt-2 max-w-xl text-sm leading-6 text-white/40">
        {description}
      </p>
    </div>
  );
}

/* =========================================================
   SHARED — INPUT
========================================================= */

function Input({
  label,
  placeholder,
  value,
  onChange,
  type = "text",
}) {
  return (
    <label className="block">
      <span className="text-[10px] font-black uppercase tracking-wider text-white/45">
        {label}
      </span>

      <input
        type={type}
        value={value}
        onChange={(event) =>
          onChange(
            event.target.value
          )
        }
        placeholder={placeholder}
        className="mt-2 w-full rounded-xl border border-white/10 bg-black px-4 py-3 text-sm font-medium outline-none placeholder:text-white/20 focus:border-[#BDFF00]/50"
      />
    </label>
  );
}

/* =========================================================
   SHARED — SOCIAL INPUT
========================================================= */

function SocialInput({
  icon: Icon,
  label,
  placeholder,
  value,
  onChange,
}) {
  return (
    <label className="block">
      <span className="text-[10px] font-black uppercase tracking-wider text-white/45">
        {label}
      </span>

      <div className="mt-2 flex items-center rounded-xl border border-white/10 bg-black px-3 focus-within:border-[#BDFF00]/50">
        <Icon
          size={15}
          className="shrink-0 text-white/25"
        />

        <input
          value={value}
          onChange={(event) =>
            onChange(
              event.target.value
            )
          }
          placeholder={placeholder}
          className="w-full bg-transparent px-3 py-3 text-sm outline-none placeholder:text-white/20"
        />
      </div>
    </label>
  );
}

/* =========================================================
   SHARED — SELECTABLE CARD
========================================================= */

function SelectableCard({
  label,
  selected,
  onClick,
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex items-center justify-between rounded-2xl border p-4 text-left transition ${
        selected
          ? "border-[#BDFF00] bg-[#BDFF00]/10"
          : "border-white/10 bg-black hover:border-white/25"
      }`}
    >
      <span
        className={`text-xs font-black uppercase tracking-wider ${
          selected
            ? "text-[#BDFF00]"
            : "text-white/60"
        }`}
      >
        {label}
      </span>

      <div
        className={`flex h-5 w-5 items-center justify-center rounded-md border ${
          selected
            ? "border-[#BDFF00] bg-[#BDFF00] text-black"
            : "border-white/15"
        }`}
      >
        {selected && (
          <Check
            size={12}
            strokeWidth={3}
          />
        )}
      </div>
    </button>
  );
}

/* =========================================================
   SHARED — SELECTED COUNT
========================================================= */

function SelectedCount({
  count,
  label,
}) {
  return (
    <p className="mt-8 text-[10px] font-black uppercase tracking-wider text-white/20">
      {count} {label}
    </p>
  );
}

/* =========================================================
   GLOBE ICON
========================================================= */

function Globe({
  size = 20,
  className = "",
}) {
  return (
    <span className={className}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <circle
          cx="12"
          cy="12"
          r="10"
        />

        <line
          x1="2"
          y1="12"
          x2="22"
          y2="12"
        />

        <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
      </svg>
    </span>
  );
}