import { useEffect, useRef, useState } from "react";
import Cropper from "react-easy-crop";
import {
  Camera,
  Check,
  Image as ImageIcon,
  Loader2,
  Minus,
  Plus,
  Trash2,
  Upload,
  X,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import {
  deleteProfileImage,
  getProfileImageUrl,
  uploadProfileImage,
} from "../../services/profileImage";

/**
 * Create a cropped WebP file from the selected image.
 */
async function createCroppedImage(imageSrc, cropPixels) {
  const image = await new Promise((resolve, reject) => {
    const img = new Image();

    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Couldn't load the selected image."));

    img.src = imageSrc;
  });

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");

  if (!ctx) {
    throw new Error("Your browser doesn't support image cropping.");
  }

  const maxSize = 1000;

  let outputWidth = cropPixels.width;
  let outputHeight = cropPixels.height;

  if (outputWidth > maxSize || outputHeight > maxSize) {
    const scale = Math.min(
      maxSize / outputWidth,
      maxSize / outputHeight
    );

    outputWidth = Math.round(outputWidth * scale);
    outputHeight = Math.round(outputHeight * scale);
  }

  canvas.width = outputWidth;
  canvas.height = outputHeight;

  ctx.drawImage(
    image,
    cropPixels.x,
    cropPixels.y,
    cropPixels.width,
    cropPixels.height,
    0,
    0,
    outputWidth,
    outputHeight
  );

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("Couldn't create the cropped image."));
          return;
        }

        const file = new File(
          [blob],
          `profile-${crypto.randomUUID()}.webp`,
          {
            type: "image/webp",
            lastModified: Date.now(),
          }
        );

        resolve(file);
      },
      "image/webp",
      0.88
    );
  });
}

export default function ProfileImageUploader({
  value,
  onChange,
  disabled = false,
}) {
  const { user } = useAuth();
  const inputRef = useRef(null);

  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  const [selectedImage, setSelectedImage] = useState(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [cropPixels, setCropPixels] = useState(null);

  const previewUrl =
    value?.previewUrl ||
    value?.publicUrl ||
    getProfileImageUrl(value?.path);

  /**
   * Clean up object URLs.
   */
  useEffect(() => {
    return () => {
      if (selectedImage) {
        URL.revokeObjectURL(selectedImage);
      }

      if (value?.previewUrl) {
        URL.revokeObjectURL(value.previewUrl);
      }
    };
  }, [selectedImage]);

  function openFilePicker() {
    if (disabled || uploading) return;

    setError("");
    inputRef.current?.click();
  }

  function handleFileChange(event) {
    const file = event.target.files?.[0];

    // Allow selecting the same file again.
    event.target.value = "";

    if (!file || !user?.id) return;

    setError("");

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      setError("Only JPG, PNG, and WebP images are supported.");
      return;
    }

    if (file.size <= 0) {
      setError("The selected image is empty.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Profile image must be smaller than 5 MB.");
      return;
    }

    const imageUrl = URL.createObjectURL(file);

    setSelectedImage(imageUrl);
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setCropPixels(null);
  }

  function handleCropComplete(_, pixels) {
    setCropPixels(pixels);
  }

  function closeCropper() {
    if (uploading) return;

    if (selectedImage) {
      URL.revokeObjectURL(selectedImage);
    }

    setSelectedImage(null);
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setCropPixels(null);
  }

  async function handleCropAndUpload() {
    if (!selectedImage || !cropPixels || !user?.id) {
      setError("Please select and position your image first.");
      return;
    }

    setError("");
    setUploading(true);

    try {
      const croppedFile = await createCroppedImage(
        selectedImage,
        cropPixels
      );

      const previousPath = value?.path || null;

      const uploaded = await uploadProfileImage(
        croppedFile,
        user.id
      );

      /*
       * The old image is removed only after the new image
       * has successfully uploaded.
       */
      if (
        previousPath &&
        previousPath !== uploaded.path
      ) {
        try {
          await deleteProfileImage(previousPath);
        } catch (deleteError) {
          console.warn(
            "New profile image uploaded, but old image cleanup failed:",
            deleteError
          );
        }
      }

      onChange({
        path: uploaded.path,
        publicUrl: uploaded.publicUrl,
        previewUrl: uploaded.publicUrl,
      });

      closeCropper();
    } catch (uploadError) {
      console.error(
        "Profile image crop/upload failed:",
        uploadError
      );

      setError(
        uploadError?.message ||
          "Couldn't process or upload that image."
      );
    } finally {
      setUploading(false);
    }
  }

  async function handleRemove() {
    if (uploading) return;

    setError("");

    const oldPath = value?.path;

    try {
      if (oldPath) {
        await deleteProfileImage(oldPath);
      }

      if (value?.previewUrl) {
        URL.revokeObjectURL(value.previewUrl);
      }

      onChange(null);
    } catch (removeError) {
      console.error(
        "Profile image removal failed:",
        removeError
      );

      setError(
        removeError?.message ||
          "Couldn't remove the image."
      );
    }
  }

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleFileChange}
        className="hidden"
        disabled={disabled || uploading}
      />

      <div className="flex flex-col items-center">
        {/* Preview */}
        <button
          type="button"
          disabled={disabled || uploading}
          onClick={openFilePicker}
          className="group relative h-36 w-36 overflow-hidden rounded-3xl border border-white/10 bg-white/[0.03] transition hover:border-[#BDFF00]/50 disabled:cursor-not-allowed disabled:opacity-60"
          aria-label={
            previewUrl
              ? "Change profile photo"
              : "Upload profile photo"
          }
        >
          {previewUrl ? (
            <img
              src={previewUrl}
              alt="Profile preview"
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-white/30">
              <ImageIcon size={30} />

              <span className="text-[9px] font-black uppercase tracking-[0.18em]">
                Add photo
              </span>
            </div>
          )}

          <div className="absolute inset-0 flex items-center justify-center bg-black/60 opacity-0 transition group-hover:opacity-100">
            {uploading ? (
              <Loader2
                size={24}
                className="animate-spin text-[#BDFF00]"
              />
            ) : (
              <Camera
                size={24}
                className="text-[#BDFF00]"
              />
            )}
          </div>

          <span className="absolute bottom-2 right-2 flex h-8 w-8 items-center justify-center rounded-full bg-[#BDFF00] text-black shadow-lg">
            {uploading ? (
              <Loader2
                size={15}
                className="animate-spin"
              />
            ) : (
              <Upload size={15} />
            )}
          </span>
        </button>

        {/* Buttons */}
        <div className="mt-4 flex items-center gap-2">
          <button
            type="button"
            disabled={disabled || uploading}
            onClick={openFilePicker}
            className="rounded-lg border border-white/10 px-3 py-2 text-[9px] font-black uppercase tracking-wider text-white/50 transition hover:border-[#BDFF00]/30 hover:text-[#BDFF00] disabled:opacity-40"
          >
            {previewUrl ? "Change" : "Upload"}
          </button>

          {previewUrl && (
            <button
              type="button"
              disabled={disabled || uploading}
              onClick={handleRemove}
              className="flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-2 text-[9px] font-black uppercase tracking-wider text-white/40 transition hover:border-red-400/30 hover:text-red-300 disabled:opacity-40"
            >
              <Trash2 size={12} />
              Remove
            </button>
          )}
        </div>

        <p className="mt-3 text-center text-[9px] font-medium uppercase tracking-wider text-white/20">
          JPG, PNG or WebP · Max 5 MB · Square crop
        </p>

        {error && (
          <div className="mt-3 flex items-center gap-2 rounded-lg border border-red-400/20 bg-red-400/5 px-3 py-2 text-[10px] text-red-200">
            <X size={12} />
            {error}
          </div>
        )}
      </div>

      {/* Crop Modal */}
      {selectedImage && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-4 backdrop-blur-md">
          <div className="w-full max-w-2xl overflow-hidden rounded-3xl border border-white/10 bg-[#090909] shadow-2xl">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#BDFF00]">
                  Profile Photo
                </p>

                <h3 className="mt-1 text-lg font-black italic uppercase tracking-tight text-white">
                  Crop Your Image
                </h3>
              </div>

              <button
                type="button"
                onClick={closeCropper}
                disabled={uploading}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 text-white/40 transition hover:border-white/30 hover:text-white disabled:opacity-40"
              >
                <X size={17} />
              </button>
            </div>

            {/* Crop area */}
            <div className="relative h-[55vh] min-h-[320px] max-h-[600px] w-full bg-black">
              <Cropper
                image={selectedImage}
                crop={crop}
                zoom={zoom}
                aspect={1}
                cropShape="rect"
                showGrid={true}
                onCropChange={setCrop}
                onZoomChange={setZoom}
                onCropComplete={handleCropComplete}
                objectFit="contain"
                style={{
                  containerStyle: {
                    background: "#000",
                  },
                  cropAreaStyle: {
                    border: "2px solid #BDFF00",
                    boxShadow:
                      "0 0 0 9999px rgba(0, 0, 0, 0.65)",
                  },
                }}
              />
            </div>

            {/* Controls */}
            <div className="border-t border-white/10 px-5 py-5">
              <div className="mx-auto flex max-w-md items-center gap-3">
                <Minus
                  size={15}
                  className="shrink-0 text-white/30"
                />

                <input
                  type="range"
                  min={1}
                  max={3}
                  step={0.01}
                  value={zoom}
                  onChange={(event) =>
                    setZoom(Number(event.target.value))
                  }
                  className="w-full accent-[#BDFF00]"
                  aria-label="Zoom"
                />

                <Plus
                  size={15}
                  className="shrink-0 text-white/30"
                />
              </div>

              <p className="mt-2 text-center text-[9px] font-bold uppercase tracking-[0.15em] text-white/25">
                Drag to reposition · Scroll or use slider to zoom
              </p>

              {/* Actions */}
              <div className="mt-5 flex gap-3">
                <button
                  type="button"
                  disabled={uploading}
                  onClick={closeCropper}
                  className="flex-1 rounded-xl border border-white/10 px-4 py-3 text-[10px] font-black uppercase tracking-[0.15em] text-white/50 transition hover:border-white/20 hover:text-white disabled:opacity-40"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  disabled={uploading || !cropPixels}
                  onClick={handleCropAndUpload}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#BDFF00] px-4 py-3 text-[10px] font-black uppercase tracking-[0.15em] text-black transition hover:bg-[#d1ff45] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {uploading ? (
                    <>
                      <Loader2
                        size={14}
                        className="animate-spin"
                      />
                      Uploading
                    </>
                  ) : (
                    <>
                      <Check size={14} />
                      Crop & Upload
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}