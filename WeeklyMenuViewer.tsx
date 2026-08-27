"use client";

import { useState } from "react";
import type { WeeklyDayPlan, WeeklyMenu } from "@/lib/recipeGenerator";
import { RecipeCard } from "./RecipeCard";

export function WeeklyMenuViewer({
  initialMenu,
  onRegenerate,
  loading = false,
}: {
  initialMenu: WeeklyMenu;
  onRegenerate: (nextWeekVariant: number) => void;
  loading?: boolean;
}) {
  const [activeDayIdx, setActiveDayIdx] = useState(0);
  const [viewMode, setViewMode] = useState<"giornaliero" | "tabella">("giornaliero");

  const currentDay: WeeklyDayPlan | undefined = initialMenu.days[activeDayIdx];

  function handlePrint() {
    window.print();
  }

  return (
    <div className="space-y-4">
      {/* Header Settimana */}
      <div className="card flex flex-wrap items-center justify-between gap-4 p-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xl">🗓️</span>
            <h2 className="text-lg font-bold text-slate-900">{initialMenu.title}</h2>
            <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
              Rotazione n° {initialMenu.weekNumber}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Piatti diversi pianificati per ogni giorno della settimana con gli ingredienti del tuo
            piano nutrizionale.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setViewMode(viewMode === "giornaliero" ? "tabella" : "giornaliero")}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            {viewMode === "giornaliero" ? "Vista panoramica 7 giorni" : "Vista singolo giorno"}
          </button>

          <button
            onClick={handlePrint}
            className="rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
          >
            🖨️ Stampa Menù Frigo
          </button>

          <button
            onClick={() => onRegenerate(initialMenu.weekNumber + 1)}
            disabled={loading}
            className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-50"
          >
            <span>{loading ? "Rigenerazione in corso…" : "🎲 Cambia Piatti per Nuova Settimana"}</span>
          </button>
        </div>
      </div>

      {/* Selettore dei Giorni */}
      {viewMode === "giornaliero" && (
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {initialMenu.days.map((day, idx) => (
            <button
              key={day.dayShort}
              onClick={() => setActiveDayIdx(idx)}
              className={`flex-1 min-w-[90px] rounded-xl border p-2.5 text-center transition ${
                activeDayIdx === idx
                  ? "border-emerald-500 bg-emerald-600 text-white shadow-sm"
                  : "border-slate-200 bg-white text-slate-700 hover:border-emerald-300"
              }`}
            >
              <div className="text-xs font-bold uppercase">{day.dayShort}</div>
              <div
                className={`text-[11px] ${activeDayIdx === idx ? "text-emerald-100" : "text-slate-500"}`}
              >
                {day.lunch.nutrition.kcal + day.dinner.nutrition.kcal} kcal
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Visualizzazione Singolo Giorno */}
      {viewMode === "giornaliero" && currentDay && (
        <div className="space-y-4">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-base font-bold text-slate-900">
              Menù di {currentDay.dayName}
            </h3>
            <span className="text-xs font-medium text-slate-500">
              Pranzo ({currentDay.lunch.nutrition.kcal} kcal) + Cena (
              {currentDay.dinner.nutrition.kcal} kcal)
            </span>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {/* Pranzo */}
            <div className="space-y-2">
              <div className="flex items-center gap-2 px-1 text-xs font-bold uppercase tracking-wider text-emerald-800">
                <span>☀️ Pranzo di {currentDay.dayName}</span>
              </div>
              <RecipeCard recipe={currentDay.lunch} />
            </div>

            {/* Cena */}
            <div className="space-y-2">
              <div className="flex items-center gap-2 px-1 text-xs font-bold uppercase tracking-wider text-emerald-800">
                <span>🌙 Cena di {currentDay.dayName}</span>
              </div>
              <RecipeCard recipe={currentDay.dinner} />
            </div>
          </div>

          {/* Colazione e Spuntino se disponibili */}
          {(currentDay.breakfast || currentDay.snack) && (
            <div className="grid gap-4 md:grid-cols-2">
              {currentDay.breakfast && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 px-1 text-xs font-bold uppercase tracking-wider text-emerald-800">
                    <span>☕ Colazione</span>
                  </div>
                  <RecipeCard recipe={currentDay.breakfast} />
                </div>
              )}
              {currentDay.snack && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 px-1 text-xs font-bold uppercase tracking-wider text-emerald-800">
                    <span>🍏 Spuntino</span>
                  </div>
                  <RecipeCard recipe={currentDay.snack} />
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Vista Panoramica 7 Giorni (perfetta anche per la stampa) */}
      {viewMode === "tabella" && (
        <div className="card overflow-hidden p-0">
          <div className="divide-y divide-slate-100">
            {initialMenu.days.map((day) => (
              <div key={day.dayName} className="p-4 transition hover:bg-emerald-50/20">
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-100 pb-2">
                  <span className="text-sm font-bold text-emerald-900">{day.dayName}</span>
                  <span className="text-xs text-slate-500">
                    Pranzo: {day.lunch.nutrition.kcal} kcal · Cena: {day.dinner.nutrition.kcal} kcal
                  </span>
                </div>
                <div className="mt-3 grid gap-3 md:grid-cols-2">
                  {/* Mini Pranzo */}
                  <div className="rounded-xl border border-emerald-100/60 bg-emerald-50/30 p-3">
                    <div className="flex items-center justify-between text-xs font-semibold text-emerald-900">
                      <span>☀️ Pranzo: {day.lunch.title}</span>
                      <span>⏱️ {day.lunch.minutes}m</span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600">{day.lunch.subtitle}</p>
                    <div className="mt-2 text-[11px] text-emerald-800 font-medium">
                      {day.lunch.items
                        .map((i) => `${i.name} ${i.quantity ? `(${i.quantity}${i.unit})` : ""}`)
                        .join(" · ")}
                    </div>
                  </div>

                  {/* Mini Cena */}
                  <div className="rounded-xl border border-emerald-100/60 bg-slate-50 p-3">
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-900">
                      <span>🌙 Cena: {day.dinner.title}</span>
                      <span>⏱️ {day.dinner.minutes}m</span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600">{day.dinner.subtitle}</p>
                    <div className="mt-2 text-[11px] text-slate-700 font-medium">
                      {day.dinner.items
                        .map((i) => `${i.name} ${i.quantity ? `(${i.quantity}${i.unit})` : ""}`)
                        .join(" · ")}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
