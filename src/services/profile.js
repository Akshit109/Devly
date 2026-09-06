import { supabase } from "../lib/supabase";

/* =========================================================
   CURRENT USER
========================================================= */

async function getCurrentUserId() {
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error) {
    throw error;
  }

  if (!user) {
    throw new Error("You must be logged in.");
  }

  return user.id;
}

/* =========================================================
   PROFILE
========================================================= */

export async function getMyProfile() {
  const userId = await getCurrentUserId();

  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data;
}

export async function getProfileById(profileId) {
  if (!profileId) {
    throw new Error("Profile ID is required.");
  }

  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", profileId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data;
}

/* =========================================================
   SAVE PROFILE
   Used during onboarding / complete profile creation
========================================================= */

export async function saveProfile(profileData = {}) {
  const userId = await getCurrentUserId();

  const locationMode = profileData.locationMode || "nearby";

  const payload = {
    id: userId,

    username: profileData.username?.trim() || null,

    name: profileData.name?.trim() || "",

    age:
      profileData.age === "" ||
      profileData.age === null ||
      profileData.age === undefined
        ? null
        : Number(profileData.age),

    college_company:
      profileData.collegeCompany?.trim() || null,

    bio: profileData.bio?.trim() || null,

    location_mode: locationMode,

    city:
      locationMode === "city"
        ? profileData.city?.trim() || null
        : null,

    latitude:
      profileData.latitude !== undefined &&
      profileData.latitude !== null &&
      profileData.latitude !== ""
        ? Number(profileData.latitude)
        : null,

    longitude:
      profileData.longitude !== undefined &&
      profileData.longitude !== null &&
      profileData.longitude !== ""
        ? Number(profileData.longitude)
        : null,

    radius_km:
      locationMode === "nearby"
        ? Number(profileData.radius || profileData.radiusKm || 25)
        : null,

    github_url:
      profileData.github?.trim() || null,

    linkedin_url:
      profileData.linkedin?.trim() || null,

    portfolio_url:
      profileData.portfolio?.trim() || null,

    resume_url:
      profileData.resume?.trim() || null,

    profile_image_path:
      profileData.profileImagePath || null,

    github_connected:
      Boolean(profileData.githubConnected),

    linkedin_connected:
      Boolean(profileData.linkedinConnected),

    profile_completed:
      Boolean(profileData.profileCompleted),

    updated_at: new Date().toISOString(),
  };

  const { data, error } = await supabase
    .from("profiles")
    .upsert(payload, {
      onConflict: "id",
    })
    .select()
    .single();

  if (error) {
    throw error;
  }

  return data;
}

/* =========================================================
   UPDATE PROFILE
   Used by Edit Profile
========================================================= */

export async function updateProfile(updates = {}) {
  const userId = await getCurrentUserId();

  const payload = {};

  /* -------------------------
     Basic profile
  ------------------------- */

  if ("username" in updates) {
    payload.username =
      typeof updates.username === "string"
        ? updates.username.trim() || null
        : null;
  }

  if ("name" in updates) {
    payload.name =
      typeof updates.name === "string"
        ? updates.name.trim()
        : updates.name;
  }

  if ("age" in updates) {
    payload.age =
      updates.age === "" ||
      updates.age === null ||
      updates.age === undefined
        ? null
        : Number(updates.age);
  }

  if ("collegeCompany" in updates) {
    payload.college_company =
      typeof updates.collegeCompany === "string"
        ? updates.collegeCompany.trim() || null
        : null;
  }

  if ("bio" in updates) {
    payload.bio =
      typeof updates.bio === "string"
        ? updates.bio.trim() || null
        : null;
  }

  /* -------------------------
     Location
  ------------------------- */

  if ("locationMode" in updates) {
    payload.location_mode =
      updates.locationMode || "nearby";
  }

  if ("city" in updates || "locationMode" in updates) {
    const mode =
      updates.locationMode ||
      payload.location_mode ||
      "nearby";

    payload.city =
      mode === "city"
        ? typeof updates.city === "string"
          ? updates.city.trim() || null
          : null
        : null;
  }

  if ("latitude" in updates) {
    payload.latitude =
      updates.latitude === "" ||
      updates.latitude === null ||
      updates.latitude === undefined
        ? null
        : Number(updates.latitude);
  }

  if ("longitude" in updates) {
    payload.longitude =
      updates.longitude === "" ||
      updates.longitude === null ||
      updates.longitude === undefined
        ? null
        : Number(updates.longitude);
  }

  if ("radius" in updates || "radiusKm" in updates) {
    const radius =
      updates.radius ??
      updates.radiusKm;

    const mode =
      updates.locationMode ||
      payload.location_mode ||
      "nearby";

    payload.radius_km =
      mode === "nearby"
        ? Number(radius || 25)
        : null;
  }

  /* -------------------------
     Social links
  ------------------------- */

  if ("github" in updates) {
    payload.github_url =
      typeof updates.github === "string"
        ? updates.github.trim() || null
        : null;
  }

  if ("linkedin" in updates) {
    payload.linkedin_url =
      typeof updates.linkedin === "string"
        ? updates.linkedin.trim() || null
        : null;
  }

  if ("portfolio" in updates) {
    payload.portfolio_url =
      typeof updates.portfolio === "string"
        ? updates.portfolio.trim() || null
        : null;
  }

  if ("resume" in updates) {
    payload.resume_url =
      typeof updates.resume === "string"
        ? updates.resume.trim() || null
        : null;
  }

  /* -------------------------
     Profile image
  ------------------------- */

  if ("profileImagePath" in updates) {
    payload.profile_image_path =
      updates.profileImagePath || null;
  }

  /* -------------------------
     Connection states
  ------------------------- */

  if ("githubConnected" in updates) {
    payload.github_connected =
      Boolean(updates.githubConnected);
  }

  if ("linkedinConnected" in updates) {
    payload.linkedin_connected =
      Boolean(updates.linkedinConnected);
  }

  /* -------------------------
     Completion
  ------------------------- */

  if ("profileCompleted" in updates) {
    payload.profile_completed =
      Boolean(updates.profileCompleted);
  }

  payload.updated_at = new Date().toISOString();

  const { data, error } = await supabase
    .from("profiles")
    .update(payload)
    .eq("id", userId)
    .select()
    .single();

  if (error) {
    throw error;
  }

  return data;
}

/* =========================================================
   ROLES
========================================================= */

export async function getRoles() {
  const { data, error } = await supabase
    .from("roles")
    .select("id, name")
    .order("name");

  if (error) {
    throw error;
  }

  return data || [];
}

export async function getMyRoles() {
  const userId = await getCurrentUserId();

  const { data, error } = await supabase
    .from("profile_roles")
    .select(`
      role_id,
      roles (
        id,
        name
      )
    `)
    .eq("profile_id", userId);

  if (error) {
    throw error;
  }

  return (data || [])
    .map((item) => item.roles)
    .filter(Boolean);
}

export async function replaceRoles(roleNames = []) {
  const userId = await getCurrentUserId();

  const names = [
    ...new Set(
      (Array.isArray(roleNames) ? roleNames : [])
        .map((name) =>
          typeof name === "string"
            ? name.trim()
            : ""
        )
        .filter(Boolean)
    ),
  ];

  let roles = [];

  if (names.length) {
    const {
      data,
      error: rolesError,
    } = await supabase
      .from("roles")
      .select("id, name")
      .in("name", names);

    if (rolesError) {
      throw rolesError;
    }

    roles = data || [];
  }

  /* Delete current roles first */

  const { error: deleteError } = await supabase
    .from("profile_roles")
    .delete()
    .eq("profile_id", userId);

  if (deleteError) {
    throw deleteError;
  }

  if (!roles.length) {
    return [];
  }

  const rows = roles.map((role) => ({
    profile_id: userId,
    role_id: role.id,
  }));

  const {
    data,
    error,
  } = await supabase
    .from("profile_roles")
    .insert(rows)
    .select();

  if (error) {
    throw error;
  }

  return data || [];
}

/* =========================================================
   TECHNOLOGIES
========================================================= */

export async function getTechnologies() {
  const { data, error } = await supabase
    .from("technologies")
    .select(`
      id,
      name,
      category_id,
      tech_categories (
        id,
        name,
        sort_order
      )
    `)
    .order("name");

  if (error) {
    throw error;
  }

  return data || [];
}

export async function getMyTechnologies() {
  const userId = await getCurrentUserId();

  const { data, error } = await supabase
    .from("profile_technologies")
    .select(`
      technology_id,
      state,
      technologies (
        id,
        name,
        category_id
      )
    `)
    .eq("profile_id", userId);

  if (error) {
    throw error;
  }

  return data || [];
}

export async function replaceTechnologies({
  known = [],
  learning = [],
  want = [],
} = {}) {
  const userId = await getCurrentUserId();

  const normaliseNames = (items) => [
    ...new Set(
      (Array.isArray(items) ? items : [])
        .map((item) =>
          typeof item === "string"
            ? item.trim()
            : ""
        )
        .filter(Boolean)
    ),
  ];

  const knownNames = normaliseNames(known);
  const learningNames = normaliseNames(learning);
  const wantNames = normaliseNames(want);

  const selectedNames = [
    ...knownNames,
    ...learningNames,
    ...wantNames,
  ];

  const uniqueNames = [
    ...new Set(selectedNames),
  ];

  let technologies = [];

  if (uniqueNames.length) {
    const {
      data,
      error: techError,
    } = await supabase
      .from("technologies")
      .select("id, name")
      .in("name", uniqueNames);

    if (techError) {
      throw techError;
    }

    technologies = data || [];
  }

  const technologyMap = new Map(
    technologies.map((tech) => [
      tech.name,
      tech.id,
    ])
  );

  const rows = [];
  const usedTechnologyIds = new Set();

  /*
    Because profile_technologies has:

      primary key(profile_id, technology_id)

    a technology can only have one state.

    Priority:
      know > learning > want
  */

  const addRows = (names, state) => {
    names.forEach((name) => {
      const technologyId =
        technologyMap.get(name);

      if (!technologyId) {
        return;
      }

      if (
        usedTechnologyIds.has(
          technologyId
        )
      ) {
        return;
      }

      usedTechnologyIds.add(
        technologyId
      );

      rows.push({
        profile_id: userId,
        technology_id: technologyId,
        state,
      });
    });
  };

  addRows(knownNames, "know");
  addRows(learningNames, "learning");
  addRows(wantNames, "want");

  /* Delete previous selections */

  const {
    error: deleteError,
  } = await supabase
    .from("profile_technologies")
    .delete()
    .eq("profile_id", userId);

  if (deleteError) {
    throw deleteError;
  }

  if (!rows.length) {
    return [];
  }

  const {
    data,
    error,
  } = await supabase
    .from("profile_technologies")
    .insert(rows)
    .select();

  if (error) {
    throw error;
  }

  return data || [];
}

/* =========================================================
   LOOKING FOR
========================================================= */

export async function getLookingForOptions() {
  const { data, error } = await supabase
    .from("looking_for")
    .select("id, name")
    .order("name");

  if (error) {
    throw error;
  }

  return data || [];
}

export async function getMyLookingFor() {
  const userId = await getCurrentUserId();

  const { data, error } = await supabase
    .from("profile_looking_for")
    .select(`
      looking_for_id,
      looking_for (
        id,
        name
      )
    `)
    .eq("profile_id", userId);

  if (error) {
    throw error;
  }

  return (data || [])
    .map((item) => item.looking_for)
    .filter(Boolean);
}

export async function replaceLookingFor(
  names = []
) {
  const userId = await getCurrentUserId();

  const uniqueNames = [
    ...new Set(
      (Array.isArray(names) ? names : [])
        .map((name) =>
          typeof name === "string"
            ? name.trim()
            : ""
        )
        .filter(Boolean)
    ),
  ];

  let options = [];

  if (uniqueNames.length) {
    const {
      data,
      error: optionsError,
    } = await supabase
      .from("looking_for")
      .select("id, name")
      .in("name", uniqueNames);

    if (optionsError) {
      throw optionsError;
    }

    options = data || [];
  }

  /* Delete existing */

  const {
    error: deleteError,
  } = await supabase
    .from("profile_looking_for")
    .delete()
    .eq("profile_id", userId);

  if (deleteError) {
    throw deleteError;
  }

  if (!options.length) {
    return [];
  }

  const rows = options.map((item) => ({
    profile_id: userId,
    looking_for_id: item.id,
  }));

  const {
    data,
    error,
  } = await supabase
    .from("profile_looking_for")
    .insert(rows)
    .select();

  if (error) {
    throw error;
  }

  return data || [];
}

/* =========================================================
   PROJECTS
========================================================= */

export async function getMyProjects() {
  const userId = await getCurrentUserId();

  const { data, error } = await supabase
    .from("projects")
    .select(`
      id,
      name,
      description,
      sort_order,
      project_technologies (
        technology_id,
        technologies (
          id,
          name
        )
      )
    `)
    .eq("profile_id", userId)
    .order("sort_order");

  if (error) {
    throw error;
  }

  return data || [];
}

/* =========================================================
   REPLACE PROJECTS
========================================================= */

export async function replaceProjects(
  projects = []
) {
  const userId = await getCurrentUserId();

  const safeProjects = (
    Array.isArray(projects)
      ? projects
      : []
  )
    .filter(
      (project) =>
        project &&
        typeof project.name === "string" &&
        project.name.trim()
    )
    .slice(0, 2);

  /*
    Delete existing projects.

    project_technologies will be removed
    automatically through ON DELETE CASCADE.
  */

  const {
    error: deleteError,
  } = await supabase
    .from("projects")
    .delete()
    .eq("profile_id", userId);

  if (deleteError) {
    throw deleteError;
  }

  if (!safeProjects.length) {
    return [];
  }

  /* -------------------------
     Prepare project rows
  ------------------------- */

  const projectRows = safeProjects.map(
    (project, index) => ({
      profile_id: userId,

      name: project.name.trim(),

      description:
        typeof project.description === "string"
          ? project.description.trim() || null
          : null,

      sort_order: index,
    })
  );

  const {
    data: insertedProjects,
    error: projectError,
  } = await supabase
    .from("projects")
    .insert(projectRows)
    .select();

  if (projectError) {
    throw projectError;
  }

  if (!insertedProjects?.length) {
    return [];
  }

  /* -------------------------
     Collect technology names
  ------------------------- */

  const getProjectTechNames = (
    project
  ) => {
    if (
      Array.isArray(project.techStack)
    ) {
      return project.techStack
        .map((item) =>
          typeof item === "string"
            ? item.trim()
            : ""
        )
        .filter(Boolean);
    }

    if (
      typeof project.techStack ===
      "string"
    ) {
      return project.techStack
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);
    }

    return [];
  };

  const allTechnologyNames = [
    ...new Set(
      safeProjects.flatMap(
        getProjectTechNames
      )
    ),
  ];

  if (!allTechnologyNames.length) {
    return insertedProjects;
  }

  /* -------------------------
     Fetch technology IDs
  ------------------------- */

  const {
    data: technologies,
    error: techError,
  } = await supabase
    .from("technologies")
    .select("id, name")
    .in(
      "name",
      allTechnologyNames
    );

  if (techError) {
    throw techError;
  }

  const technologyMap = new Map(
    (technologies || []).map(
      (technology) => [
        technology.name,
        technology.id,
      ]
    )
  );

  /* -------------------------
     Create relationships
  ------------------------- */

  const relationRows = [];

  insertedProjects.forEach(
    (insertedProject, index) => {
      const originalProject =
        safeProjects[index];

      if (!originalProject) {
        return;
      }

      const techNames =
        getProjectTechNames(
          originalProject
        );

      const uniqueTechNames = [
        ...new Set(techNames),
      ];

      uniqueTechNames.forEach(
        (name) => {
          const technologyId =
            technologyMap.get(name);

          if (!technologyId) {
            return;
          }

          relationRows.push({
            project_id:
              insertedProject.id,

            technology_id:
              technologyId,
          });
        }
      );
    }
  );

  if (relationRows.length) {
    const {
      error: relationError,
    } = await supabase
      .from("project_technologies")
      .insert(relationRows);

    if (relationError) {
      throw relationError;
    }
  }

  return insertedProjects || [];
}

/* =========================================================
   COMPLETE PROFILE
========================================================= */

export async function getMyCompleteProfile() {
  const userId = await getCurrentUserId();

  const [
    profileResult,
    rolesResult,
    technologiesResult,
    lookingForResult,
    projectsResult,
  ] = await Promise.all([
    /* -------------------------
       Profile
    ------------------------- */

    supabase
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .maybeSingle(),

    /* -------------------------
       Roles
    ------------------------- */

    supabase
      .from("profile_roles")
      .select(`
        role_id,
        roles (
          id,
          name
        )
      `)
      .eq("profile_id", userId),

    /* -------------------------
       Technologies
    ------------------------- */

    supabase
      .from("profile_technologies")
      .select(`
        technology_id,
        state,
        technologies (
          id,
          name,
          category_id
        )
      `)
      .eq("profile_id", userId),

    /* -------------------------
       Looking For
    ------------------------- */

    supabase
      .from("profile_looking_for")
      .select(`
        looking_for_id,
        looking_for (
          id,
          name
        )
      `)
      .eq("profile_id", userId),

    /* -------------------------
       Projects
    ------------------------- */

    supabase
      .from("projects")
      .select(`
        id,
        name,
        description,
        sort_order,
        project_technologies (
          technology_id,
          technologies (
            id,
            name
          )
        )
      `)
      .eq("profile_id", userId)
      .order("sort_order"),
  ]);

  /* -------------------------
     Error handling
  ------------------------- */

  if (profileResult.error) {
    throw profileResult.error;
  }

  if (rolesResult.error) {
    throw rolesResult.error;
  }

  if (technologiesResult.error) {
    throw technologiesResult.error;
  }

  if (lookingForResult.error) {
    throw lookingForResult.error;
  }

  if (projectsResult.error) {
    throw projectsResult.error;
  }

  /* -------------------------
     Return normalized object
  ------------------------- */

  return {
    profile:
      profileResult.data || null,

    roles: (rolesResult.data || [])
      .map((item) => item.roles)
      .filter(Boolean),

    technologies:
      technologiesResult.data || [],

    lookingFor:
      (lookingForResult.data || [])
        .map(
          (item) =>
            item.looking_for
        )
        .filter(Boolean),

    projects:
      projectsResult.data || [],
  };
}