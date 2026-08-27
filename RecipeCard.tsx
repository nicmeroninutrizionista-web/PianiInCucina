"use client";

import { useEffect, useState } from "react";
import type { GeneratedRecipe, GeneratedRecipeItem } from "@/lib/recipeGenerator";
import type { MatchDTO } from "@/lib/types";

type UnifiedRecipe = {
  id: string;
  title: string;
  emoji: string;
  subtitle: string;
  minutes: number;
  difficulty: string;
  mealType: string;
  items: GeneratedRecipeItem[];
  steps: string[];
  chefTip: string;
  nutrition: {
    kcal: number;
    protein: number;
    carbs: number;
    fat: number;
    fiber: number;
  };
  techniqueLabel?: string;
  statusBadge?: string;
  missing?: { name: string }[];
};

export function RecipeCard({
  recipe,
  onCooked,
}: {
  recipe: GeneratedRecipe | MatchDTO;
  onCooked?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState<number | null>(null);
  const [timerRunning, setTimerRunning] = useState(false);
  const [cooked, setCooked] = useState(false);

  // Normalizza sia MatchDTO che GeneratedRecipe in un formato comune
  const u: UnifiedRecipe = "technique" in recipe
    ? {
        id: recipe.id,
        title: recipe.title,
        emoji: recipe.emoji,
        subtitle: recipe.subtitle,
        minutes: recipe.minutes,
        difficulty: recipe.difficulty,
        mealType: recipe.mealType,
        items: recipe.items,
        steps: recipe.steps,
        chefTip: recipe.chefTip,
        nutrition: recipe.nutrition,
        techniqueLabel: recipe.techniqueLabel,
        statusBadge: "100% nel piano",
      }
    : {
        id: recipe.slug,
        title: recipe.title,
        emoji: recipe.emoji,
        subtitle: recipe.description,
        minutes: recipe.minutes,
        difficulty: recipe.difficulty,
        mealType: recipe.mealTypes[0] || "pranzo",
        items: recipe.items.map((i) => ({
          name: i.name,
          quantity: i.quantity,
          unit: i.unit,
          category: i.category,
          isFromPlan: i.fromPlan,
          isPantry: i.isQb,
          note: i.note,
        })),
        steps: recipe.steps,
        chefTip: recipe.tip,
        nutrition: recipe.nutrition,
        statusBadge: recipe.status === "perfetta" ? "100% nel piano" : "Manca 1 alimento",
        missing: recipe.missing,
      };

  // Timer logic
  useEffect(() => {
    if (!timerRunning || timerSeconds === null) return;
    if (timerSeconds <= 0) {
      setTimerRunning(false);
      return;
    }
    const interval = setInterval(() => {
      setTimerSeconds((prev) => (prev !== null && prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [timerRunning, timerSeconds]);

  function startTimer(min: number) {
    setTimerSeconds(min * 60);
    setTimerRunning(true);
  }

  function toggleTimer() {
    if (timerSeconds === null) {
      startTimer(u.minutes);
    } else {
      setTimerRunning((prev) => !prev);
    }
  }

  function resetTimer() {
    setTimerRunning(false);
    setTimerSeconds(null);
  }

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s < 10 ? "0" : ""}${s}`;
  };

  const macroTotal = Math.max(
    u.nutrition.protein * 4 + u.nutrition.carbs * 4 + u.nutrition.fat * 9,
    1,
  );
  const pPerc = ((u.nutrition.protein * 4) / macroTotal) * 100;
  const cPerc = ((u.nutrition.carbs * 4) / macroTotal) * 100;
  const fPerc = ((u.nutrition.fat * 9) / macroTotal) * 100;

  return (
    <article className="card flex flex-col overflow-hidden border border-emerald-100/80 bg-white/95 p-5 shadow-sm transition-all hover:border-emerald-300 hover:shadow-md">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-emerald-50 text-2xl shadow-inner">
            {u.emoji}
          </span>
          <div>
            <h3 className="text-base font-bold leading-tight text-slate-900">{u.title}</h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">{u.subtitle}</p>
          </div>
        </div>
        <span
          className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${
            u.statusBadge?.includes("100%")
              ? "bg-emerald-100 text-emerald-800"
              : "bg-amber-100 text-amber-800"
          }`}
        >
          {u.statusBadge}
        </span>
      </div>

      {/* Tag metadati */}
      <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
        <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-0.5 font-medium text-slate-700">
          ⏱️ {u.minutes} min
        </span>
        {u.techniqueLabel && (
          <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2 py-0.5 font-medium text-emerald-800">
            🔥 {u.techniqueLabel}
          </span>
        )}
        <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-0.5 font-medium capitalize text-slate-700">
          🍽️ {u.mealType}
        </span>
      </div>

      {/* Ingredienti con grammature esatte */}
      <div className="mt-4 rounded-xl border border-emerald-100/70 bg-emerald-50/40 p-3">
        <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-emerald-800">
          <span>Ingredienti del tuo piano</span>
          <span className="text-[10px] font-normal text-emerald-700">grammature esatte</span>
        </div>
        <ul className="mt-2 divide-y divide-emerald-100/60 text-sm">
          {u.items.map((item, idx) => (
            <li key={idx} className="flex items-center justify-between py-1.5">
              <span className="text-slate-800">
                {item.name}
                {item.isPantry && (
                  <span className="ml-1 text-[10px] italic text-slate-400"> (dispensa)</span>
                )}
              </span>
              <span className="font-bold text-emerald-700">
                {item.quantity !== null && item.quantity > 0
                  ? `${item.quantity} ${item.unit || "g"}`
                  : "q.b."}
              </span>
            </li>
          ))}
        </ul>
        {u.missing && u.missing.length > 0 && (
          <div className="mt-2 rounded-lg bg-amber-50 p-2 text-xs text-amber-800">
            Manca nel piano: <strong>{u.missing.map((m) => m.name).join(", ")}</strong>
          </div>
        )}
      </div>

      {/* Valori Nutrizionali Calcolati */}
      <div className="mt-3 rounded-xl bg-slate-900 p-3 text-white">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-lg font-black text-emerald-400">{u.nutrition.kcal}</span>
            <span className="ml-1 text-xs text-slate-300">kcal totali</span>
          </div>
          <div className="text-right text-xs text-slate-300">
            <span className="font-semibold text-rose-300">P {u.nutrition.protein}g</span> ·{" "}
            <span className="font-semibold text-amber-300">C {u.nutrition.carbs}g</span> ·{" "}
            <span className="font-semibold text-sky-300">G {u.nutrition.fat}g</span>
          </div>
        </div>
        <div className="mt-2 flex h-1.5 overflow-hidden rounded-full bg-slate-800">
          <div className="bg-rose-400" style={{ width: `${pPerc}%` }} title="Proteine" />
          <div className="bg-amber-400" style={{ width: `${cPerc}%` }} title="Carboidrati" />
          <div className="bg-sky-400" style={{ width: `${fPerc}%` }} title="Grassi" />
        </div>
      </div>

      {/* Procedimento e Consigli */}
      <div className="mt-3">
        <button
          onClick={() => setOpen((prev) => !prev)}
          className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-white py-2 text-xs font-bold text-emerald-800 transition hover:bg-emerald-50"
        >
          <span>{open ? "Nascondi preparazione" : "Vedi procedimento passo-passo"}</span>
          <span>{open ? "▲" : "▼"}</span>
        </button>

        {open && (
          <div className="mt-3 space-y-3 border-t border-slate-100 pt-3 text-sm text-slate-700">
            {/* Timer interattivo */}
            <div className="flex items-center justify-between rounded-xl bg-emerald-50 p-2.5">
              <div className="flex items-center gap-2">
                <span className="text-lg">⏱️</span>
                <span className="text-xs font-semibold text-emerald-950">
                  Timer cottura ({u.minutes} min):
                </span>
                <span className="font-mono text-sm font-bold text-emerald-700">
                  {timerSeconds !== null ? formatTime(timerSeconds) : `${u.minutes}:00`}
                </span>
              </div>
              <div className="flex gap-1.5">
                <button
                  onClick={toggleTimer}
                  className="rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-bold text-white transition hover:bg-emerald-700"
                >
                  {timerRunning ? "Pausa" : timerSeconds !== null ? "Riprendi" : "Avvia"}
                </button>
                {timerSeconds !== null && (
                  <button
                    onClick={resetTimer}
                    className="rounded-lg bg-slate-200 px-2 py-1 text-xs text-slate-700 hover:bg-slate-300"
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>

            {/* Passaggi di preparazione */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Come prepararlo:
              </h4>
              <ol className="list-decimal space-y-1.5 pl-4 text-xs leading-relaxed text-slate-700">
                {u.steps.map((step, idx) => (
                  <li key={idx} className="pl-1">
                    {step}
                  </li>
                ))}
              </ol>
            </div>

            {/* Tip dello chef */}
            {u.chefTip && (
              <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-2.5 text-xs text-amber-950">
                <span className="font-bold">💡 Trucco dello Chef:</span> {u.chefTip}
              </div>
            )}

            {/* Pulsante ho cucinato questo piatto */}
            <button
              onClick={() => {
                setCooked(true);
                onCooked?.();
              }}
              disabled={cooked}
              className="w-full rounded-xl bg-slate-900 py-2 text-xs font-bold text-white transition hover:bg-slate-800 disabled:bg-emerald-600"
            >
              {cooked ? "✓ Piatto preparato con successo!" : "Segna come preparato oggi"}
            </button>
          </div>
        )}
      </div>
    </article>
  );
}
