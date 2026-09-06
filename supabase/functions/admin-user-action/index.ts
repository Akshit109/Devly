import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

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
  if (req.method === "OPTIONS") {
    return new Response("ok", {
      headers: corsHeaders,
    });
  }

  if (req.method !== "POST") {
    return json(
      {
        error: "Method not allowed",
      },
      405
    );
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!supabaseUrl || !serviceRoleKey) {
      throw new Error("Missing Supabase server configuration");
    }

    const authHeader = req.headers.get("Authorization");

    if (!authHeader) {
      return json(
        {
          error: "Missing authorization",
        },
        401
      );
    }

    const userClient = createClient(
      supabaseUrl,
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      {
        global: {
          headers: {
            Authorization: authHeader,
          },
        },
      }
    );

    const {
      data: { user: adminUser },
      error: authError,
    } = await userClient.auth.getUser();

    if (authError || !adminUser) {
      return json(
        {
          error: "Unauthorized",
        },
        401
      );
    }

    const adminClient = createClient(
      supabaseUrl,
      serviceRoleKey
    );

    const { data: adminRecord, error: adminError } =
      await adminClient
        .from("admin_users")
        .select("user_id")
        .eq("user_id", adminUser.id)
        .maybeSingle();

    if (adminError || !adminRecord) {
      return json(
        {
          error: "Admin access required",
        },
        403
      );
    }

    const body = await req.json();

    const action = body?.action;
    const targetUserId = body?.userId;

    if (!targetUserId) {
      return json(
        {
          error: "Target user ID is required",
        },
        400
      );
    }

    if (targetUserId === adminUser.id) {
      return json(
        {
          error: "Administrators cannot perform this action on themselves",
        },
        400
      );
    }

    /*
     * CHANGE PASSWORD
     */

    if (action === "change_password") {
      const newPassword = body?.newPassword;

      if (
        typeof newPassword !== "string" ||
        newPassword.length < 8
      ) {
        return json(
          {
            error: "Password must be at least 8 characters long",
          },
          400
        );
      }

      const { error } = await adminClient.auth.admin.updateUserById(
        targetUserId,
        {
          password: newPassword,
        }
      );

      if (error) {
        return json(
          {
            error: error.message,
          },
          400
        );
      }

      return json({
        success: true,
        message: "Password changed successfully",
      });
    }

    /*
     * DELETE ACCOUNT
     */

    if (action === "delete_user") {
      const { data: profile } = await adminClient
        .from("profiles")
        .select("profile_image_path")
        .eq("id", targetUserId)
        .maybeSingle();

      /*
       * Remove profile image from Storage.
       */

      if (profile?.profile_image_path) {
        await adminClient.storage
          .from("profile-images")
          .remove([profile.profile_image_path]);
      }

      /*
       * Deleting auth.users should cascade into the application's
       * user-owned records where foreign keys are configured
       * with ON DELETE CASCADE.
       */

      const { error: deleteError } =
        await adminClient.auth.admin.deleteUser(
          targetUserId
        );

      if (deleteError) {
        return json(
          {
            error: deleteError.message,
          },
          400
        );
      }

      return json({
        success: true,
        message: "User account deleted successfully",
      });
    }

    return json(
      {
        error: "Unknown admin action",
      },
      400
    );
  } catch (error) {
    console.error(error);

    return json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Internal server error",
      },
      500
    );
  }
});