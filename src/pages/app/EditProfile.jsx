import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  BriefcaseBusiness,
  Check,
  Code2,
  ExternalLink,
  GitBranch,
  Globe,
  Loader2,
  MapPin,
  Save,
  UserRound,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";

import {
  getMyCompleteProfile,
  getLookingForOptions,
  getRoles,
  getTechnologies,
  replaceLookingFor,
  replaceProjects,
  replaceRoles,
  replaceTechnologies,
  saveProfile,
} from "../../services/profile";

import ProfileImageUploader from "../../components/profile/ProfileImageUploader";

/* =========================================================
   EMPTY FORM
========================================================= */

const EMPTY_FORM = {
  name: "",
  username: "",
  age: "",
  collegeCompany: "",
  bio: "",

  locationMode: "nearby",
  city: "",
  radius: 25,

  github: "",
  linkedin: "",
  portfolio: "",
  resume: "",

  roles: [],

  techKnown: [],
  techLearning: [],
  techWant: [],

  lookingFor: [],

  projects: [],

  profileImage: null,
};

/* =========================================================
   MAIN COMPONENT
========================================================= */

export default function EditProfile() {
  const { user, refreshProfile } = useAuth();

  const [form, setForm] = useState(EMPTY_FORM);

  const [roles, setRoles] = useState([]);
  const [technologies, setTechnologies] = useState([]);
  const [lookingForOptions, setLookingForOptions] =
    useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  /* =======================================================
     LOAD PROFILE
  ======================================================= */

  useEffect(() => {
    let mounted = true;

    async function loadProfile() {
      if (!user?.id) {
        return;
      }

      setLoading(true);
      setError("");

      try {
        const [
          completeProfile,
          roleOptions,
          technologyOptions,
          lookingForOptionList,
        ] = await Promise.all([
          getMyCompleteProfile(),
          getRoles(),
          getTechnologies(),
          getLookingForOptions(),
        ]);

        if (!mounted) {
          return;
        }

        setRoles(roleOptions || []);
        setTechnologies(technologyOptions || []);
        setLookingForOptions(
          lookingForOptionList || []
        );

        /*
          IMPORTANT:

          getMyCompleteProfile() returns:

          {
            profile,
            roles,
            technologies,
            lookingFor,
            projects
          }

          Therefore we must read completeProfile.profile
          instead of treating completeProfile itself as profile.
        */

        const profile =
          completeProfile?.profile || {};

        const savedRoles =
          completeProfile?.roles || [];

        const savedTechnologies =
          completeProfile?.technologies || [];

        const savedLookingFor =
          completeProfile?.lookingFor || [];

        const savedProjects =
          completeProfile?.projects || [];

        /* -----------------------------------------------
           TECHNOLOGIES
        ------------------------------------------------ */

        const known = savedTechnologies
          .filter(
            (item) => item.state === "know"
          )
          .map(
            (item) =>
              item.technologies?.name ||
              item.technology?.name ||
              item.name
          )
          .filter(Boolean);

        const learning = savedTechnologies
          .filter(
            (item) => item.state === "learning"
          )
          .map(
            (item) =>
              item.technologies?.name ||
              item.technology?.name ||
              item.name
          )
          .filter(Boolean);

        const want = savedTechnologies
          .filter(
            (item) => item.state === "want"
          )
          .map(
            (item) =>
              item.technologies?.name ||
              item.technology?.name ||
              item.name
          )
          .filter(Boolean);

        /* -----------------------------------------------
           PROJECTS

           Supabase returns:

           project_technologies: [
             {
               technology_id,
               technologies: {
                 id,
                 name
               }
             }
           ]
        ------------------------------------------------ */

        const mappedProjects =
          savedProjects.map((project) => ({
            id: project.id,

            name:
              project.name || "",

            description:
              project.description || "",

            techStack:
              (
                project.project_technologies ||
                []
              )
                .map(
                  (item) =>
                    item.technologies?.name ||
                    item.technology?.name ||
                    item.name
                )
                .filter(Boolean),
          }));

        /* -----------------------------------------------
           PROFILE IMAGE
        ------------------------------------------------ */

        const profileImage =
          profile.profile_image_path
            ? {
                path:
                  profile.profile_image_path,
              }
            : null;

        /* -----------------------------------------------
           SET FORM
        ------------------------------------------------ */

        setForm({
          ...EMPTY_FORM,

          name:
            profile.name || "",

          username:
            profile.username || "",

          age:
            profile.age ?? "",

          collegeCompany:
            profile.college_company ||
            "",

          bio:
            profile.bio || "",

          locationMode:
            profile.location_mode ||
            "nearby",

          city:
            profile.city || "",

          radius:
            profile.radius_km ||
            25,

          github:
            profile.github_url ||
            "",

          linkedin:
            profile.linkedin_url ||
            "",

          portfolio:
            profile.portfolio_url ||
            "",

          resume:
            profile.resume_url ||
            "",

          roles:
            normalizeNames(savedRoles),

          techKnown:
            [...new Set(known)],

          techLearning:
            [...new Set(learning)],

          techWant:
            [...new Set(want)],

          lookingFor:
            normalizeNames(
              savedLookingFor
            ),

          projects:
            mappedProjects,

          profileImage,
        });
      } catch (loadError) {
        console.error(
          "Failed to load edit profile:",
          loadError
        );

        if (mounted) {
          setError(
            loadError?.message ||
              "Couldn't load your profile."
          );
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    loadProfile();

    return () => {
      mounted = false;
    };
  }, [user?.id]);

  /* =======================================================
     VALID TECHNOLOGY NAMES
  ======================================================= */

  const techNames = useMemo(() => {
    return new Set(
      (technologies || [])
        .map((item) => item.name)
        .filter(Boolean)
    );
  }, [technologies]);

  /* =======================================================
     FIELD UPDATE
  ======================================================= */

  function updateField(field, value) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));

    setSuccess("");
    setError("");
  }

  /* =======================================================
     ARRAY TOGGLE
  ======================================================= */

  function toggleArrayItem(field, value) {
    setForm((current) => {
      const currentItems =
        current[field] || [];

      const exists =
        currentItems.includes(value);

      return {
        ...current,

        [field]: exists
          ? currentItems.filter(
              (item) => item !== value
            )
          : [
              ...currentItems,
              value,
            ],
      };
    });

    setSuccess("");
    setError("");
  }

  /* =======================================================
     PROJECT UPDATE
  ======================================================= */

  function updateProject(
    index,
    field,
    value
  ) {
    setForm((current) => ({
      ...current,

      projects:
        current.projects.map(
          (project, projectIndex) =>
            projectIndex === index
              ? {
                  ...project,
                  [field]: value,
                }
              : project
        ),
    }));

    setSuccess("");
    setError("");
  }

  /* =======================================================
     ADD PROJECT
  ======================================================= */

  function addProject() {
    if (form.projects.length >= 2) {
      return;
    }

    setForm((current) => ({
      ...current,

      projects: [
        ...current.projects,

        {
          id: null,
          name: "",
          description: "",
          techStack: [],
        },
      ],
    }));

    setSuccess("");
    setError("");
  }

  /* =======================================================
     REMOVE PROJECT
  ======================================================= */

  function removeProject(index) {
    setForm((current) => ({
      ...current,

      projects:
        current.projects.filter(
          (_, projectIndex) =>
            projectIndex !== index
        ),
    }));

    setSuccess("");
    setError("");
  }

  /* =======================================================
     PROJECT TECHNOLOGY TOGGLE
  ======================================================= */

  function toggleProjectTechnology(
    projectIndex,
    technologyName
  ) {
    setForm((current) => {
      const projects = [
        ...current.projects,
      ];

      const project =
        projects[projectIndex];

      if (!project) {
        return current;
      }

      const currentStack =
        Array.isArray(
          project.techStack
        )
          ? project.techStack
          : [];

      const exists =
        currentStack.includes(
          technologyName
        );

      projects[projectIndex] = {
        ...project,

        techStack: exists
          ? currentStack.filter(
              (item) =>
                item !==
                technologyName
            )
          : [
              ...currentStack,
              technologyName,
            ],
      };

      return {
        ...current,
        projects,
      };
    });

    setSuccess("");
    setError("");
  }

  /* =======================================================
     VALIDATION
  ======================================================= */

  function validate() {
    if (!form.name.trim()) {
      return "Name is required.";
    }

    if (!form.username.trim()) {
      return "Username is required.";
    }

    if (form.username.includes(" ")) {
      return "Username cannot contain spaces.";
    }

    if (form.age !== "") {
      const age = Number(form.age);

      if (
        !Number.isInteger(age) ||
        age < 13 ||
        age > 100
      ) {
        return "Please enter a valid age.";
      }
    }

    if (form.bio.length > 500) {
      return "Bio must be 500 characters or less.";
    }

    if (
      form.locationMode === "city" &&
      !form.city.trim()
    ) {
      return "Enter a city when City Search is selected.";
    }

    if (
      form.locationMode === "nearby" &&
      (
        Number(form.radius) < 5 ||
        Number(form.radius) > 100
      )
    ) {
      return "Discovery radius must be between 5 and 100 KM.";
    }

    if (!form.roles.length) {
      return "Select at least one role.";
    }

    if (!form.lookingFor.length) {
      return "Select at least one thing you're looking for.";
    }

    for (
      let index = 0;
      index < form.projects.length;
      index += 1
    ) {
      const project =
        form.projects[index];

      if (!project.name.trim()) {
        return `Project ${
          index + 1
        } needs a name.`;
      }

      if (
        project.description.length >
        300
      ) {
        return `Project ${
          index + 1
        } description must be 300 characters or less.`;
      }
    }

    return "";
  }

  /* =======================================================
     SAVE
  ======================================================= */

  async function handleSave(event) {
    event.preventDefault();

    if (saving) {
      return;
    }

    const validationError =
      validate();

    if (validationError) {
      setError(validationError);
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      /* -----------------------------------------------
         CLEAN ROLES
      ------------------------------------------------ */

      const databaseRoles =
        form.roles
          .map(
            (role) =>
              ROLE_ALIASES[role] ||
              role
          )
          .filter(
            (role) =>
              role &&
              role !== "Other"
          );

      /* -----------------------------------------------
         CLEAN TECHNOLOGIES
      ------------------------------------------------ */

      const databaseKnown =
        cleanTechnologies(
          form.techKnown,
          techNames
        );

      const databaseLearning =
        cleanTechnologies(
          form.techLearning,
          techNames
        );

      const databaseWant =
        cleanTechnologies(
          form.techWant,
          techNames
        );

      /* -----------------------------------------------
         CLEAN LOOKING FOR
      ------------------------------------------------ */

      const databaseLookingFor =
        form.lookingFor.map(
          (item) =>
            LOOKING_FOR_ALIASES[
              item
            ] || item
        );

      /* -----------------------------------------------
         SAVE PROFILE
      ------------------------------------------------ */

      await saveProfile({
        name:
          form.name.trim(),

        username:
          form.username
            .trim()
            .replace(/^@/, "")
            .toLowerCase(),

        age:
          form.age === ""
            ? null
            : Number(form.age),

        collegeCompany:
          form.collegeCompany.trim(),

        bio:
          form.bio.trim(),

        locationMode:
          form.locationMode,

        city:
          form.locationMode ===
          "city"
            ? form.city.trim()
            : "",

        radius:
          Number(form.radius),

        github:
          form.github.trim(),

        linkedin:
          form.linkedin.trim(),

        portfolio:
          form.portfolio.trim(),

        resume:
          form.resume.trim(),

        profileImagePath:
          form.profileImage?.path ||
          null,

        profileCompleted:
          true,
      });

      /* -----------------------------------------------
         SAVE ROLES
      ------------------------------------------------ */

      await replaceRoles(
        databaseRoles
      );

      /* -----------------------------------------------
         SAVE TECHNOLOGIES
      ------------------------------------------------ */

      await replaceTechnologies({
        known:
          databaseKnown,

        learning:
          databaseLearning,

        want:
          databaseWant,
      });

      /* -----------------------------------------------
         SAVE LOOKING FOR
      ------------------------------------------------ */

      await replaceLookingFor(
        databaseLookingFor
      );

      /* -----------------------------------------------
         SAVE PROJECTS
      ------------------------------------------------ */

      await replaceProjects(
        form.projects.map(
          (project) => ({
            name:
              project.name.trim(),

            description:
              project.description.trim(),

            techStack:
              Array.isArray(
                project.techStack
              )
                ? project.techStack
                : [],
          })
        )
      );

      /* -----------------------------------------------
         REFRESH AUTH PROFILE
      ------------------------------------------------ */

      const refreshed =
        await refreshProfile();

      if (
        !refreshed?.profile_completed
      ) {
        throw new Error(
          "Your profile was saved, but completion could not be confirmed. Please try again."
        );
      }

      setSuccess(
        "Profile updated successfully."
      );

      window.scrollTo({
        top: 0,
        behavior: "smooth",
      });
    } catch (saveError) {
      console.error(
        "Failed to save profile:",
        saveError
      );

      let message =
        saveError?.message ||
        "Something went wrong while saving your profile.";

      const lowerMessage =
        message.toLowerCase();

      if (
        lowerMessage.includes(
          "duplicate"
        ) &&
        lowerMessage.includes(
          "username"
        )
      ) {
        message =
          "That username is already taken. Please choose another one.";
      }

      if (
        lowerMessage.includes(
          "profiles_username_key"
        )
      ) {
        message =
          "That username is already taken. Please choose another one.";
      }

      setError(message);
    } finally {
      setSaving(false);
    }
  }

  /* =======================================================
     LOADING
  ======================================================= */

  if (loading) {
    return <PageLoading />;
  }

  /* =======================================================
     UI
  ======================================================= */

  return (
    <div className="min-h-screen bg-[#0A0A0A] px-4 pb-16 pt-20 text-white sm:px-6 lg:px-10 lg:pt-8">
      {/* Ambient background */}

      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-40 -top-40 h-[500px] w-[500px] rounded-full bg-[#BDFF00]/5 blur-[150px]" />

        <div className="absolute -bottom-40 -right-40 h-[500px] w-[500px] rounded-full bg-white/[0.03] blur-[150px]" />
      </div>

      <main className="relative mx-auto max-w-5xl">
        {/* =================================================
            HEADER
        ================================================= */}

        <div className="mb-8 flex items-center justify-between gap-4 border-b border-white/10 pb-6">
          <div>
            <Link
              to="/app/profile"
              className="mb-4 inline-flex items-center gap-2 text-[9px] font-black uppercase tracking-[0.2em] text-white/30 transition hover:text-[#BDFF00]"
            >
              <ArrowLeft
                size={13}
              />

              Back to profile
            </Link>

            <p className="mb-2 text-[10px] font-black uppercase tracking-[0.25em] text-[#BDFF00]">
              Profile Settings
            </p>

            <h1 className="text-4xl font-black uppercase italic tracking-tight">
              EDIT YOUR PROFILE.
            </h1>

            <p className="mt-2 max-w-2xl text-sm text-white/40">
              Keep your stack, interests,
              projects and goals current.
            </p>
          </div>
        </div>

        {/* =================================================
            STATUS
        ================================================= */}

        {error && (
          <StatusMessage
            type="error"
            message={error}
          />
        )}

        {success && (
          <StatusMessage
            type="success"
            message={success}
          />
        )}

        {/* =================================================
            FORM
        ================================================= */}

        <form
          onSubmit={handleSave}
          className="space-y-6"
        >
          {/* =================================================
              01 IDENTITY
          ================================================= */}

          <Section
            eyebrow="01 / Identity"
            title="Make it yours."
            icon={UserRound}
          >
            <div className="grid gap-8 lg:grid-cols-[220px_1fr]">
              {/* Profile Image */}

              <ProfileImageUploader
                value={
                  form.profileImage
                }
                onChange={(value) =>
                  updateField(
                    "profileImage",
                    value
                  )
                }
                disabled={saving}
              />

              {/* Basic Fields */}

              <div className="grid gap-5 sm:grid-cols-2">
                <Field
                  label="Name"
                  value={form.name}
                  onChange={(value) =>
                    updateField(
                      "name",
                      value
                    )
                  }
                  placeholder="Your name"
                  required
                />

                <Field
                  label="Username"
                  value={form.username}
                  onChange={(value) =>
                    updateField(
                      "username",
                      value
                        .replace(
                          /\s/g,
                          ""
                        )
                        .toLowerCase()
                    )
                  }
                  placeholder="yourhandle"
                  prefix="@"
                  required
                />

                <Field
                  label="Age"
                  type="number"
                  min="13"
                  max="100"
                  value={form.age}
                  onChange={(value) =>
                    updateField(
                      "age",
                      value
                    )
                  }
                  placeholder="21"
                />

                <Field
                  label="College / Company"
                  value={
                    form.collegeCompany
                  }
                  onChange={(value) =>
                    updateField(
                      "collegeCompany",
                      value
                    )
                  }
                  placeholder="Your college or company"
                />

                <div className="sm:col-span-2">
                  <label className="mb-2 block text-[9px] font-black uppercase tracking-[0.2em] text-white/35">
                    Bio
                  </label>

                  <textarea
                    value={form.bio}
                    onChange={(event) =>
                      updateField(
                        "bio",
                        event.target.value.slice(
                          0,
                          500
                        )
                      )
                    }
                    rows={5}
                    placeholder="What are you building, learning or looking for?"
                    className="w-full resize-none rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-sm text-white outline-none transition placeholder:text-white/15 focus:border-[#BDFF00]/50"
                  />

                  <p className="mt-2 text-right text-[9px] text-white/20">
                    {form.bio.length}
                    /500
                  </p>
                </div>
              </div>
            </div>
          </Section>

          {/* =================================================
              02 ROLE
          ================================================= */}

          <Section
            eyebrow="02 / Role"
            title="What do you do?"
            icon={
              BriefcaseBusiness
            }
          >
            <ChoiceGrid
              items={roles.map(
                (role) =>
                  role.name ||
                  role
              )}
              selected={
                form.roles
              }
              onToggle={(item) =>
                toggleArrayItem(
                  "roles",
                  item
                )
              }
            />
          </Section>

          {/* =================================================
              03 TECH STACK
          ================================================= */}

          <Section
            eyebrow="03 / Stack"
            title="Show your stack."
            icon={Code2}
          >
            <div className="space-y-8">
              <TechState
                title="I KNOW"
                description="Technologies you're comfortable using."
                items={
                  technologies
                }
                selected={
                  form.techKnown
                }
                onToggle={(name) =>
                  toggleTechState(
                    "techKnown",
                    name,
                    setForm
                  )
                }
              />

              <TechState
                title="I'M LEARNING"
                description="Technologies you're actively learning."
                items={
                  technologies
                }
                selected={
                  form.techLearning
                }
                onToggle={(name) =>
                  toggleTechState(
                    "techLearning",
                    name,
                    setForm
                  )
                }
              />

              <TechState
                title="I WANT TO LEARN"
                description="Technologies you'd love to explore."
                items={
                  technologies
                }
                selected={
                  form.techWant
                }
                onToggle={(name) =>
                  toggleTechState(
                    "techWant",
                    name,
                    setForm
                  )
                }
              />
            </div>
          </Section>

          {/* =================================================
              04 LOOKING FOR
          ================================================= */}

          <Section
            eyebrow="04 / Looking For"
            title="What brings you here?"
            icon={Globe}
          >
            <ChoiceGrid
              items={lookingForOptions.map(
                (item) =>
                  item.name ||
                  item
              )}
              selected={
                form.lookingFor
              }
              onToggle={(item) =>
                toggleArrayItem(
                  "lookingFor",
                  item
                )
              }
            />
          </Section>

          {/* =================================================
              05 DISCOVERY
          ================================================= */}

          <Section
            eyebrow="05 / Discovery"
            title="Where should we look?"
            icon={MapPin}
          >
            <div className="grid gap-3 sm:grid-cols-3">
              {[
                [
                  "nearby",
                  "Nearby",
                ],
                [
                  "city",
                  "City",
                ],
                [
                  "global",
                  "Global",
                ],
              ].map(
                ([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() =>
                      updateField(
                        "locationMode",
                        value
                      )
                    }
                    className={`rounded-xl border px-4 py-4 text-left transition ${
                      form.locationMode ===
                      value
                        ? "border-[#BDFF00]/60 bg-[#BDFF00]/10"
                        : "border-white/10 bg-white/[0.02] hover:border-white/20"
                    }`}
                  >
                    <p
                      className={`text-xs font-black uppercase italic ${
                        form.locationMode ===
                        value
                          ? "text-[#BDFF00]"
                          : "text-white/70"
                      }`}
                    >
                      {label}
                    </p>
                  </button>
                )
              )}
            </div>

            {/* City */}

            {form.locationMode ===
              "city" && (
              <div className="mt-5 max-w-xl">
                <Field
                  label="City"
                  value={
                    form.city
                  }
                  onChange={(
                    value
                  ) =>
                    updateField(
                      "city",
                      value
                    )
                  }
                  placeholder="e.g. Bhopal"
                  required
                />
              </div>
            )}

            {/* Radius */}

            {form.locationMode ===
              "nearby" && (
              <div className="mt-6 max-w-xl">
                <label className="mb-2 flex items-center justify-between text-[9px] font-black uppercase tracking-[0.2em] text-white/35">
                  <span>
                    Discovery Radius
                  </span>

                  <span className="text-[#BDFF00]">
                    {
                      form.radius
                    }{" "}
                    KM
                  </span>
                </label>

                <input
                  type="range"
                  min="5"
                  max="100"
                  step="5"
                  value={
                    form.radius
                  }
                  onChange={(
                    event
                  ) =>
                    updateField(
                      "radius",
                      Number(
                        event
                          .target
                          .value
                      )
                    )
                  }
                  className="w-full accent-[#BDFF00]"
                />

                <div className="mt-2 flex justify-between text-[8px] uppercase tracking-wider text-white/20">
                  <span>
                    5 KM
                  </span>
                  <span>
                    100 KM
                  </span>
                </div>
              </div>
            )}
          </Section>

          {/* =================================================
              06 LINKS
          ================================================= */}

          <Section
            eyebrow="06 / Links"
            title="Your internet footprint."
            icon={
              ExternalLink
            }
          >
            <div className="grid gap-5 sm:grid-cols-2">
              <Field
                label="GitHub"
                value={
                  form.github
                }
                onChange={(value) =>
                  updateField(
                    "github",
                    value
                  )
                }
                placeholder="https://github.com/..."
              />

              <Field
                label="LinkedIn"
                value={
                  form.linkedin
                }
                onChange={(value) =>
                  updateField(
                    "linkedin",
                    value
                  )
                }
                placeholder="https://linkedin.com/in/..."
              />

              <Field
                label="Portfolio"
                value={
                  form.portfolio
                }
                onChange={(value) =>
                  updateField(
                    "portfolio",
                    value
                  )
                }
                placeholder="https://..."
              />

              <Field
                label="Resume"
                value={
                  form.resume
                }
                onChange={(value) =>
                  updateField(
                    "resume",
                    value
                  )
                }
                placeholder="https://..."
              />
            </div>

            <p className="mt-4 flex items-center gap-2 text-[9px] uppercase tracking-wider text-white/20">
              <GitBranch
                size={12}
              />

              GitHub and LinkedIn
              links are profile
              links, not skill
              verification badges.
            </p>
          </Section>

          {/* =================================================
              07 PROJECTS
          ================================================= */}

          <Section
            eyebrow="07 / Projects"
            title="What are you building?"
            icon={Code2}
          >
            <div className="space-y-5">
              {form.projects.map(
                (
                  project,
                  index
                ) => (
                  <div
                    key={
                      project.id ||
                      `project-${index}`
                    }
                    className="rounded-2xl border border-white/10 bg-black/20 p-5"
                  >
                    {/* Project Header */}

                    <div className="mb-5 flex items-center justify-between">
                      <p className="text-[9px] font-black uppercase tracking-[0.2em] text-[#BDFF00]">
                        Project{" "}
                        {index +
                          1}
                      </p>

                      <button
                        type="button"
                        onClick={() =>
                          removeProject(
                            index
                          )
                        }
                        className="text-[9px] font-black uppercase tracking-wider text-white/25 transition hover:text-red-300"
                      >
                        Remove
                      </button>
                    </div>

                    <div className="grid gap-5">
                      {/* Project Name */}

                      <Field
                        label="Project Name"
                        value={
                          project.name
                        }
                        onChange={(
                          value
                        ) =>
                          updateProject(
                            index,
                            "name",
                            value
                          )
                        }
                        placeholder="What did you build?"
                      />

                      {/* Description */}

                      <div>
                        <label className="mb-2 block text-[9px] font-black uppercase tracking-[0.2em] text-white/35">
                          Short
                          Description
                        </label>

                        <textarea
                          value={
                            project.description
                          }
                          onChange={(
                            event
                          ) =>
                            updateProject(
                              index,
                              "description",
                              event.target.value.slice(
                                0,
                                300
                              )
                            )
                          }
                          rows={3}
                          placeholder="What does it do?"
                          className="w-full resize-none rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-sm text-white outline-none transition placeholder:text-white/15 focus:border-[#BDFF00]/50"
                        />

                        <p className="mt-2 text-right text-[9px] text-white/20">
                          {
                            project
                              .description
                              .length
                          }
                          /300
                        </p>
                      </div>

                      {/* Project Stack */}

                      <div>
                        <p className="mb-3 text-[9px] font-black uppercase tracking-[0.2em] text-white/35">
                          Tech
                          Stack
                        </p>

                        <div className="max-h-52 overflow-y-auto">
                          <div className="flex flex-wrap gap-2">
                            {technologies.map(
                              (
                                technology
                              ) => {
                                const name =
                                  technology.name ||
                                  technology;

                                const active =
                                  (
                                    project.techStack ||
                                    []
                                  ).includes(
                                    name
                                  );

                                return (
                                  <button
                                    key={
                                      name
                                    }
                                    type="button"
                                    onClick={() =>
                                      toggleProjectTechnology(
                                        index,
                                        name
                                      )
                                    }
                                    className={`rounded-lg border px-3 py-2 text-[9px] font-bold uppercase tracking-wider transition ${
                                      active
                                        ? "border-[#BDFF00]/50 bg-[#BDFF00]/10 text-[#BDFF00]"
                                        : "border-white/10 text-white/30 hover:border-white/20 hover:text-white/60"
                                    }`}
                                  >
                                    {
                                      name
                                    }
                                  </button>
                                );
                              }
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )
              )}

              {/* Add Project */}

              {form.projects.length <
                2 && (
                <button
                  type="button"
                  onClick={
                    addProject
                  }
                  className="w-full rounded-xl border border-dashed border-white/10 px-5 py-5 text-[9px] font-black uppercase tracking-[0.2em] text-white/30 transition hover:border-[#BDFF00]/40 hover:text-[#BDFF00]"
                >
                  + Add Project
                </button>
              )}

              {form.projects.length ===
                0 && (
                <p className="text-center text-[9px] uppercase tracking-wider text-white/20">
                  Add up to 2
                  projects to show
                  people what you're
                  building.
                </p>
              )}
            </div>
          </Section>

          {/* =================================================
              SAVE BUTTON
          ================================================= */}

          <div className="sticky bottom-4 z-20 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 rounded-xl bg-[#BDFF00] px-6 py-3.5 text-[10px] font-black uppercase tracking-[0.2em] text-black shadow-[0_0_35px_rgba(189,255,0,0.12)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? (
                <>
                  <Loader2
                    size={15}
                    className="animate-spin"
                  />

                  Saving
                </>
              ) : (
                <>
                  <Save
                    size={15}
                  />

                  Save Changes
                </>
              )}
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}

/* =========================================================
   SECTION
========================================================= */

function Section({
  eyebrow,
  title,
  icon: Icon,
  children,
}) {
  return (
    <section className="rounded-2xl border border-white/10 bg-[#090909] p-5 sm:p-7">
      <div className="mb-7 flex items-start gap-4">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.02] text-[#BDFF00]">
          <Icon size={18} />
        </div>

        <div>
          <p className="text-[9px] font-black uppercase tracking-[0.22em] text-[#BDFF00]">
            {eyebrow}
          </p>

          <h2 className="mt-1 text-2xl font-black uppercase italic">
            {title}
          </h2>
        </div>
      </div>

      {children}
    </section>
  );
}

/* =========================================================
   FIELD
========================================================= */

function Field({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  min,
  max,
  prefix,
  required = false,
}) {
  return (
    <div>
      <label className="mb-2 block text-[9px] font-black uppercase tracking-[0.2em] text-white/35">
        {label}

        {required && (
          <span className="ml-1 text-[#BDFF00]">
            *
          </span>
        )}
      </label>

      <div className="relative">
        {prefix && (
          <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm text-white/20">
            {prefix}
          </span>
        )}

        <input
          type={type}
          min={min}
          max={max}
          value={value ?? ""}
          required={required}
          onChange={(event) =>
            onChange(
              event.target.value
            )
          }
          placeholder={placeholder}
          className={`w-full rounded-xl border border-white/10 bg-black/30 py-3 text-sm text-white outline-none transition placeholder:text-white/15 focus:border-[#BDFF00]/50 ${
            prefix
              ? "pl-8 pr-4"
              : "px-4"
          }`}
        />
      </div>
    </div>
  );
}

/* =========================================================
   CHOICE GRID
========================================================= */

function ChoiceGrid({
  items,
  selected,
  onToggle,
}) {
  if (!items.length) {
    return (
      <p className="text-xs text-white/25">
        No options available.
      </p>
    );
  }

  return (
    <div className="flex flex-wrap gap-2">
      {items.map((item) => {
        const active =
          selected.includes(item);

        return (
          <button
            key={item}
            type="button"
            onClick={() =>
              onToggle(item)
            }
            className={`rounded-xl border px-4 py-3 text-[10px] font-black uppercase tracking-wider transition ${
              active
                ? "border-[#BDFF00]/50 bg-[#BDFF00]/10 text-[#BDFF00]"
                : "border-white/10 bg-white/[0.02] text-white/35 hover:border-white/20 hover:text-white/70"
            }`}
          >
            {item}
          </button>
        );
      })}
    </div>
  );
}

/* =========================================================
   TECHNOLOGY STATE
========================================================= */

function TechState({
  title,
  description,
  items,
  selected,
  onToggle,
}) {
  return (
    <div>
      <div className="mb-3">
        <p className="text-[10px] font-black uppercase tracking-[0.22em] text-[#BDFF00]">
          {title}
        </p>

        <p className="mt-1 text-xs text-white/25">
          {description}
        </p>
      </div>

      <div className="max-h-64 overflow-y-auto pr-1">
        <div className="flex flex-wrap gap-2">
          {items.map(
            (technology) => {
              const name =
                technology.name ||
                technology;

              const active =
                selected.includes(
                  name
                );

              return (
                <button
                  key={name}
                  type="button"
                  onClick={() =>
                    onToggle(name)
                  }
                  className={`rounded-lg border px-3 py-2 text-[9px] font-bold uppercase tracking-wider transition ${
                    active
                      ? "border-[#BDFF00]/50 bg-[#BDFF00]/10 text-[#BDFF00]"
                      : "border-white/10 text-white/30 hover:border-white/20 hover:text-white/60"
                  }`}
                >
                  {name}
                </button>
              );
            }
          )}
        </div>
      </div>
    </div>
  );
}

/* =========================================================
   STATUS MESSAGE
========================================================= */

function StatusMessage({
  type,
  message,
}) {
  const success =
    type === "success";

  return (
    <div
      className={`mb-5 flex items-center gap-3 rounded-xl border px-4 py-3 text-xs ${
        success
          ? "border-[#BDFF00]/20 bg-[#BDFF00]/5 text-[#BDFF00]"
          : "border-red-400/20 bg-red-400/5 text-red-200"
      }`}
    >
      {success ? (
        <Check size={15} />
      ) : (
        <span className="font-black">
          !
        </span>
      )}

      <span>
        {message}
      </span>
    </div>
  );
}

/* =========================================================
   PAGE LOADING
========================================================= */

function PageLoading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0A0A0A] text-white">
      <div className="flex flex-col items-center gap-4">
        <Loader2
          size={28}
          className="animate-spin text-[#BDFF00]"
        />

        <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-white/40">
          Loading profile
        </p>
      </div>
    </div>
  );
}

/* =========================================================
   NORMALIZE NAMES
========================================================= */

function normalizeNames(
  items
) {
  return (items || [])
    .map((item) => {
      if (
        typeof item ===
        "string"
      ) {
        return item;
      }

      return (
        item?.name ||
        item?.role?.name ||
        item?.roles?.name ||
        item?.looking_for?.name ||
        item?.lookingFor?.name ||
        ""
      );
    })
    .filter(Boolean);
}

/* =========================================================
   CLEAN TECHNOLOGIES
========================================================= */

function cleanTechnologies(
  items,
  validNames
) {
  return [
    ...new Set(
      (items || []).filter(
        (item) =>
          validNames.has(item)
      )
    ),
  ];
}

/* =========================================================
   TOGGLE TECHNOLOGY STATE
========================================================= */

function toggleTechState(
  field,
  name,
  setForm
) {
  setForm((current) => {
    const fields = [
      "techKnown",
      "techLearning",
      "techWant",
    ];

    const currentlySelected =
      (
        current[field] || []
      ).includes(name);

    const next = {
      ...current,

      [field]:
        currentlySelected
          ? current[field].filter(
              (item) =>
                item !== name
            )
          : [
              ...current[field],
              name,
            ],
    };

    /*
      One technology can only have
      one state.

      Example:

      React -> KNOW

      If user selects React under
      LEARNING, remove it from KNOW.
    */

    if (!currentlySelected) {
      fields
        .filter(
          (otherField) =>
            otherField !== field
        )
        .forEach(
          (otherField) => {
            next[
              otherField
            ] = (
              next[
                otherField
              ] || []
            ).filter(
              (item) =>
                item !== name
            );
          }
        );
    }

    return next;
  });

  return;
}

/* =========================================================
   ROLE ALIASES
========================================================= */

const ROLE_ALIASES = {
  "AI / ML Engineer":
    "AI Engineer",

  "Co-founder":
    "Co-Founder",

  "Freelance / Work Partner":
    "Freelance Partner",
};

/* =========================================================
   LOOKING-FOR ALIASES
========================================================= */

const LOOKING_FOR_ALIASES = {
  "Co-founder":
    "Co-Founder",

  "Freelance / Work Partner":
    "Freelance Partner",

  "Open to Anything":
    "Anything",
};