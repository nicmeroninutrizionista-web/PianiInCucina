"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Ingredient } from "@/db/schema";
import type { MatchDTO, MatchResponse } from "@/lib/types";

type Selected = { ingredientId: number; quantity: number; mealType?: string };

const MEALS = ["colazione", "spuntino", "pranzo", "cena"] as const;

const CATEGORY_LABEL: Record<string, string> = {
  cereali: "Cereali e patate",
  legumi: "Legumi",
  proteine: "Carne, pesce e uova",
  latticini: "Latte e derivati",
  verdura: "Verdura",
  frutta: "Frutta e dolcificanti",
  grassi: "Grassi e frutta secca",
  condimenti: "Aromi e condimenti",
};

const CATEGORY_EMOJI: Record<string, string> = {
  cereali: "🌾",
  legumi: "🫘",
  proteine: "🍗",
  latticini: "🧀",
  verdura: "🥦",
  frutta: "🍎",
  grassi: "🫒",
  condimenti: "🧂",
};

const DEFAULT_QTY: Record<string, number> = {
  cereali: 80,
  legumi: 150,
  proteine: 120,
  latticini: 100,
  verdura: 150,
  frutta: 150,
  grassi: 10,
  condimenti: 5,
};

function macroBar(nutrition: MatchDTO["nutrition"]) {
  const p = nutrition.protein * 4;
  const c = nutrition.carbs * 4;
  const f = nutrition.fat * 9;
  const tot = Math.max(p + c + f, 1);
  return [
    { label: "P", value: (p / tot) * 100, color: "bg-rose-400" },
    { label: "C", value: (c / tot) * 100, color: "bg-amber-400" },
    { label: "G", value: (f / tot) * 100, color: "bg-sky-400" },
  ];
}

export default function PatientApp({ ingredients }: { ingredients: Ingredient[] }) {
  const [selected, setSelected] = useState<Selected[]>([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<string>("tutte");
  const [mealType, setMealType] = useState<string>("");
  const [maxMinutes, setMaxMinutes] = useState<number>(0);
  const [allowMissing, setAllowMissing] = useState(0);
  const [scaleMode, setScaleMode] = useState<"piano" | "proporzioni">("piano");
  const [data, setData] = useState<MatchResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [code, setCode] = useState("");
  const [planInfo, setPlanInfo] = useState<{ name: string; code: string; id: number } | null>(null);
  const [codeError, setCodeError] = useState("");
  const [openRecipe, setOpenRecipe] = useState<string | null>(null);
  const [cooked, setCooked] = useState<string[]>([]);
  const listRef = useRef<HTMLDivElement>(null);

  const byId = useMemo(() => new Map(ingredients.map((i) => [i.id, i])), [ingredients]);

  const categories = useMemo(() => {
    const set = new Set(ingredients.map((i) => i.category));
    return ["tutte", ...Array.from(set)];
  }, [ingredients]);

  const filteredIngredients = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ingredients.filter((i) => {
      if (category !== "tutte" && i.category !== category) return false;
      if (q && !i.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [ingredients, search, category]);

  const toggleIngredient = useCallback(
    (ing: Ingredient) => {
      setSelected((prev) => {
        const exists = prev.find((s) => s.ingredientId === ing.id);
        if (exists) return prev.filter((s) => s.ingredientId !== ing.id);
        return [
          ...prev,
          { ingredientId: ing.id, quantity: DEFAULT_QTY[ing.category] ?? 100 },
        ];
      });
    },
    [],
  );

  const setQuantity = useCallback((id: number, quantity: number) => {
    setSelected((prev) =>
      prev.map((s) => (s.ingredientId === id ? { ...s, quantity } : s)),
    );
  }, []);

  // se il piano ha i pasti, il filtro pasto restringe gli alimenti utilizzabili
  const activeSelection = useMemo(() => {
    if (!mealType) return selected;
    const tagged = selected.filter((s) => s.mealType === mealType);
    if (tagged.length === 0) return selected;
    return selected.filter((s) => s.mealType === mealType || !s.mealType);
  }, [selected, mealType]);

  // ricerca ricette (server side)
  useEffect(() => {
    if (activeSelection.length === 0) {
      setData(null);
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch("/api/match", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            selection: activeSelection.map((s) => ({
              ingredientId: s.ingredientId,
              quantity: s.quantity,
            })),
            mealType: mealType || undefined,
            maxMinutes: maxMinutes || undefined,
            allowMissing,
            scaleMode,
          }),
          signal: controller.signal,
        });
        const json = (await res.json()) as MatchResponse;
        setData(json);
      } catch {
        /* richiesta annullata */
      } finally {
        setLoading(false);
      }
    }, 250);
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [activeSelection, mealType, maxMinutes, allowMissing, scaleMode]);

  async function loadPlan(evt?: React.FormEvent) {
    evt?.preventDefault();
    setCodeError("");
    const res = await fetch(`/api/plan/${encodeURIComponent(code.trim().toUpperCase())}`);
    if (!res.ok) {
      setPlanInfo(null);
      setCodeError("Codice non trovato. Controlla il codice consegnato dal nutrizionista.");
      return;
    }
    const json = (await res.json()) as {
      patient: { name: string; code: string; id: number };
      items: { ingredientId: number; quantity: number; mealType: string }[];
    };
    setPlanInfo(json.patient);
    setSelected(
      json.items.map((i) => ({
        ingredientId: i.ingredientId,
        quantity: i.quantity,
        mealType: i.mealType,
      })),
    );
    listRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function markCooked(recipe: MatchDTO) {
    setCooked((prev) => [...prev, recipe.slug]);
    await fetch("/api/logs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        recipeId: recipe.recipeId,
        patientId: planInfo?.id ?? null,
        mealType: mealType || recipe.mealTypes[0] || "pranzo",
      }),
    }).catch(() => undefined);
  }

  const results = data?.results ?? [];
  const perfect = results.filter((r) => r.status === "perfetta");
  const almost = results.filter((r) => r.status === "quasi");

  return (
    <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
      {/* ------------ COLONNA SINISTRA: il piano ------------- */}
      <section className="space-y-4">
        <div className="card p-4">
          <h2 className="text-sm font-bold uppercase tracking-wide text-emerald-700">
            1 · Carica il tuo piano
          </h2>
          <form onSubmit={loadPlan} className="mt-3 flex gap-2">
            <input
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="Codice piano (es. DEMO2026)"
              className="w-full rounded-xl border border-emerald-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500"
            />
            <button
              type="submit"
              className="shrink-0 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700"
            >
              Carica
            </button>
          </form>
          {codeError && <p className="mt-2 text-xs text-rose-600">{codeError}</p>}
          {planInfo && (
            <p className="mt-2 rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
              Piano di <strong>{planInfo.name}</strong> caricato: {selected.length} alimenti.
              Puoi modificarne le grammature qui sotto.
            </p>
          )}
          <p className="mt-2 text-xs text-slate-500">
            Non hai un codice? Aggiungi manualmente gli alimenti del tuo piano.
          </p>
        </div>

        <div className="card p-4" ref={listRef}>
          <div className="flex items-baseline justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wide text-emerald-700">
              2 · Alimenti e grammature
            </h2>
            {selected.length > 0 && (
              <button
                onClick={() => setSelected([])}
                className="text-xs text-slate-500 underline hover:text-rose-600"
              >
                svuota
              </button>
            )}
          </div>

          {selected.length === 0 ? (
            <p className="mt-3 rounded-xl border border-dashed border-emerald-200 bg-emerald-50/50 px-3 py-6 text-center text-sm text-slate-500">
              Nessun alimento selezionato.
              <br />
              Scegline qualcuno dall&apos;elenco qui sotto 👇
            </p>
          ) : (
            <ul className="mt-3 space-y-2">
              {selected.map((s) => {
                const ing = byId.get(s.ingredientId);
                if (!ing) return null;
                const isActive = activeSelection.some((a) => a.ingredientId === s.ingredientId);
                return (
                  <li
                    key={s.ingredientId}
                    className={`flex items-center gap-2 rounded-xl border px-3 py-2 ${
                      isActive
                        ? "border-emerald-100 bg-emerald-50/40"
                        : "border-slate-100 bg-slate-50 opacity-50"
                    }`}
                  >
                    <span className="text-base">{CATEGORY_EMOJI[ing.category] ?? "🍽️"}</span>
                    <span className="flex-1 text-sm font-medium">
                      {ing.name}
                      {s.mealType && (
                        <span className="ml-1 text-[10px] uppercase text-emerald-600">
                          {s.mealType}
                        </span>
                      )}
                    </span>
                    <input
                      type="number"
                      min={0}
                      step={5}
                      value={s.quantity}
                      onChange={(e) => setQuantity(s.ingredientId, Number(e.target.value))}
                      className="w-20 rounded-lg border border-emerald-200 bg-white px-2 py-1 text-right text-sm outline-none focus:border-emerald-500"
                    />
                    <span className="w-6 text-xs text-slate-500">{ing.unit}</span>
                    <button
                      onClick={() => toggleIngredient(ing)}
                      className="text-slate-400 transition hover:text-rose-600"
                      aria-label={`Rimuovi ${ing.name}`}
                    >
                      ✕
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          {data && selected.length > 0 && (
            <div className="mt-3 grid grid-cols-4 gap-2 rounded-xl bg-slate-900 px-3 py-2 text-center text-white">
              <div>
                <div className="text-sm font-bold">{data.planNutrition.kcal}</div>
                <div className="text-[10px] uppercase tracking-wide text-slate-300">kcal</div>
              </div>
              <div>
                <div className="text-sm font-bold">{data.planNutrition.protein}g</div>
                <div className="text-[10px] uppercase tracking-wide text-slate-300">prot</div>
              </div>
              <div>
                <div className="text-sm font-bold">{data.planNutrition.carbs}g</div>
                <div className="text-[10px] uppercase tracking-wide text-slate-300">carb</div>
              </div>
              <div>
                <div className="text-sm font-bold">{data.planNutrition.fat}g</div>
                <div className="text-[10px] uppercase tracking-wide text-slate-300">gras</div>
              </div>
            </div>
          )}
        </div>

        <div className="card p-4">
          <h3 className="text-sm font-bold uppercase tracking-wide text-emerald-700">
            Aggiungi alimenti
          </h3>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cerca alimento… (es. tonno)"
            className="mt-3 w-full rounded-xl border border-emerald-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500"
          />
          <div className="mt-2 flex flex-wrap gap-1">
            {categories.map((c) => (
              <button
                key={c}
                onClick={() => setCategory(c)}
                className={`chip ${
                  category === c
                    ? "border-emerald-600 bg-emerald-600 text-white"
                    : "border-emerald-200 bg-white text-slate-600 hover:border-emerald-400"
                }`}
              >
                {c === "tutte" ? "Tutte" : `${CATEGORY_EMOJI[c] ?? ""} ${CATEGORY_LABEL[c] ?? c}`}
              </button>
            ))}
          </div>
          <div className="mt-3 max-h-80 space-y-1 overflow-y-auto pr-1">
            {filteredIngredients.map((ing) => {
              const isSelected = selected.some((s) => s.ingredientId === ing.id);
              return (
                <button
                  key={ing.id}
                  onClick={() => toggleIngredient(ing)}
                  className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-sm transition ${
                    isSelected
                      ? "border-emerald-500 bg-emerald-50 text-emerald-900"
                      : "border-transparent bg-slate-50 hover:border-emerald-300"
                  }`}
                >
                  <span>
                    {CATEGORY_EMOJI[ing.category] ?? "🍽️"} {ing.name}
                    {ing.isPantry && (
                      <span className="ml-1 text-[10px] uppercase text-slate-400">dispensa</span>
                    )}
                  </span>
                  <span className="text-xs text-slate-400">
                    {isSelected ? "✓" : `${ing.kcal} kcal`}
                  </span>
                </button>
              );
            })}
            {filteredIngredients.length === 0 && (
              <p className="px-2 py-4 text-center text-sm text-slate-500">
                Nessun alimento trovato.
              </p>
            )}
          </div>
        </div>
      </section>

      {/* ------------ COLONNA DESTRA: le ricette ------------- */}
      <section className="space-y-4">
        <div className="card p-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-bold uppercase tracking-wide text-emerald-700">
              3 · Pasto
            </span>
            <button
              onClick={() => setMealType("")}
              className={`chip ${
                mealType === ""
                  ? "border-emerald-600 bg-emerald-600 text-white"
                  : "border-emerald-200 bg-white text-slate-600"
              }`}
            >
              Tutti
            </button>
            {MEALS.map((m) => (
              <button
                key={m}
                onClick={() => setMealType(m)}
                className={`chip capitalize ${
                  mealType === m
                    ? "border-emerald-600 bg-emerald-600 text-white"
                    : "border-emerald-200 bg-white text-slate-600"
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-slate-600">
            <label className="flex items-center gap-2">
              ⏱️ Tempo max
              <select
                value={maxMinutes}
                onChange={(e) => setMaxMinutes(Number(e.target.value))}
                className="rounded-lg border border-emerald-200 bg-white px-2 py-1"
              >
                <option value={0}>nessun limite</option>
                <option value={10}>10 min</option>
                <option value={20}>20 min</option>
                <option value={30}>30 min</option>
              </select>
            </label>

            <label className="flex items-center gap-2">
              ⚖️ Quantità
              <select
                value={scaleMode}
                onChange={(e) => setScaleMode(e.target.value as "piano" | "proporzioni")}
                className="rounded-lg border border-emerald-200 bg-white px-2 py-1"
              >
                <option value="piano">esatte da piano</option>
                <option value="proporzioni">proporzioni ricetta</option>
              </select>
            </label>

            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={allowMissing > 0}
                onChange={(e) => setAllowMissing(e.target.checked ? 1 : 0)}
                className="h-4 w-4 accent-emerald-600"
              />
              mostra anche ricette a cui manca 1 ingrediente
            </label>
          </div>
        </div>

        {selected.length === 0 && (
          <div className="card p-10 text-center">
            <p className="text-4xl">🍳</p>
            <h3 className="mt-3 text-lg font-bold">Le ricette compaiono qui</h3>
            <p className="mx-auto mt-1 max-w-md text-sm text-slate-600">
              Seleziona gli alimenti del tuo piano: ti proponiamo solo ricette che usano{" "}
              <strong>esclusivamente quegli ingredienti</strong>, già riscalate sulle tue
              grammature.
            </p>
          </div>
        )}

        {selected.length > 0 && (
          <div className="flex items-center justify-between px-1 text-sm text-slate-600">
            <span>
              {loading
                ? "Cerco le ricette…"
                : `${perfect.length} ricette perfette${
                    almost.length ? ` · ${almost.length} quasi complete` : ""
                  } · su ${activeSelection.length} alimenti${
                    mealType ? ` del ${mealType}` : ""
                  }`}
            </span>
            {scaleMode === "piano" && (
              <span className="text-xs text-emerald-700">
                grammature identiche a quelle del piano
              </span>
            )}
          </div>
        )}

        {selected.length > 0 && !loading && results.length === 0 && (
          <div className="card p-8 text-center">
            <p className="text-3xl">🤔</p>
            <h3 className="mt-2 font-bold">Nessuna ricetta con questa combinazione</h3>
            <p className="mt-1 text-sm text-slate-600">
              Prova ad aggiungere qualche alimento in più (es. un cereale, una verdura e un
              condimento), a togliere il filtro sul pasto o ad attivare &laquo;manca 1
              ingrediente&raquo;.
            </p>
          </div>
        )}

        <div className="grid gap-4 md:grid-cols-2">
          {results.map((recipe) => (
            <article key={recipe.slug} className="card flex flex-col p-4">
              <div className="flex items-start gap-3">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-emerald-50 text-2xl">
                  {recipe.emoji}
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-base font-bold">{recipe.title}</h3>
                  <p className="line-clamp-2 text-xs text-slate-600">{recipe.description}</p>
                </div>
                <span
                  className={`chip shrink-0 ${
                    recipe.status === "perfetta"
                      ? "border-emerald-200 bg-emerald-100 text-emerald-800"
                      : "border-amber-200 bg-amber-100 text-amber-800"
                  }`}
                >
                  {recipe.status === "perfetta" ? "✓ nel piano" : "manca 1"}
                </span>
              </div>

              <div className="mt-3 flex flex-wrap gap-1 text-[11px] text-slate-500">
                <span className="chip border-slate-200 bg-slate-50">⏱️ {recipe.minutes} min</span>
                <span className="chip border-slate-200 bg-slate-50 capitalize">
                  {recipe.mealTypes.join(" · ")}
                </span>
                {recipe.tags.slice(0, 2).map((t) => (
                  <span key={t} className="chip border-slate-200 bg-slate-50">
                    #{t}
                  </span>
                ))}
              </div>

              <ul className="mt-3 space-y-1 text-sm">
                {recipe.items.map((item) => (
                  <li
                    key={`${recipe.slug}-${item.ingredientId}`}
                    className="flex items-center justify-between gap-2 border-b border-dashed border-slate-100 pb-1 last:border-0"
                  >
                    <span className="text-slate-700">
                      {item.name}
                      {item.isOptional && (
                        <span className="ml-1 text-[10px] uppercase text-slate-400">facolt.</span>
                      )}
                    </span>
                    <span
                      className={`shrink-0 font-semibold ${
                        item.isQb ? "text-slate-400" : "text-emerald-700"
                      }`}
                    >
                      {item.isQb ? "q.b." : `${item.quantity} ${item.unit}`}
                      {item.adjusted && !item.isQb && (
                        <span
                          title={`La ricetta base prevede ${item.baseQuantity} ${item.unit}`}
                          className="ml-1 cursor-help text-amber-500"
                        >
                          ⚠︎
                        </span>
                      )}
                    </span>
                  </li>
                ))}
              </ul>

              {recipe.missing.length > 0 && (
                <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
                  Ti manca: {recipe.missing.map((m) => m.name).join(", ")} — chiedi al tuo
                  nutrizionista se puoi inserirlo.
                </p>
              )}

              <div className="mt-3 rounded-xl bg-slate-50 p-3">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                  <span>{recipe.nutrition.kcal} kcal</span>
                  <span className="font-normal text-slate-500">
                    P {recipe.nutrition.protein}g · C {recipe.nutrition.carbs}g · G{" "}
                    {recipe.nutrition.fat}g
                  </span>
                </div>
                <div className="mt-2 flex h-2 overflow-hidden rounded-full bg-slate-200">
                  {macroBar(recipe.nutrition).map((m) => (
                    <div key={m.label} className={m.color} style={{ width: `${m.value}%` }} />
                  ))}
                </div>
              </div>

              <button
                onClick={() => setOpenRecipe(openRecipe === recipe.slug ? null : recipe.slug)}
                className="mt-3 w-full rounded-xl border border-emerald-200 px-3 py-2 text-sm font-semibold text-emerald-800 transition hover:bg-emerald-50"
              >
                {openRecipe === recipe.slug ? "Nascondi procedimento" : "Vedi procedimento"}
              </button>

              {openRecipe === recipe.slug && (
                <div className="mt-3 space-y-2 text-sm text-slate-700">
                  <ol className="list-decimal space-y-1 pl-5">
                    {recipe.steps.map((step, idx) => (
                      <li key={idx}>{step}</li>
                    ))}
                  </ol>
                  {recipe.tip && (
                    <p className="rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
                      💡 {recipe.tip}
                    </p>
                  )}
                  <button
                    onClick={() => markCooked(recipe)}
                    disabled={cooked.includes(recipe.slug)}
                    className="w-full rounded-xl bg-emerald-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:bg-emerald-300"
                  >
                    {cooked.includes(recipe.slug) ? "Segnata nel diario ✓" : "L'ho cucinata"}
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
