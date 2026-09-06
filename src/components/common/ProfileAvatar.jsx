import { useState } from "react";
import { UserRound } from "lucide-react";

import { getProfileImageUrl } from "../../services/profileImage";

const SIZE_CLASSES = {
  xs: "h-8 w-8",
  sm: "h-10 w-10",
  md: "h-14 w-14",
  lg: "h-24 w-24",
  xl: "h-32 w-32",
  "2xl": "h-40 w-40",
};

const ICON_SIZES = {
  xs: 14,
  sm: 16,
  md: 20,
  lg: 28,
  xl: 34,
  "2xl": 42,
};

export default function ProfileAvatar({
  path,
  publicUrl,
  name = "",
  size = "md",
  className = "",
  rounded = "full",
  alt,
}) {
  const [imageError, setImageError] = useState(false);

  const imageUrl =
    publicUrl ||
    getProfileImageUrl(path);

  const sizeClass =
    SIZE_CLASSES[size] || SIZE_CLASSES.md;

  const iconSize =
    ICON_SIZES[size] || ICON_SIZES.md;

  const roundedClass =
    rounded === "square"
      ? "rounded-none"
      : rounded === "soft"
      ? "rounded-2xl"
      : rounded === "xl"
      ? "rounded-3xl"
      : "rounded-full";

  const showImage = Boolean(imageUrl) && !imageError;

  return (
    <div
      className={[
        "relative shrink-0 overflow-hidden border border-white/10 bg-white/[0.04]",
        sizeClass,
        roundedClass,
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {showImage ? (
        <img
          src={imageUrl}
          alt={alt || `${name || "User"} profile`}
          className="h-full w-full object-cover"
          loading="lazy"
          onError={() => setImageError(true)}
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center text-white/25">
          <UserRound size={iconSize} strokeWidth={1.5} />
        </div>
      )}
    </div>
  );
}