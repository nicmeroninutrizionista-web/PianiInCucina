import { BrandLogo } from "@/components/BrandLogo";
import { branding } from "@/lib/branding";
import { checkAccess } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function RootPage() {
  const ok = await checkAccess();
  if (!ok) {
    redirect("/access");
  }
  return (
    <main className="mx-auto max-w-2xl px-6 py-16 text-center space-y-5">
      <div className="flex flex-col items-center gap-3">
        <BrandLogo size="lg" />
        <h1 className="text-2xl font-black tracking-tight">
          {`${branding.firstName} ${branding.lastName}`}
        </h1>
        <p className="text-sm text-slate-600">{branding.title}</p>
        <p className="text-xs text-slate-400">Iscritto all&apos;Ordine dei Biologi della Lombardia (AA_100882)</p>
      </div>
      <div className="card p-6 space-y-3">
        <h2 className="text-lg font-bold">Servizio attivo per i pazienti</h2>
        <p className="text-sm text-slate-600">{branding.tagline}</p>
        <a
          href="/home"
          className="inline-block rounded-xl bg-emerald-600 px-6 py-3 text-sm font-bold text-white shadow transition hover:bg-emerald-700"
        >
          Apri PianoInCucina →
        </a>
      </div>
    </main>
  );
}
