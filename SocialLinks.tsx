import { branding } from "@/lib/branding";

/**
 * Mostra l'elenco dei link social configurati nel branding.
 * Se non sono presenti social, non renderizza nulla.
 */
export function SocialLinks({
  variant = "default",
}: {
  variant?: "default" | "compact" | "footer";
}) {
  if (!branding.socials || branding.socials.length === 0) return null;

  if (variant === "compact") {
    return (
      <div className="flex flex-wrap items-center gap-2">
        {branding.socials.map((s) => (
          <a
            key={s.label}
            href={s.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={s.label}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-emerald-200 bg-white text-base text-slate-700 transition hover:border-emerald-500 hover:text-emerald-700"
          >
            {s.icon}
          </a>
        ))}
      </div>
    );
  }

  if (variant === "footer") {
    return (
      <div className="flex flex-wrap items-center gap-2">
        {branding.socials.map((s) => (
          <a
            key={s.label}
            href={s.href}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-3 py-1 text-xs text-slate-600 transition hover:border-emerald-400 hover:text-emerald-700"
          >
            <span>{s.icon}</span>
            <span>{s.label}</span>
          </a>
        ))}
      </div>
    );
  }

  return (
    <div className="flex flex-wrap gap-2">
      {branding.socials.map((s) => (
        <a
          key={s.label}
          href={s.href}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-xl border border-emerald-300 bg-white/90 px-3.5 py-2 text-xs font-semibold text-emerald-900 shadow-sm transition hover:-translate-y-0.5 hover:bg-emerald-50"
        >
          <span className="text-base">{s.icon}</span>
          <span>{s.label}</span>
        </a>
      ))}
    </div>
  );
}
