"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { Ingredient } from "@/db/schema";
import type { ParsePlanResult, ParsedPlanItem } from "@/lib/planParser";
import type { GeneratedRecipe, WeeklyMenu } from "@/lib/recipeGenerator";
import type { MatchDTO, MatchResponse } from "@/lib/types";
import { PdfUploader } from "./PdfUploader";
import { RecipeCard } from "./RecipeCard";
import { WeeklyMenuViewer } from "./WeeklyMenuViewer";

type SelectedItem = {
  ingredientId: number;
  slug: string;
  name: string;
  category: string;
  quantity: number;
  unit: string;
  mealType?: string;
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

const CATEGORY_LABEL: Record<string, string> = {
  cereali: "Cereali e patate",
  legumi: "Legumi",
  proteine: "Carne, pesce e uova",
  latticini: "Latticini",
  verdura: "Verdura",
  frutta: "Frutta",
  grassi: "Grassi e semi",
  condimenti: "Aromi liberi",
};

const PRESETS: { label: string; emoji: string; items: { slug: string; quantity: number }[] }[] = [
  {
    label: "Pranzo Pasta & Pollo",
    emoji: "🍝",
    items: [
      { slug: "pasta-semola", quantity: 80 },
      { slug: "petto-pollo", quantity: 140 },
      { slug: "zucchine", quantity: 200 },
      { slug: "olio-evo", quantity: 15 },
    ],
  },
  {
    label: "Pranzo Pasta & Tonno",
    emoji: "🐟",
    items: [
      { slug: "pasta-semola", quantity: 80 },
      { slug: "tonno-naturale", quantity: 80 },
      { slug: "pomodorini", quantity: 150 },
      { slug: "olio-evo", quantity: 10 },
    ],
  },
  {
    label: "Cena Salmone & Patate",
    emoji: "🍣",
    items: [
      { slug: "salmone-fresco", quantity: 150 },
      { slug: "patate", quantity: 200 },
      { slug: "asparagi", quantity: 200 },
      { slug: "olio-evo", quantity: 10 },
    ],
  },
  {
    label: "Colazione Porridge",
    emoji: "🥣",
    items: [
      { slug: "avena-fiocchi", quantity: 50 },
      { slug: "latte-ps", quantity: 200 },
      { slug: "mirtilli", quantity: 80 },
      { slug: "mandorle", quantity: 15 },
    ],
  },
];

export function MainCompanionApp({
  ingredients,
  initialCuratedRecipes,
}: {
  ingredients: Ingredient[];
  initialCuratedRecipes: MatchDTO[];
}) {
  const [mode, setMode] = useState<"manuale" | "pdf">("manuale");
  const [selectedItems, setSelectedItems] = useState<SelectedItem[]>([]);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("tutte");
  const [activeMealFilter, setActiveMealFilter] = useState<string>("pranzo");

  // Risultati generati
  const [matchData, setMatchData] = useState<MatchResponse | null>(null);
  const [loading, setLoading] = useState(false);

  // Menù settimanale (da PDF o generato)
  const [weeklyMenu, setWeeklyMenu] = useState<WeeklyMenu | null>(null);
  const [activeTab, setActiveTab] = useState<"ricette" | "settimana">("ricette");
  const [regeneratingWeek, setRegeneratingWeek] = useState(false);

  const bySlug = useMemo(() => new Map(ingredients.map((i) => [i.slug, i])), [ingredients]);

  const categories = useMemo(() => {
    const set = new Set(ingredients.map((i) => i.category));
    return ["tutte", ...Array.from(set)];
  }, [ingredients]);

  const filteredIngredients = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ingredients.filter((i) => {
      if (selectedCategory !== "tutte" && i.category !== selectedCategory) return false;
      if (q && !i.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [ingredients, search, selectedCategory]);

  const addOrToggleIngredient = useCallback(
    (ing: Ingredient, defaultQty = 100) => {
      setSelectedItems((prev) => {
        const exists = prev.find((s) => s.ingredientId === ing.id);
        if (exists) {
          return prev.filter((s) => s.ingredientId !== ing.id);
        }
        return [
          ...prev,
          {
            ingredientId: ing.id,
            slug: ing.slug,
            name: ing.name,
            category: ing.category,
            quantity: defaultQty,
            unit: ing.unit,
            mealType: activeMealFilter,
          },
        ];
      });
    },
    [activeMealFilter],
  );

  const updateQuantity = useCallback((id: number, quantity: number) => {
    setSelectedItems((prev) =>
      prev.map((s) => (s.ingredientId === id ? { ...s, quantity: Math.max(0, quantity) } : s)),
    );
  }, []);

  const loadPreset = useCallback(
    (preset: (typeof PRESETS)[0]) => {
      const items: SelectedItem[] = [];
      for (const p of preset.items) {
        const ing = bySlug.get(p.slug);
        if (ing) {
          items.push({
            ingredientId: ing.id,
            slug: ing.slug,
            name: ing.name,
            category: ing.category,
            quantity: p.quantity,
            unit: ing.unit,
            mealType: activeMealFilter,
          });
        }
      }
      setSelectedItems(items);
    },
    [bySlug, activeMealFilter],
  );

  // Invia selezione all'API per generare le ricette con dosi esatte
  useEffect(() => {
    if (selectedItems.length === 0) {
      setMatchData(null);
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
            selection: selectedItems.map((s) => ({
              ingredientId: s.ingredientId,
              quantity: s.quantity,
            })),
            mealType: activeMealFilter,
            allowMissing: 0,
            scaleMode: "piano",
          }),
          signal: controller.signal,
        });
        const data = (await res.json()) as MatchResponse;
        setMatchData(data);
      } catch {
        // Aborted
      } finally {
        setLoading(false);
      }
    }, 200);

    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [selectedItems, activeMealFilter]);

  // Gestione caricamento da PDF
  const handlePdfLoaded = useCallback(
    (parsed: {
      result: ParsePlanResult;
      weeklyMenu?: WeeklyMenu;
      selectedMealItems?: ParsedPlanItem[];
    }) => {
      if (parsed.weeklyMenu) {
        setWeeklyMenu(parsed.weeklyMenu);
        setActiveTab("settimana");
      }

      // Popola anche la lista alimenti per il pasto attivo (o tutti)
      const targetItems =
        parsed.result.sections.find((s) => s.mealType === activeMealFilter)?.items ||
        parsed.result.allItems.slice(0, 6);

      const mapped: SelectedItem[] = [];
      for (const item of targetItems) {
        const ing = bySlug.get(item.slug);
        mapped.push({
          ingredientId: ing ? ing.id : Math.floor(10000 + Math.random() * 90000),
          slug: item.slug,
          name: item.name,
          category: item.category,
          quantity: item.quantity,
          unit: item.unit,
          mealType: item.mealType,
        });
      }
      setSelectedItems(mapped);
    },
    [activeMealFilter, bySlug],
  );

  // Rigenera settimana variata
  async function handleRegenerateWeek(nextVariant: number) {
    setRegeneratingWeek(true);
    try {
      const res = await fetch("/api/generate-weekly", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: selectedItems.map((s) => ({
            name: s.name,
            quantity: s.quantity,
            unit: s.unit,
            category: s.category,
            slug: s.slug,
          })),
          weekVariant: nextVariant,
        }),
      });
      const data = await res.json();
      if (data.weeklyMenu) {
        setWeeklyMenu(data.weeklyMenu);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setRegeneratingWeek(false);
    }
  }

  // Combina ricette curate dal database e ricette generate dinamicamente su misura
  const allAvailableRecipes = useMemo(() => {
    if (!matchData) return [];
    return [...matchData.generated, ...matchData.results];
  }, [matchData]);

  return (
    <div className="space-y-6">
      {/* Selector Modalità: Inserimento Rapido o Carica PDF */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200/80 bg-white/90 p-2 shadow-sm">
        <div className="flex gap-1">
          <button
            onClick={() => setMode("manuale")}
            className={`flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
              mode === "manuale"
                ? "bg-emerald-600 text-white shadow-sm"
                : "text-slate-600 hover:bg-emerald-50"
            }`}
          >
            <span>🥣</span>
            <span>Inserisci Alimenti e Grammi</span>
          </button>
          <button
            onClick={() => setMode("pdf")}
            className={`flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
              mode === "pdf"
                ? "bg-emerald-600 text-white shadow-sm"
                : "text-slate-600 hover:bg-emerald-50"
            }`}
          >
            <span>📄</span>
            <span>Carica PDF del Piano Nutrizionale</span>
          </button>
        </div>

        {/* Tab switch ricette vs settimana se il menù settimanale è pronto */}
        {weeklyMenu && (
          <div className="flex gap-1">
            <button
              onClick={() => setActiveTab("ricette")}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                activeTab === "ricette"
                  ? "bg-slate-900 text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              🍳 Ricette Pasto ({allAvailableRecipes.length})
            </button>
            <button
              onClick={() => setActiveTab("settimana")}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                activeTab === "settimana"
                  ? "bg-emerald-700 text-white"
                  : "bg-emerald-100 text-emerald-900 hover:bg-emerald-200"
              }`}
            >
              🗓️ Menù Settimanale (7 Giorni)
            </button>
          </div>
        )}
      </div>

      {/* MODALITÀ PDF */}
      {mode === "pdf" && <PdfUploader onPlanLoaded={handlePdfLoaded} />}

      {/* SEZIONE PRINCIPALE: INSERIMENTO ALIMENTI & RICETTE */}
      {activeTab === "ricette" ? (
        <div className="grid gap-6 lg:grid-cols-[400px_1fr]">
          {/* ================= COLONNA SINISTRA: SELEZIONE ALIMENTI ================= */}
          <aside className="space-y-4">
            {/* Box 1: Gli Alimenti Selezionati dal Piano */}
            <div className="card space-y-3 p-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <div>
                  <h2 className="text-sm font-bold uppercase tracking-wider text-emerald-800">
                    Alimenti del tuo piano
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Imposta la grammatura esatta per ciascuno
                  </p>
                </div>
                {selectedItems.length > 0 && (
                  <button
                    onClick={() => setSelectedItems([])}
                    className="text-xs text-slate-400 underline hover:text-rose-600"
                  >
                    svuota
                  </button>
                )}
              </div>

              {/* Preset 1-click */}
              <div className="space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Esempi rapidi 1-click:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {PRESETS.map((p) => (
                    <button
                      key={p.label}
                      onClick={() => loadPreset(p)}
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50/50 px-2 py-1 text-[11px] font-medium text-emerald-900 hover:border-emerald-400 hover:bg-emerald-100"
                    >
                      <span>{p.emoji}</span>
                      <span>{p.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Lista alimenti inseriti con grammatura */}
              {selectedItems.length === 0 ? (
                <div className="rounded-xl border border-dashed border-emerald-200 bg-emerald-50/30 p-6 text-center text-xs text-slate-500">
                  Nessun alimento inserito.
                  <br />
                  Seleziona gli alimenti dal catalogo qui sotto o carica il tuo PDF!
                </div>
              ) : (
                <ul className="space-y-2">
                  {selectedItems.map((item) => (
                    <li
                      key={item.ingredientId}
                      className="flex items-center gap-2 rounded-xl border border-emerald-100 bg-emerald-50/40 p-2.5"
                    >
                      <span className="text-lg">{CATEGORY_EMOJI[item.category] || "🍽️"}</span>
                      <span className="flex-1 truncate text-xs font-semibold text-slate-800">
                        {item.name}
                      </span>
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          min={0}
                          step={5}
                          value={item.quantity}
                          onChange={(e) => updateQuantity(item.ingredientId, Number(e.target.value))}
                          className="w-16 rounded-lg border border-emerald-300 bg-white px-2 py-1 text-right text-xs font-bold text-emerald-900 outline-none focus:border-emerald-600"
                        />
                        <span className="text-[11px] text-slate-500">{item.unit || "g"}</span>
                      </div>
                      <button
                        onClick={() =>
                          setSelectedItems((prev) =>
                            prev.filter((i) => i.ingredientId !== item.ingredientId),
                          )
                        }
                        className="p-1 text-slate-400 hover:text-rose-600"
                        aria-label="Rimuovi"
                      >
                        ✕
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              {/* Box Totale Nutrizionale Piano */}
              {matchData && selectedItems.length > 0 && (
                <div className="rounded-xl bg-slate-900 p-3 text-white">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-300">Valori totali alimenti:</span>
                    <span className="font-black text-emerald-400">
                      {matchData.planNutrition.kcal} kcal
                    </span>
                  </div>
                  <div className="mt-1 flex justify-between text-[11px] text-slate-400">
                    <span>Proteine: {matchData.planNutrition.protein}g</span>
                    <span>Carbo: {matchData.planNutrition.carbs}g</span>
                    <span>Grassi: {matchData.planNutrition.fat}g</span>
                  </div>
                </div>
              )}
            </div>

            {/* Box 2: Cerca e Aggiungi Alimenti */}
            <div className="card space-y-3 p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                Aggiungi altri alimenti dal catalogo
              </h3>
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cerca alimento (es. tonno, pasta, zucchine)…"
                className="w-full rounded-xl border border-emerald-200 bg-white px-3 py-2 text-xs outline-none focus:border-emerald-500"
              />

              {/* Categorie Chip */}
              <div className="flex flex-wrap gap-1">
                {categories.map((c) => (
                  <button
                    key={c}
                    onClick={() => setSelectedCategory(c)}
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition ${
                      selectedCategory === c
                        ? "border-emerald-600 bg-emerald-600 text-white"
                        : "border-slate-200 bg-white text-slate-600 hover:border-emerald-400"
                    }`}
                  >
                    {c === "tutte" ? "Tutte" : `${CATEGORY_EMOJI[c] || ""} ${CATEGORY_LABEL[c] || c}`}
                  </button>
                ))}
              </div>

              {/* Elenco filtrato alimenti */}
              <div className="max-h-72 space-y-1 overflow-y-auto pr-1 text-xs">
                {filteredIngredients.map((ing) => {
                  const isSelected = selectedItems.some((s) => s.ingredientId === ing.id);
                  return (
                    <button
                      key={ing.id}
                      onClick={() => addOrToggleIngredient(ing)}
                      className={`flex w-full items-center justify-between rounded-lg border p-2 text-left transition ${
                        isSelected
                          ? "border-emerald-500 bg-emerald-50 text-emerald-950"
                          : "border-slate-100 bg-slate-50/60 hover:border-emerald-300"
                      }`}
                    >
                      <span className="flex items-center gap-1.5">
                        <span>{CATEGORY_EMOJI[ing.category] || "🍽️"}</span>
                        <span className="font-medium">{ing.name}</span>
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {isSelected ? "✓ Selezionato" : `${ing.kcal} kcal/100g`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </aside>

          {/* ================= COLONNA DESTRA: LE RICETTE GENERATE ================= */}
          <main className="space-y-4">
            {/* Barra filtri pasto e opzioni */}
            <div className="card flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                  Pasto:
                </span>
                {["colazione", "spuntino", "pranzo", "cena"].map((m) => (
                  <button
                    key={m}
                    onClick={() => setActiveMealFilter(m)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-bold capitalize transition ${
                      activeMealFilter === m
                        ? "bg-emerald-600 text-white shadow-sm"
                        : "border border-slate-200 bg-white text-slate-600 hover:border-emerald-300"
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>

              {selectedItems.length > 0 && (
                <div className="text-xs font-semibold text-emerald-800">
                  {loading
                    ? "Generazione ricette in corso..."
                    : `${allAvailableRecipes.length} ricette generate per te`}
                </div>
              )}
            </div>

            {/* Stato vuoto */}
            {selectedItems.length === 0 && (
              <div className="card flex flex-col items-center justify-center p-12 text-center">
                <span className="text-5xl">👩‍🍳</span>
                <h3 className="mt-4 text-lg font-bold text-slate-900">
                  Le tue ricette su misura appariranno qui
                </h3>
                <p className="mt-2 max-w-md text-xs leading-relaxed text-slate-600">
                  Inserisci a sinistra gli alimenti del tuo piano e le rispettive grammature (oppure
                  carica il PDF del tuo nutrizionista). Il motore genererà preparazioni saporite,
                  sane e calcolate esattamente sulle tue quantità.
                </p>
                <div className="mt-5 flex flex-wrap gap-2">
                  {PRESETS.map((p) => (
                    <button
                      key={p.label}
                      onClick={() => loadPreset(p)}
                      className="rounded-xl border border-emerald-300 bg-white px-3 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-50"
                    >
                      {p.emoji} Prova con &laquo;{p.label}&raquo;
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Griglia Ricette Generate */}
            {selectedItems.length > 0 && (
              <div className="grid gap-4 md:grid-cols-2">
                {allAvailableRecipes.map((r, idx) => (
                  <RecipeCard key={"id" in r ? r.id : `${r.slug}-${idx}`} recipe={r} />
                ))}
              </div>
            )}
          </main>
        </div>
      ) : (
        /* VISTA MENÙ SETTIMANALE */
        weeklyMenu && (
          <WeeklyMenuViewer
            initialMenu={weeklyMenu}
            onRegenerate={handleRegenerateWeek}
            loading={regeneratingWeek}
          />
        )
      )}
    </div>
  );
}
