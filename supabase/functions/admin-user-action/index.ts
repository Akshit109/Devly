import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
    },
  });
}

Deno.serve(async (req) => {
  // --------------------------------------------------
  // CORS PREFLIGHT
  // --------------------------------------------------

  if (req.method === "OPTIONS") {
    return new Response("ok", {
      status: 200,
      headers: corsHeaders,
    });
  }

  // --------------------------------------------------
  // ONLY POST REQUESTS
  // --------------------------------------------------

  if (req.method !== "POST") {
    return json(
      {
        error: "Method not allowed",
      },
      405
    );
  }

  try {
    // --------------------------------------------------
    // SUPABASE CONFIGURATION
    // --------------------------------------------------

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get(
      "SUPABASE_SERVICE_ROLE_KEY"
    );
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");

    if (!supabaseUrl) {
      return json(
        {
          error: "Missing SUPABASE_URL.",
        },
        500
      );
    }

    if (!serviceRoleKey) {
      return json(
        {
          error: "Missing SUPABASE_SERVICE_ROLE_KEY.",
        },
        500
      );
    }

    if (!anonKey) {
      return json(
        {
          error: "Missing SUPABASE_ANON_KEY.",
        },
        500
      );
    }

    // --------------------------------------------------
    // GET LOGGED-IN USER
    // --------------------------------------------------

    const authHeader = req.headers.get("Authorization");

    if (!authHeader) {
      return json(
        {
          error: "Missing authorization header.",
        },
        401
      );
    }

    const userClient = createClient(
      supabaseUrl,
      anonKey,
      {
        global: {
          headers: {
            Authorization: authHeader,
          },
        },
      }
    );

    const {
      data: { user },
      error: authError,
    } = await userClient.auth.getUser();

    if (authError || !user) {
      console.error(
        "Authentication failed:",
        authError
      );

      return json(
        {
          error: "Unauthorized.",
        },
        401
      );
    }

    // --------------------------------------------------
    // SERVICE ROLE CLIENT
    // --------------------------------------------------

    const adminClient = createClient(
      supabaseUrl,
      serviceRoleKey,
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      }
    );

    // --------------------------------------------------
    // VERIFY ADMIN
    // --------------------------------------------------

    const {
      data: adminRecord,
      error: adminError,
    } = await adminClient
      .from("admin_users")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (adminError) {
      console.error(
        "Admin verification failed:",
        adminError
      );

      return json(
        {
          error:
            "Unable to verify admin permissions.",
        },
        500
      );
    }

    if (!adminRecord) {
      return json(
        {
          error: "Admin access required.",
        },
        403
      );
    }

    // --------------------------------------------------
    // READ REQUEST BODY
    // --------------------------------------------------

    let body: Record<string, unknown>;

    try {
      body = await req.json();
    } catch {
      return json(
        {
          error: "Invalid JSON request body.",
        },
        400
      );
    }

    const action =
      typeof body.action === "string"
        ? body.action
        : "";

    const targetUserId =
      typeof body.userId === "string"
        ? body.userId
        : "";

    if (!action) {
      return json(
        {
          error: "Action is required.",
        },
        400
      );
    }

    if (!targetUserId) {
      return json(
        {
          error: "Target user ID is required.",
        },
        400
      );
    }

    // --------------------------------------------------
    // PREVENT ADMIN FROM MODIFYING THEMSELVES
    // --------------------------------------------------

    if (targetUserId === user.id) {
      return json(
        {
          error:
            "Administrators cannot perform this action on themselves.",
        },
        400
      );
    }

    // ==================================================
    // CHANGE PASSWORD
    // ==================================================

    if (action === "change_password") {
      const newPassword =
        typeof body.newPassword === "string"
          ? body.newPassword
          : "";

      if (newPassword.length < 8) {
        return json(
          {
            error:
              "Password must be at least 8 characters long.",
          },
          400
        );
      }

      const {
        data: updatedUser,
        error: passwordError,
      } =
        await adminClient.auth.admin.updateUserById(
          targetUserId,
          {
            password: newPassword,
          }
        );

      if (passwordError) {
        console.error(
          "Password update failed:",
          passwordError
        );

        return json(
          {
            error:
              passwordError.message ||
              "Failed to change password.",
          },
          400
        );
      }

      return json({
        success: true,
        message:
          "Password changed successfully.",
        userId: updatedUser?.user?.id || targetUserId,
      });
    }

    // ==================================================
    // DELETE USER
    // ==================================================

    if (action === "delete_user") {
      // -----------------------------------------------
      // Get profile image path before deleting user
      // -----------------------------------------------

      const {
        data: profile,
        error: profileError,
      } = await adminClient
        .from("profiles")
        .select("profile_image_path")
        .eq("id", targetUserId)
        .maybeSingle();

      if (profileError) {
        console.error(
          "Profile lookup failed:",
          profileError
        );
      }

      // -----------------------------------------------
      // Remove profile image from Storage
      // -----------------------------------------------

      if (profile?.profile_image_path) {
        const {
          error: storageError,
        } = await adminClient.storage
          .from("profile-images")
          .remove([
            profile.profile_image_path,
          ]);

        if (storageError) {
          console.error(
            "Profile image deletion failed:",
            storageError
          );
        }
      }

      // -----------------------------------------------
      // Delete Auth user
      // -----------------------------------------------

      const {
        error: deleteError,
      } =
        await adminClient.auth.admin.deleteUser(
          targetUserId
        );

      if (deleteError) {
        console.error(
          "User deletion failed:",
          deleteError
        );

        return json(
          {
            error:
              deleteError.message ||
              "Failed to delete user.",
          },
          400
        );
      }

      return json({
        success: true,
        message:
          "User account deleted successfully.",
      });
    }

    // ==================================================
    // UNKNOWN ACTION
    // ==================================================

    return json(
      {
        error:
          `Unknown admin action: ${action}`,
      },
      400
    );
  } catch (error) {
    console.error(
      "admin-user-action error:",
      error
    );

    return json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Internal server error.",
      },
      500
    );
  }
});