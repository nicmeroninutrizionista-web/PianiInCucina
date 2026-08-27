"use client";

import { useState } from "react";
import type { ParsePlanResult, ParsedPlanItem } from "@/lib/planParser";
import type { WeeklyMenu } from "@/lib/recipeGenerator";

export function PdfUploader({
  onPlanLoaded,
}: {
  onPlanLoaded: (result: {
    result: ParsePlanResult;
    weeklyMenu?: WeeklyMenu;
    selectedMealItems?: ParsedPlanItem[];
  }) => void;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [textMode, setTextMode] = useState(false);
  const [customText, setCustomText] = useState("");
  const [parsedData, setParsedData] = useState<{
    result: ParsePlanResult;
    weeklyMenu?: WeeklyMenu;
  } | null>(null);

  async function processPdf(targetFile: File | Blob) {
    setLoading(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append("file", targetFile, "piano-nutrizionale.pdf");

      const res = await fetch("/api/parse-plan", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Impossibile elaborare il PDF");
      }

      setParsedData({
        result: {
          sections: data.sections,
          allItems: data.allItems,
          patientName: data.patientName,
          detectedCount: data.detectedCount,
        },
        weeklyMenu: data.weeklyMenu,
      });

      onPlanLoaded({
        result: {
          sections: data.sections,
          allItems: data.allItems,
          patientName: data.patientName,
          detectedCount: data.detectedCount,
        },
        weeklyMenu: data.weeklyMenu,
      });
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Errore durante la lettura del PDF. Prova a incollare il testo direttamente.",
      );
    } finally {
      setLoading(false);
    }
  }

  async function processText() {
    if (!customText.trim()) {
      setError("Inserisci il testo del tuo piano nutrizionale");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/parse-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: customText }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Impossibile elaborare il testo");
      }

      setParsedData({
        result: {
          sections: data.sections,
          allItems: data.allItems,
          patientName: data.patientName,
          detectedCount: data.detectedCount,
        },
        weeklyMenu: data.weeklyMenu,
      });

      onPlanLoaded({
        result: {
          sections: data.sections,
          allItems: data.allItems,
          patientName: data.patientName,
          detectedCount: data.detectedCount,
        },
        weeklyMenu: data.weeklyMenu,
      });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Errore durante l'elaborazione del testo");
    } finally {
      setLoading(false);
    }
  }

  async function loadSamplePdf() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/sample-piano-nutrizionale.pdf");
      const blob = await res.blob();
      await processPdf(blob);
    } catch {
      setError("Impossibile caricare il PDF di prova");
      setLoading(false);
    }
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const selected = e.target.files?.[0];
    if (selected) {
      setFile(selected);
      processPdf(selected);
    }
  }

  function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    const dropped = e.dataTransfer.files?.[0];
    if (dropped && dropped.type.includes("pdf")) {
      setFile(dropped);
      processPdf(dropped);
    } else {
      setError("Trascina un file PDF valido.");
    }
  }

  return (
    <div className="card space-y-4 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-100/80 pb-3">
        <div>
          <h3 className="text-base font-bold text-slate-900">
            📄 Carica il PDF del tuo Piano Nutrizionale
          </h3>
          <p className="text-xs text-slate-600">
            Estrae gli alimenti e le grammature dal documento e genera ricette e menù settimanali.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setTextMode(!textMode)}
            className="rounded-xl border border-emerald-200 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-50"
          >
            {textMode ? "Torna a Carica PDF" : "Incolla testo invece del PDF"}
          </button>
        </div>
      </div>

      {!textMode ? (
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
          className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-emerald-300 bg-emerald-50/30 p-8 text-center transition hover:border-emerald-500 hover:bg-emerald-50/50"
        >
          <div className="text-4xl">📥</div>
          <p className="mt-2 text-sm font-bold text-slate-800">
            {file ? file.name : "Trascina qui il file PDF del tuo nutrizionista"}
          </p>
          <p className="mt-1 text-xs text-slate-500">oppure clicca per selezionarlo dal dispositivo</p>

          <label className="mt-4 cursor-pointer rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700">
            Sfoglia file PDF
            <input
              type="file"
              accept=".pdf,application/pdf"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>

          <div className="mt-4 flex items-center gap-2">
            <span className="text-xs text-slate-400">oppure</span>
            <button
              onClick={loadSamplePdf}
              disabled={loading}
              className="rounded-lg border border-emerald-300 bg-white px-3 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-50 disabled:opacity-50"
            >
              📄 Prova subito con il PDF dimostrativo
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <textarea
            value={customText}
            onChange={(e) => setCustomText(e.target.value)}
            rows={6}
            placeholder={`Incolla qui il testo del tuo piano nutrizionale, ad esempio:\n\nPRANZO:\n- Pasta integrale 80g\n- Petto di pollo 140g\n- Zucchine 200g\n- Olio extravergine 15g\n\nCENA:\n- Salmone fresco 150g\n- Pane integrale 60g\n- Broccoli 200g`}
            className="w-full rounded-xl border border-emerald-200 bg-white p-3 text-xs outline-none focus:border-emerald-500"
          />
          <button
            onClick={processText}
            disabled={loading}
            className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-emerald-700 disabled:opacity-50"
          >
            {loading ? "Elaborazione in corso..." : "Estrai alimenti e genera ricette"}
          </button>
        </div>
      )}

      {loading && (
        <div className="flex items-center justify-center gap-2 rounded-xl bg-emerald-50 p-4 text-xs font-semibold text-emerald-800">
          <span className="animate-spin text-lg">⏳</span>
          <span>
            Analisi del documento ed estrazione degli ingredienti con grammature in corso…
          </span>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
          ⚠️ {error}
        </div>
      )}

      {parsedData && !loading && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                Piano estratto con successo!
              </span>
              <p className="text-xs text-slate-600">
                Trovati <strong>{parsedData.result.detectedCount} alimenti</strong> con grammature
                esatte {parsedData.result.patientName ? `per ${parsedData.result.patientName}` : ""}.
              </p>
            </div>
            <span className="rounded-full bg-emerald-600 px-3 py-1 text-xs font-bold text-white">
              ✓ Pronto per generare
            </span>
          </div>

          <div className="mt-3 grid gap-2 sm:grid-cols-2 md:grid-cols-4">
            {parsedData.result.sections.map((sec) => (
              <div key={sec.label} className="rounded-xl border border-emerald-100 bg-white p-2.5">
                <div className="text-xs font-bold capitalize text-emerald-900">{sec.label}</div>
                <div className="mt-1 text-[11px] text-slate-500">{sec.items.length} alimenti</div>
                <ul className="mt-1 text-[11px] text-slate-700 line-clamp-2">
                  {sec.items.map((i) => `${i.name} (${i.quantity}${i.unit})`).join(", ")}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
