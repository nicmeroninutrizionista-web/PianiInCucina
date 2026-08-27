"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { Ingredient } from "@/db/schema";

type PatientRow = {
  id: number;
  code: string;
  name: string;
  email: string;
  notes: string;
  itemCount: number;
};

type LogRow = {
  id: number;
  cookedAt: string | Date;
  mealType: string;
  recipeTitle: string;
  recipeEmoji: string;
  patientName: string | null;
};

type PlanRow = { ingredientId: number; quantity: number; mealType: string };
type RecipeRow = { ingredientId: number; baseQuantity: number; isQb: boolean; isOptional: boolean };

const MEALS = ["colazione", "spuntino", "pranzo", "cena"];

export default function StudioClient({
  ingredients,
  patients,
  logs,
}: {
  ingredients: Ingredient[];
  patients: PatientRow[];
  logs: LogRow[];
}) {
  const router = useRouter();
  const [tab, setTab] = useState<"pazienti" | "ricetta">("pazienti");
  const byId = useMemo(() => new Map(ingredients.map((i) => [i.id, i])), [ingredients]);

  // ---------- form paziente ----------
  const [pName, setPName] = useState("");
  const [pEmail, setPEmail] = useState("");
  const [pNotes, setPNotes] = useState("");
  const [pCode, setPCode] = useState("");
  const [planRows, setPlanRows] = useState<PlanRow[]>([]);
  const [planSearch, setPlanSearch] = useState("");
  const [planMeal, setPlanMeal] = useState("pranzo");
  const [pMsg, setPMsg] = useState("");
  const [saving, setSaving] = useState(false);

  // ---------- form ricetta ----------
  const [rTitle, setRTitle] = useState("");
  const [rDesc, setRDesc] = useState("");
  const [rEmoji, setREmoji] = useState("🍽️");
  const [rMinutes, setRMinutes] = useState(20);
  const [rMeals, setRMeals] = useState<string[]>(["pranzo"]);
  const [rTags, setRTags] = useState("");
  const [rSteps, setRSteps] = useState("");
  const [rTip, setRTip] = useState("");
  const [rRows, setRRows] = useState<RecipeRow[]>([]);
  const [rSearch, setRSearch] = useState("");
  const [rMsg, setRMsg] = useState("");

  const searchList = (term: string) => {
    const q = term.trim().toLowerCase();
    if (!q) return [];
    return ingredients.filter((i) => i.name.toLowerCase().includes(q)).slice(0, 8);
  };

  async function savePatient() {
    if (!pName.trim()) {
      setPMsg("Inserisci il nome del paziente");
      return;
    }
    setSaving(true);
    const res = await fetch("/api/patients", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: pName,
        email: pEmail,
        notes: pNotes,
        code: pCode || undefined,
        items: planRows,
      }),
    });
    const json = (await res.json()) as { code?: string; error?: string };
    setSaving(false);
    if (!res.ok) {
      setPMsg(json.error ?? "Errore durante il salvataggio");
      return;
    }
    setPMsg(`Piano salvato! Codice da consegnare al paziente: ${json.code}`);
    setPName("");
    setPEmail("");
    setPNotes("");
    setPCode("");
    setPlanRows([]);
    router.refresh();
  }

  async function deletePatient(id: number) {
    await fetch(`/api/patients?id=${id}`, { method: "DELETE" });
    router.refresh();
  }

  async function saveRecipe() {
    if (!rTitle.trim() || rRows.length === 0) {
      setRMsg("Servono almeno il titolo e un ingrediente");
      return;
    }
    setSaving(true);
    const res = await fetch("/api/recipes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: rTitle,
        description: rDesc,
        emoji: rEmoji,
        minutes: rMinutes,
        mealTypes: rMeals,
        tags: rTags
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        steps: rSteps.split("\n").map((s) => s.trim()).filter(Boolean),
        tip: rTip,
        items: rRows,
      }),
    });
    const json = (await res.json()) as { error?: string };
    setSaving(false);
    if (!res.ok) {
      setRMsg(json.error ?? "Errore durante il salvataggio");
      return;
    }
    setRMsg("Ricetta pubblicata! È già disponibile nei suggerimenti dei pazienti.");
    setRTitle("");
    setRDesc("");
    setRSteps("");
    setRTip("");
    setRTags("");
    setRRows([]);
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex gap-2">
        <button
          onClick={() => setTab("pazienti")}
          className={`chip ${
            tab === "pazienti"
              ? "border-emerald-600 bg-emerald-600 text-white"
              : "border-emerald-200 bg-white"
          }`}
        >
          👥 Pazienti e piani
        </button>
        <button
          onClick={() => setTab("ricetta")}
          className={`chip ${
            tab === "ricetta"
              ? "border-emerald-600 bg-emerald-600 text-white"
              : "border-emerald-200 bg-white"
          }`}
        >
          📝 Nuova ricetta
        </button>
      </div>

      {tab === "pazienti" && (
        <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
          <section className="card space-y-3 p-5">
            <h2 className="font-bold">Nuovo piano paziente</h2>
            <div className="grid gap-2 sm:grid-cols-2">
              <input
                value={pName}
                onChange={(e) => setPName(e.target.value)}
                placeholder="Nome e cognome"
                className="rounded-xl border border-emerald-200 px-3 py-2 text-sm outline-none focus:border-emerald-500"
              />
              <input
                value={pEmail}
                onChange={(e) => setPEmail(e.target.value)}
                placeholder="Email (facoltativa)"
                className="rounded-xl border border-emerald-200 px-3 py-2 text-sm outline-none focus:border-emerald-500"
              />
              <input
                value={pCode}
                onChange={(e) => setPCode(e.target.value.toUpperCase())}
                placeholder="Codice piano (auto se vuoto)"
                className="rounded-xl border border-emerald-200 px-3 py-2 text-sm outline-none focus:border-emerald-500"
              />
              <input
                value={pNotes}
                onChange={(e) => setPNotes(e.target.value)}
                placeholder="Note (es. 1600 kcal, 4 pasti)"
                className="rounded-xl border border-emerald-200 px-3 py-2 text-sm outline-none focus:border-emerald-500"
              />
            </div>

            <div className="rounded-xl border border-emerald-100 p-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold uppercase text-emerald-700">
                  Alimenti del piano
                </span>
                <select
                  value={planMeal}
                  onChange={(e) => setPlanMeal(e.target.value)}
                  className="rounded-lg border border-emerald-200 px-2 py-1 text-xs capitalize"
                >
                  {MEALS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
              <input
                value={planSearch}
                onChange={(e) => setPlanSearch(e.target.value)}
                placeholder="Cerca alimento da aggiungere…"
                className="mt-2 w-full rounded-xl border border-emerald-200 px-3 py-2 text-sm outline-none focus:border-emerald-500"
              />
              {searchList(planSearch).length > 0 && (
                <div className="mt-1 space-y-1">
                  {searchList(planSearch).map((ing) => (
                    <button
                      key={ing.id}
                      onClick={() => {
                        setPlanRows((prev) =>
                          prev.some((r) => r.ingredientId === ing.id && r.mealType === planMeal)
                            ? prev
                            : [
                                ...prev,
                                { ingredientId: ing.id, quantity: 100, mealType: planMeal },
                              ],
                        );
                        setPlanSearch("");
                      }}
                      className="block w-full rounded-lg bg-slate-50 px-3 py-1.5 text-left text-sm hover:bg-emerald-50"
                    >
                      {ing.name}
                    </button>
                  ))}
                </div>
              )}

              <ul className="mt-2 space-y-1">
                {planRows.map((row, idx) => {
                  const ing = byId.get(row.ingredientId);
                  if (!ing) return null;
                  return (
                    <li key={`${row.ingredientId}-${row.mealType}`} className="flex items-center gap-2 text-sm">
                      <span className="w-16 shrink-0 text-[10px] uppercase text-emerald-700">
                        {row.mealType}
                      </span>
                      <span className="flex-1 truncate">{ing.name}</span>
                      <input
                        type="number"
                        value={row.quantity}
                        min={0}
                        step={5}
                        onChange={(e) =>
                          setPlanRows((prev) =>
                            prev.map((r, i) =>
                              i === idx ? { ...r, quantity: Number(e.target.value) } : r,
                            ),
                          )
                        }
                        className="w-20 rounded-lg border border-emerald-200 px-2 py-1 text-right"
                      />
                      <span className="w-6 text-xs text-slate-500">{ing.unit}</span>
                      <button
                        onClick={() => setPlanRows((prev) => prev.filter((_, i) => i !== idx))}
                        className="text-slate-400 hover:text-rose-600"
                      >
                        ✕
                      </button>
                    </li>
                  );
                })}
                {planRows.length === 0 && (
                  <li className="py-3 text-center text-xs text-slate-500">
                    Nessun alimento aggiunto al piano.
                  </li>
                )}
              </ul>
            </div>

            <button
              onClick={savePatient}
              disabled={saving}
              className="w-full rounded-xl bg-emerald-600 px-4 py-2.5 font-semibold text-white transition hover:bg-emerald-700 disabled:bg-emerald-300"
            >
              Salva piano e genera codice
            </button>
            {pMsg && <p className="text-sm text-emerald-800">{pMsg}</p>}
          </section>

          <section className="space-y-4">
            <div className="card p-5">
              <h2 className="font-bold">Pazienti ({patients.length})</h2>
              <ul className="mt-3 space-y-2">
                {patients.map((p) => (
                  <li
                    key={p.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-emerald-100 bg-emerald-50/40 px-3 py-2"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{p.name}</p>
                      <p className="text-xs text-slate-500">
                        codice <strong className="text-emerald-700">{p.code}</strong> ·{" "}
                        {p.itemCount} alimenti {p.notes ? `· ${p.notes}` : ""}
                      </p>
                    </div>
                    <button
                      onClick={() => deletePatient(p.id)}
                      className="shrink-0 text-xs text-slate-400 underline hover:text-rose-600"
                    >
                      elimina
                    </button>
                  </li>
                ))}
                {patients.length === 0 && (
                  <li className="py-4 text-center text-sm text-slate-500">
                    Nessun paziente registrato.
                  </li>
                )}
              </ul>
            </div>

            <div className="card p-5">
              <h2 className="font-bold">Diario aderenza</h2>
              <p className="text-xs text-slate-500">Ultime ricette segnate come cucinate.</p>
              <ul className="mt-3 space-y-1 text-sm">
                {logs.map((log) => (
                  <li key={log.id} className="flex items-center justify-between gap-2">
                    <span>
                      {log.recipeEmoji} {log.recipeTitle}
                      <span className="ml-1 text-xs text-slate-500">
                        · {log.patientName ?? "anonimo"}
                      </span>
                    </span>
                    <span className="shrink-0 text-xs capitalize text-slate-400">
                      {log.mealType} ·{" "}
                      {new Date(log.cookedAt).toLocaleDateString("it-IT", {
                        day: "2-digit",
                        month: "2-digit",
                      })}
                    </span>
                  </li>
                ))}
                {logs.length === 0 && (
                  <li className="py-4 text-center text-sm text-slate-500">
                    Ancora nessuna ricetta cucinata.
                  </li>
                )}
              </ul>
            </div>
          </section>
        </div>
      )}

      {tab === "ricetta" && (
        <section className="card grid gap-4 p-5 lg:grid-cols-2">
          <div className="space-y-3">
            <h2 className="font-bold">Aggiungi una ricetta al ricettario</h2>
            <div className="flex gap-2">
              <input
                value={rEmoji}
                onChange={(e) => setREmoji(e.target.value)}
                className="w-16 rounded-xl border border-emerald-200 px-3 py-2 text-center text-sm"
              />
              <input
                value={rTitle}
                onChange={(e) => setRTitle(e.target.value)}
                placeholder="Titolo della ricetta"
                className="flex-1 rounded-xl border border-emerald-200 px-3 py-2 text-sm outline-none focus:border-emerald-500"
              />
            </div>
            <textarea
              value={rDesc}
              onChange={(e) => setRDesc(e.target.value)}
              placeholder="Breve descrizione"
              rows={2}
              className="w-full rounded-xl border border-emerald-200 px-3 py-2 text-sm outline-none focus:border-emerald-500"
            />
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <label className="flex items-center gap-2">
                ⏱️
                <input
                  type="number"
                  value={rMinutes}
                  min={1}
                  onChange={(e) => setRMinutes(Number(e.target.value))}
                  className="w-20 rounded-xl border border-emerald-200 px-2 py-1 text-right"
                />
                min
              </label>
              {MEALS.map((m) => (
                <button
                  key={m}
                  onClick={() =>
                    setRMeals((prev) =>
                      prev.includes(m) ? prev.filter((x) => x !== m) : [...prev, m],
                    )
                  }
                  className={`chip capitalize ${
                    rMeals.includes(m)
                      ? "border-emerald-600 bg-emerald-600 text-white"
                      : "border-emerald-200 bg-white"
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
            <input
              value={rTags}
              onChange={(e) => setRTags(e.target.value)}
              placeholder="Tag separati da virgola (es. veloce, vegetariano)"
              className="w-full rounded-xl border border-emerald-200 px-3 py-2 text-sm outline-none focus:border-emerald-500"
            />
            <textarea
              value={rSteps}
              onChange={(e) => setRSteps(e.target.value)}
              placeholder={"Procedimento: un passaggio per riga"}
              rows={6}
              className="w-full rounded-xl border border-emerald-200 px-3 py-2 text-sm outline-none focus:border-emerald-500"
            />
            <input
              value={rTip}
              onChange={(e) => setRTip(e.target.value)}
              placeholder="Consiglio del nutrizionista (facoltativo)"
              className="w-full rounded-xl border border-emerald-200 px-3 py-2 text-sm outline-none focus:border-emerald-500"
            />
          </div>

          <div className="space-y-3">
            <div className="rounded-xl border border-emerald-100 p-3">
              <span className="text-xs font-semibold uppercase text-emerald-700">
                Ingredienti (quantità di riferimento per 1 porzione)
              </span>
              <input
                value={rSearch}
                onChange={(e) => setRSearch(e.target.value)}
                placeholder="Cerca alimento…"
                className="mt-2 w-full rounded-xl border border-emerald-200 px-3 py-2 text-sm outline-none focus:border-emerald-500"
              />
              {searchList(rSearch).length > 0 && (
                <div className="mt-1 space-y-1">
                  {searchList(rSearch).map((ing) => (
                    <button
                      key={ing.id}
                      onClick={() => {
                        setRRows((prev) =>
                          prev.some((r) => r.ingredientId === ing.id)
                            ? prev
                            : [
                                ...prev,
                                {
                                  ingredientId: ing.id,
                                  baseQuantity: ing.isPantry ? 0 : 100,
                                  isQb: ing.isPantry,
                                  isOptional: false,
                                },
                              ],
                        );
                        setRSearch("");
                      }}
                      className="block w-full rounded-lg bg-slate-50 px-3 py-1.5 text-left text-sm hover:bg-emerald-50"
                    >
                      {ing.name}
                    </button>
                  ))}
                </div>
              )}
              <ul className="mt-2 space-y-1">
                {rRows.map((row, idx) => {
                  const ing = byId.get(row.ingredientId);
                  if (!ing) return null;
                  return (
                    <li key={row.ingredientId} className="flex items-center gap-2 text-sm">
                      <span className="flex-1 truncate">{ing.name}</span>
                      <input
                        type="number"
                        value={row.baseQuantity}
                        min={0}
                        step={5}
                        disabled={row.isQb}
                        onChange={(e) =>
                          setRRows((prev) =>
                            prev.map((r, i) =>
                              i === idx ? { ...r, baseQuantity: Number(e.target.value) } : r,
                            ),
                          )
                        }
                        className="w-16 rounded-lg border border-emerald-200 px-2 py-1 text-right disabled:bg-slate-100"
                      />
                      <label className="flex items-center gap-1 text-[11px]">
                        <input
                          type="checkbox"
                          checked={row.isQb}
                          onChange={(e) =>
                            setRRows((prev) =>
                              prev.map((r, i) =>
                                i === idx ? { ...r, isQb: e.target.checked } : r,
                              ),
                            )
                          }
                          className="h-3 w-3 accent-emerald-600"
                        />
                        q.b.
                      </label>
                      <label className="flex items-center gap-1 text-[11px]">
                        <input
                          type="checkbox"
                          checked={row.isOptional}
                          onChange={(e) =>
                            setRRows((prev) =>
                              prev.map((r, i) =>
                                i === idx ? { ...r, isOptional: e.target.checked } : r,
                              ),
                            )
                          }
                          className="h-3 w-3 accent-emerald-600"
                        />
                        facolt.
                      </label>
                      <button
                        onClick={() => setRRows((prev) => prev.filter((_, i) => i !== idx))}
                        className="text-slate-400 hover:text-rose-600"
                      >
                        ✕
                      </button>
                    </li>
                  );
                })}
                {rRows.length === 0 && (
                  <li className="py-3 text-center text-xs text-slate-500">
                    Aggiungi gli ingredienti della ricetta.
                  </li>
                )}
              </ul>
              <p className="mt-2 text-[11px] text-slate-500">
                <strong>q.b.</strong>: aromi e condimenti liberi, non devono essere nel piano.{" "}
                <strong>facolt.</strong>: usato solo se il paziente ce l&apos;ha nel piano.
              </p>
            </div>
            <button
              onClick={saveRecipe}
              disabled={saving}
              className="w-full rounded-xl bg-emerald-600 px-4 py-2.5 font-semibold text-white transition hover:bg-emerald-700 disabled:bg-emerald-300"
            >
              Pubblica ricetta
            </button>
            {rMsg && <p className="text-sm text-emerald-800">{rMsg}</p>}
          </div>
        </section>
      )}
    </div>
  );
}
