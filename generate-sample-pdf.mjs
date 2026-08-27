import { PDFDocument, rgb, StandardFonts } from "pdf-lib";
import fs from "node:fs";
import path from "node:path";

async function generateSamplePdf() {
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([595, 842]); // A4
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const primaryColor = rgb(0.08, 0.55, 0.35); // Emerald
  const darkColor = rgb(0.1, 0.12, 0.15);
  const mutedColor = rgb(0.4, 0.45, 0.5);

  let y = 800;

  // Header
  page.drawText("STUDIO DI NUTRIZIONE CLINICA E BIOLOGIA", {
    x: 40,
    y,
    size: 10,
    font: fontBold,
    color: primaryColor,
  });
  y -= 16;
  page.drawText("Dott. Biologo Nutrizionista - Piano Alimentare Personalizzato", {
    x: 40,
    y,
    size: 14,
    font: fontBold,
    color: darkColor,
  });
  y -= 14;
  page.drawText("Paziente: Marco Rossi | Fabbisogno: 1750 kcal | Distribuzione su 4 pasti", {
    x: 40,
    y,
    size: 9,
    font,
    color: mutedColor,
  });

  y -= 25;
  page.drawLine({
    start: { x: 40, y },
    end: { x: 555, y },
    thickness: 1,
    color: rgb(0.85, 0.9, 0.88),
  });

  const sections = [
    {
      title: "COLAZIONE (ore 07:30 - 08:30)",
      items: [
        "- Fiocchi d'avena integrali: 50 g (in alternativa: Pane integrale 60 g)",
        "- Latte parzialmente scremato: 200 ml (oppure Bevanda di soia 200 ml o Yogurt greco 0% 150 g)",
        "- Mirtilli o Fragole fresche: 80 g (oppure Banana 100 g o Mela 150 g)",
        "- Mandorle o Noci: 15 g",
        "- Cannella o Cacao amaro: q.b.",
      ],
    },
    {
      title: "SPUNTINO MATTINA / POMERIGGIO",
      items: [
        "- Yogurt greco 0%: 170 g (oppure Ricotta fresca 80 g)",
        "- Mela o Pera fresca: 150 g",
        "- Noci o Mandorle: 15 g (oppure Cioccolato fondente 85% 15 g)",
      ],
    },
    {
      title: "PRANZO (Esempio Lunedì / Mercoledì / Venerdì)",
      items: [
        "- Pasta di semola o integrale: 80 g (in alternativa: Riso basmati 80 g, Farro 70 g, Quinoa 70 g, Patate 250 g)",
        "- Fonte proteica a scelta:",
        "    * Tonno al naturale: 80 g",
        "    * Petto di pollo ai ferri: 140 g",
        "    * Ceci o Lenticchie lessate: 150 g",
        "    * Mozzarella fresca: 80 g",
        "- Verdura di stagione (Zucchine, Pomodorini, Spinaci, Broccoli): 200 g",
        "- Olio extravergine d'oliva: 15 g (circa 1 cucchiaio e mezzo)",
        "- Aromi liberi: Aglio, Basilico, Prezzemolo, Origano, Peperoncino, Limone",
      ],
    },
    {
      title: "CENA (Esempio Martedì / Giovedì / Sabato / Domenica)",
      items: [
        "- Fonte proteica principale:",
        "    * Salmone fresco al vapore/forno: 150 g",
        "    * Fesa di tacchino: 140 g",
        "    * Merluzzo o Orata: 200 g",
        "    * Uova: 2 uova intere (120 g)",
        "- Carboidrato di accompagnamento:",
        "    * Pane integrale: 60 g (in alternativa: Patate al forno 200 g)",
        "- Verdura a volontà (minimo 200 g): Carote, Zucchine, Finocchi, Asparagi, Insalata mista",
        "- Olio extravergine d'oliva: 15 g",
        "- Erbe aromatiche e spezie: Rosmarino, Curcuma, Pepe nero, Limone q.b.",
      ],
    },
  ];

  y -= 15;

  for (const s of sections) {
    page.drawText(s.title, {
      x: 40,
      y,
      size: 11,
      font: fontBold,
      color: primaryColor,
    });
    y -= 14;

    for (const item of s.items) {
      page.drawText(item, {
        x: 45,
        y,
        size: 9.5,
        font,
        color: darkColor,
      });
      y -= 13;
    }
    y -= 10;
  }

  y -= 10;
  page.drawText("NOTE DEL NUTRIZIONISTA:", {
    x: 40,
    y,
    size: 10,
    font: fontBold,
    color: darkColor,
  });
  y -= 12;
  page.drawText(
    "Utilizzare sempre l'olio extravergine a crudo o aggiunto a fine cottura quando possibile. Mantenere l'idratazione ad almeno 2 litri d'acqua al giorno.",
    {
      x: 40,
      y,
      size: 8.5,
      font,
      color: mutedColor,
    },
  );

  const pdfBytes = await pdfDoc.save();
  const destDir = path.join(process.cwd(), "public");
  if (!fs.existsSync(destDir)) {
    fs.mkdirSync(destDir, { recursive: true });
  }
  fs.writeFileSync(path.join(destDir, "sample-piano-nutrizionale.pdf"), pdfBytes);
  console.log("Sample PDF created successfully!");
}

generateSamplePdf().catch(console.error);
