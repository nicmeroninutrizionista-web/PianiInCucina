import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import "./globals.css";
import { BrandLogo } from "@/components/BrandLogo";
import { SocialLinks } from "@/components/SocialLinks";
import { branding } from "@/lib/branding";

const fullName = `${branding.firstName} ${branding.lastName}`.trim();

export const metadata: Metadata = {
  title: `${fullName} | PianoInCucina — Ricette su misura per il tuo piano`,
  description: branding.tagline,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="it">
      <body className="text-slate-900 antialiased">
        <header className="sticky top-0 z-40 border-b border-emerald-100 bg-white/90 backdrop-blur-md">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
            <Link href="/" className="flex items-center gap-2.5 transition hover:opacity-90">
              <BrandLogo />
              <span className="leading-tight">
                <span className="block text-base font-black tracking-tight text-slate-900">
                  PianoInCucina
                </span>
                <span className="block text-[11px] font-medium text-emerald-700">
                  di {fullName} · {branding.title}
                </span>
              </span>
            </Link>

            <nav className="flex items-center gap-1 text-xs font-bold">
              <Link
                href="/"
                className="rounded-xl bg-emerald-50 px-3 py-2 text-emerald-800 transition hover:bg-emerald-100"
              >
                🍳 Genera Ricette
              </Link>
              <Link
                href="/ricette"
                className="rounded-xl px-3 py-2 text-slate-600 transition hover:bg-emerald-50 hover:text-emerald-800"
              >
                📖 Ricettario
              </Link>
              <Link
                href="#chi-sono"
                className="hidden rounded-xl px-3 py-2 text-slate-600 transition hover:bg-emerald-50 hover:text-emerald-800 sm:inline-block"
              >
                👤 Studio
              </Link>
            </nav>
          </div>
        </header>

        <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>

        <footer className="border-t border-emerald-100/80 bg-white/70 py-6 backdrop-blur">
          <div className="mx-auto max-w-6xl px-4 text-center text-[11px] text-slate-400">
            © {new Date().getFullYear()} {fullName} · Iscritto all&apos;Ordine dei Biologi della Lombardia (AA_100882) · Tutti i diritti riservati.
          </div>
        </footer>
      </body>
    </html>
  );
}
