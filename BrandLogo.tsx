import { branding } from "@/lib/branding";

export function BrandLogo({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
  const dims =
    size === "lg" ? "h-14 w-14 text-3xl rounded-2xl" : size === "sm" ? "h-8 w-8 text-base rounded-lg" : "h-10 w-10 text-xl rounded-2xl";

  if (branding.logo.type === "url") {
    return (
      <img
        src={branding.logo.value}
        alt={branding.logo.alt}
        className={`${dims} object-contain`}
      />
    );
  }

  return (
    <span
      className={`grid ${dims} place-items-center bg-emerald-600 text-white shadow-sm`}
      aria-hidden
    >
      {branding.logo.value}
    </span>
  );
}
