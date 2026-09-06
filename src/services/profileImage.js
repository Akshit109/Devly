import { supabase } from "../lib/supabase";

const BUCKET_NAME = "profile-images";

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

const ALLOWED_FILE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

/**
 * Validate a profile image before uploading.
 */
export function validateProfileImage(file) {
  if (!file) {
    throw new Error("Please select an image.");
  }

  if (!(file instanceof File)) {
    throw new Error("Invalid image file.");
  }

  if (!ALLOWED_FILE_TYPES.has(file.type)) {
    throw new Error("Only JPG, PNG, and WebP images are supported.");
  }

  if (file.size <= 0) {
    throw new Error("The selected image is empty.");
  }

  if (file.size > MAX_FILE_SIZE) {
    throw new Error("Profile image must be smaller than 5 MB.");
  }

  return true;
}

/**
 * Create a unique storage path for a user's profile image.
 *
 * Example:
 * user-uuid/profile-uuid.webp
 */
function createProfileImagePath(userId, file) {
  const extensionMap = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
  };

  const extension = extensionMap[file.type];

  return `${userId}/profile-${crypto.randomUUID()}.${extension}`;
}

/**
 * Upload a profile image to Supabase Storage.
 */
export async function uploadProfileImage(file, userId) {
  validateProfileImage(file);

  if (!userId) {
    throw new Error("You must be logged in to upload a profile image.");
  }

  const path = createProfileImagePath(userId, file);

  const { data, error } = await supabase.storage
    .from(BUCKET_NAME)
    .upload(path, file, {
      cacheControl: "31536000",
      contentType: file.type,
      upsert: false,
    });

  if (error) {
    console.error("Supabase profile image upload error:", error);
    throw new Error(
      error.message || "Failed to upload profile image."
    );
  }

  if (!data?.path) {
    throw new Error("Profile image was uploaded but no storage path was returned.");
  }

  const publicUrl = getProfileImageUrl(data.path);

  if (!publicUrl) {
    // Try to clean up the uploaded file if URL generation fails.
    await supabase.storage
      .from(BUCKET_NAME)
      .remove([data.path]);

    throw new Error(
      "Profile image was uploaded, but its URL could not be generated."
    );
  }

  return {
    path: data.path,
    publicUrl,
  };
}

/**
 * Generate the public URL for a stored profile image.
 */
export function getProfileImageUrl(path) {
  if (!path) {
    return null;
  }

  const { data } = supabase.storage
    .from(BUCKET_NAME)
    .getPublicUrl(path);

  return data?.publicUrl || null;
}

/**
 * Delete a profile image from Supabase Storage.
 */
export async function deleteProfileImage(path) {
  if (!path) {
    return true;
  }

  const { error } = await supabase.storage
    .from(BUCKET_NAME)
    .remove([path]);

  if (error) {
    console.error("Supabase profile image delete error:", error);
    throw new Error(
      error.message || "Failed to delete profile image."
    );
  }

  return true;
}

/**
 * Replace an existing profile image with a new one.
 *
 * Upload happens first so the existing image remains available
 * if the new upload fails.
 */
export async function replaceProfileImage(
  file,
  userId,
  previousPath = null
) {
  const uploaded = await uploadProfileImage(file, userId);

  if (previousPath && previousPath !== uploaded.path) {
    try {
      await deleteProfileImage(previousPath);
    } catch (deleteError) {
      // The new image is already uploaded, so don't fail the
      // replacement because cleanup of the old file failed.
      console.warn(
        "New profile image uploaded, but old image cleanup failed:",
        deleteError
      );
    }
  }

  return uploaded;
}

/**
 * Get the currently configured storage bucket name.
 */
export function getProfileImageBucket() {
  return BUCKET_NAME;
}

/**
 * Check whether a file is a supported profile image.
 */
export function isSupportedProfileImage(file) {
  if (!file) {
    return false;
  }

  return (
    ALLOWED_FILE_TYPES.has(file.type) &&
    file.size > 0 &&
    file.size <= MAX_FILE_SIZE
  );
}

export const PROFILE_IMAGE_CONFIG = {
  bucket: BUCKET_NAME,
  maxFileSize: MAX_FILE_SIZE,
  maxFileSizeMB: 5,
  allowedTypes: [...ALLOWED_FILE_TYPES],
};