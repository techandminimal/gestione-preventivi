import { jsPDF } from "jspdf";
import type { Preventivo } from "@/types/preventive";
import type { Customer } from "@/types/customer";
import type { ModuleItem } from "@/schemas/preventive";
import { parseSignatureCertificate } from "@/lib/quote-signature";

const CATEGORY_LABEL: Record<NonNullable<ModuleItem["category"]>, string> = {
  infisso: "Infisso",
  sicurezza: "Sicurezza",
  complemento: "Complemento",
  posa: "Posa",
};

function sanitizePdfText(input?: string | null): string {
  if (!input) return "";
  return input
    .replace(/[\u00A0\u202F]/g, " ")
    .replace(/[—–]/g, "-")
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'");
}

function eurPdf(amount: number): string {
  const fixed = Math.abs(amount).toFixed(2);
  const [intPart, decPart] = fixed.split(".");
  const withDots = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${amount < 0 ? "- " : ""}EUR ${withDots},${decPart}`;
}

export function generatePreventivoPdfBuffer(
  preventivo: Preventivo,
  customer?: Customer | null
): Buffer {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = 210;
  const pageHeight = 297;
  const marginX = 16;
  const contentWidth = pageWidth - marginX * 2;
  let y = 18;

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > pageHeight - 18) {
      doc.addPage();
      y = 18;
    }
  };

  const companyName = sanitizePdfText(
    preventivo.companyName &&
      preventivo.companyName !== "Infissi & Design S.r.l." &&
      preventivo.companyName !== "Rossi Serramenti & Design" &&
      preventivo.companyName !== "SG Serramenti S.n.c."
      ? preventivo.companyName
      : "Aura Serramenti S.r.l."
  );

  const companyClaim = sanitizePdfText(
    preventivo.companyClaim &&
      preventivo.companyClaim !==
        "Fornitura & Posa Certificata Serramenti ad Alta Efficienza" &&
      preventivo.companyClaim !==
        "Fornitura & Posa Certificata Infissi ad Alta Efficienza Energetica" &&
      preventivo.companyClaim !==
        "di Sebastiani Giovanni & C. - Infissi, Grate e Serramenti su Misura"
      ? preventivo.companyClaim
      : "Infissi ad Alta Efficienza, Grate e Sistemi di Sicurezza su Misura"
  );

  const issuedAt = preventivo.createdAt
    ? new Date(preventivo.createdAt)
    : new Date();
  const validUntil = new Date(issuedAt.getTime() + 30 * 24 * 60 * 60 * 1000);

  const formatDate = (d: Date) =>
    sanitizePdfText(
      d.toLocaleDateString("it-IT", {
        day: "2-digit",
        month: "long",
        year: "numeric",
      })
    );

  // ================= INTESTAZIONE AZIENDALE =================
  doc.setFillColor(17, 17, 19);
  doc.rect(marginX, y, 10, 10, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text("AS", marginX + 5, y + 6.3, { align: "center" });

  doc.setTextColor(17, 17, 19);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text(companyName, marginX + 13, y + 4.5);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(90, 90, 98);
  doc.text(companyClaim, marginX + 13, y + 9);

  doc.setFontSize(8);
  doc.setTextColor(110, 110, 118);
  doc.text(
    "Via delle Industrie, 42 - 00100 Roma (RM) | Tel. 06 90001234",
    marginX + 13,
    y + 13.5
  );
  doc.text(
    "info@auraserramenti.it | www.auraserramenti.it",
    marginX + 13,
    y + 17.5
  );

  // Box destra Numero Preventivo
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(130, 130, 138);
  doc.text("PROPOSTA COMMERCIALE", pageWidth - marginX, y + 3.5, {
    align: "right",
  });

  doc.setFont("courier", "bold");
  doc.setFontSize(12);
  doc.setTextColor(17, 17, 19);
  doc.text(
    sanitizePdfText(preventivo.quoteNumber),
    pageWidth - marginX,
    y + 9,
    { align: "right" }
  );

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(100, 100, 108);
  doc.text(
    `Data emissione: ${formatDate(issuedAt)}`,
    pageWidth - marginX,
    y + 13.5,
    { align: "right" }
  );
  doc.text(
    `Validita offerta: ${formatDate(validUntil)} (30 gg)`,
    pageWidth - marginX,
    y + 17.5,
    { align: "right" }
  );

  y += 22;
  doc.setDrawColor(17, 17, 19);
  doc.setLineWidth(0.5);
  doc.line(marginX, y, pageWidth - marginX, y);
  y += 7;

  // ================= DESTINATARIO E CANTIERE =================
  const clientName = sanitizePdfText(customer?.name || "Committente");
  const clientContact = sanitizePdfText(
    preventivo.recipientContact || customer?.contactPerson || ""
  );
  const clientAddress = sanitizePdfText(
    preventivo.recipientAddress || customer?.address || "Da definire"
  );

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(130, 130, 138);
  doc.text("SPETT.LE COMMITTENTE", marginX, y);
  doc.text("LUOGO DI ESECUZIONE / CANTIERE", marginX + contentWidth / 2, y);
  y += 4.5;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.setTextColor(17, 17, 19);
  doc.text(clientName, marginX, y);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(40, 40, 45);
  const addrLines = doc.splitTextToSize(clientAddress, contentWidth / 2 - 4);
  doc.text(addrLines, marginX + contentWidth / 2, y);

  let leftY = y + 4.5;
  if (clientContact) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(80, 80, 88);
    doc.text(clientContact, marginX, leftY);
    leftY += 4.2;
  }
  if (customer?.vatNumber) {
    doc.setFont("courier", "normal");
    doc.setFontSize(8);
    doc.setTextColor(100, 100, 108);
    doc.text(
      `C.F. / P.IVA: ${sanitizePdfText(customer.vatNumber)}`,
      marginX,
      leftY
    );
    leftY += 4.2;
  }

  let rightY = y + addrLines.length * 4.2;
  if (customer?.phone) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(100, 100, 108);
    doc.text(
      `Tel. ${sanitizePdfText(customer.phone)}`,
      marginX + contentWidth / 2,
      rightY
    );
    rightY += 4.2;
  }

  y = Math.max(leftY, rightY) + 4;

  const drawSectionHeader = (num: string, title: string) => {
    ensureSpace(14);
    doc.setDrawColor(220, 220, 225);
    doc.setLineWidth(0.25);
    doc.line(marginX, y, pageWidth - marginX, y);
    y += 5;
    doc.setFont("courier", "normal");
    doc.setFontSize(8);
    doc.setTextColor(140, 140, 148);
    doc.text(num, marginX, y);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(17, 17, 19);
    doc.text(title.toUpperCase(), marginX + 7, y);
    y += 5;
  };

  // ================= 01 OGGETTO DELL'INTERVENTO =================
  const objectiveText = sanitizePdfText(
    preventivo.objective ||
      "Fornitura su misura e posa in opera qualificata di nuovi serramenti ad alta efficienza termoacustica, comprensiva di smontaggio e smaltimento dei vecchi telai e sigillatura perimetrale certificata."
  );

  drawSectionHeader("01", "Oggetto dell'intervento");
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(55, 55, 62);
  const objLines = doc.splitTextToSize(objectiveText, contentWidth);
  doc.text(objLines, marginX, y);
  y += objLines.length * 4.3 + 4;

  // ================= 02 ABACO VANI E SPECIFICHE =================
  drawSectionHeader("02", "Abaco vani, specifiche tecniche e sicurezza");

  const modules: ModuleItem[] = Array.isArray(preventivo.modules)
    ? (preventivo.modules as ModuleItem[])
    : [];

  // Header tabella
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(110, 110, 118);
  doc.text("VANO / SPECIFICHE TECNICHE", marginX, y);
  doc.text("QTA", marginX + 118, y, { align: "right" });
  doc.text("PREZZO UNIT.", marginX + 147, y, { align: "right" });
  doc.text("IMPORTO", pageWidth - marginX, y, { align: "right" });
  y += 2;
  doc.setDrawColor(180, 180, 188);
  doc.setLineWidth(0.3);
  doc.line(marginX, y, pageWidth - marginX, y);
  y += 4.5;

  const descColWidth = 108;

  for (const m of modules) {
    const qty = m.quantity ?? 1;
    const hasPrice = typeof m.unitPrice === "number";
    const rowTotal = hasPrice ? (m.unitPrice ?? 0) * qty : null;

    const titleParts = [
      m.code ? `[${sanitizePdfText(m.code)}]` : "",
      sanitizePdfText(m.name),
      m.category ? `(${CATEGORY_LABEL[m.category]})` : "",
    ]
      .filter(Boolean)
      .join(" ");

    const detailLines: string[] = [];
    if (m.dimensions || m.openingType) {
      detailLines.push(
        [
          m.dimensions ? `Misure: ${sanitizePdfText(m.dimensions)}` : "",
          m.openingType ? `Apertura: ${sanitizePdfText(m.openingType)}` : "",
        ]
          .filter(Boolean)
          .join(" | ")
      );
    }
    if (m.materialProfile) {
      detailLines.push(`Profilo: ${sanitizePdfText(m.materialProfile)}`);
    }
    if (m.glassType) {
      detailLines.push(`Vetro: ${sanitizePdfText(m.glassType)}`);
    }
    if (m.finishColor || m.accessories) {
      detailLines.push(
        [
          m.finishColor ? `Finitura: ${sanitizePdfText(m.finishColor)}` : "",
          m.accessories ? `Accessori: ${sanitizePdfText(m.accessories)}` : "",
        ]
          .filter(Boolean)
          .join(" | ")
      );
    }
    if (!m.materialProfile && !m.glassType && m.description) {
      detailLines.push(sanitizePdfText(m.description));
    }
    if (m.practicalBenefit) {
      detailLines.push(`Prestazioni: ${sanitizePdfText(m.practicalBenefit)}`);
    }

    const wrappedTitle = doc.splitTextToSize(titleParts, descColWidth);
    const wrappedDetails = detailLines.flatMap((line) =>
      doc.splitTextToSize(line, descColWidth)
    );
    const rowHeight =
      wrappedTitle.length * 4.2 + wrappedDetails.length * 3.8 + 4;

    ensureSpace(rowHeight + 2);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(17, 17, 19);
    doc.text(wrappedTitle, marginX, y);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(60, 60, 68);
    doc.text(hasPrice ? String(qty) : "-", marginX + 118, y, {
      align: "right",
    });
    doc.text(
      hasPrice ? eurPdf(m.unitPrice ?? 0) : "-",
      marginX + 147,
      y,
      { align: "right" }
    );

    doc.setFont("helvetica", "bold");
    doc.setTextColor(17, 17, 19);
    doc.text(
      rowTotal !== null ? eurPdf(rowTotal) : "-",
      pageWidth - marginX,
      y,
      { align: "right" }
    );

    let subY = y + wrappedTitle.length * 4.2;
    if (wrappedDetails.length > 0) {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(95, 95, 105);
      doc.text(wrappedDetails, marginX, subY);
      subY += wrappedDetails.length * 3.8;
    }

    y = subY + 2.5;
    doc.setDrawColor(235, 235, 240);
    doc.setLineWidth(0.2);
    doc.line(marginX, y, pageWidth - marginX, y);
    y += 4;
  }

  const modulesSubtotal = modules.reduce((acc, m) => {
    if (typeof m.unitPrice === "number") {
      return acc + m.unitPrice * (m.quantity ?? 1);
    }
    return acc;
  }, 0);

  const fornituraVal =
    parseFloat(preventivo.setupFee || preventivo.totalAmount || "0") ||
    modulesSubtotal ||
    0;
  const posaVal =
    parseFloat(preventivo.installationFee || preventivo.monthlyFee || "0") || 0;

  if (posaVal > 0) {
    ensureSpace(16);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(17, 17, 19);
    doc.text(
      "[POSA] Posa in Opera Qualificata, Smaltimento e Materiali",
      marginX,
      y
    );
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.text("1", marginX + 118, y, { align: "right" });
    doc.text(eurPdf(posaVal), marginX + 147, y, { align: "right" });
    doc.setFont("helvetica", "bold");
    doc.text(eurPdf(posaVal), pageWidth - marginX, y, { align: "right" });

    y += 4.2;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(95, 95, 105);
    const posaDesc = doc.splitTextToSize(
      "Smontaggio vecchi telai e trasporto a discarica autorizzata; posa certificata a norma UNI 11673 e collaudo finale.",
      descColWidth
    );
    doc.text(posaDesc, marginX, y);
    y += posaDesc.length * 3.8 + 4;
  }

  // ================= 03 TEMPISTICHE =================
  const timelineLines = sanitizePdfText(
    preventivo.timeline ||
      "Rilievo misure esecutivo in cantiere con tecnico specializzato\nProduzione su misura e controllo qualita in stabilimento (3-4 settimane)\nPosa in opera certificata (norma UNI 11673) e smaltimento vecchi infissi"
  )
    .split("\n")
    .map((l) => l.replace(/^\s*Fase\s*\d+\s*:\s*/i, "").trim())
    .filter(Boolean);

  drawSectionHeader("03", "Tempistiche di produzione e consegna");
  for (let i = 0; i < timelineLines.length; i++) {
    ensureSpace(7);
    doc.setFont("courier", "normal");
    doc.setFontSize(8);
    doc.setTextColor(130, 130, 138);
    doc.text(`FASE ${String(i + 1).padStart(2, "0")}`, marginX, y);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(55, 55, 62);
    const wrappedLine = doc.splitTextToSize(timelineLines[i], contentWidth - 20);
    doc.text(wrappedLine, marginX + 20, y);
    y += wrappedLine.length * 4.2 + 1.5;
  }
  y += 2;

  // ================= 04 RIEPILOGO ECONOMICO E CONDIZIONI =================
  drawSectionHeader(
    "04",
    "Condizioni fiscali, pagamento e riepilogo economico"
  );
  ensureSpace(48);

  const lordoImponibile = fornituraVal + posaVal;
  const discountRate = preventivo.discountRate
    ? parseFloat(preventivo.discountRate)
    : 0;
  const scontoVal =
    parseFloat(preventivo.discountAmount || "0") ||
    (discountRate > 0 ? (lordoImponibile * discountRate) / 100 : 0);
  const imponibileTotale = Math.max(0, lordoImponibile - scontoVal);
  const vatRate = 10;
  const ivaVal = (imponibileTotale * vatRate) / 100;
  const totaleConIva = imponibileTotale + ivaVal;
  const deductionRate = preventivo.taxDeductionRate ?? 50;
  const taxSavings = (totaleConIva * deductionRate) / 100;
  const netCost = totaleConIva - taxSavings;

  const paymentTermsText = sanitizePdfText(
    preventivo.paymentTerms ||
      "30% alla conferma dell'ordine e rilievo misure esecutivo, 40% alla consegna dei materiali, 30% a saldo ad ultimazione posa e collaudo."
  );

  const startSummaryY = y;

  // Colonna sinistra: condizioni
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(17, 17, 19);
  doc.text("Termini di pagamento", marginX, y);
  y += 4;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(75, 75, 82);
  const payLines = doc.splitTextToSize(paymentTermsText, 85);
  doc.text(payLines, marginX, y);
  y += payLines.length * 3.8 + 3;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(17, 17, 19);
  doc.text("Garanzie e conformita", marginX, y);
  y += 4;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(75, 75, 82);
  const garLines = doc.splitTextToSize(
    "Serramenti marcati CE (EN 14351-1). Posa eseguita secondo norma UNI 11673. Offerta valida 30 giorni.",
    85
  );
  doc.text(garLines, marginX, y);
  y += garLines.length * 3.8 + 3;

  const notesText = preventivo.notes ? sanitizePdfText(preventivo.notes.trim()) : "";
  if (notesText) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(17, 17, 19);
    doc.text("Note e condizioni speciali", marginX, y);
    y += 4;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(75, 75, 82);
    const noteLines = doc.splitTextToSize(notesText, 85);
    doc.text(noteLines, marginX, y);
    y += noteLines.length * 3.8 + 2;
  }
  const leftEndSummaryY = y;

  // Colonna destra: quadro economico
  let boxY = startSummaryY;
  const boxX = marginX + 92;
  const boxW = contentWidth - 92;

  doc.setDrawColor(215, 215, 222);
  doc.setFillColor(250, 250, 252);
  const boxHeight = (deductionRate > 0 ? 44 : 30) + (scontoVal > 0 ? 11 : 0);
  doc.rect(boxX, boxY - 3, boxW, boxHeight, "FD");

  const drawPriceRow = (
    label: string,
    val: string,
    bold = false,
    highlight = false
  ) => {
    doc.setFont("helvetica", bold ? "bold" : "normal");
    doc.setFontSize(bold ? 9.5 : 8.5);
    if (highlight) {
      doc.setTextColor(4, 120, 87);
    } else {
      doc.setTextColor(bold ? 17 : 70, bold ? 17 : 70, bold ? 19 : 78);
    }
    doc.text(label, boxX + 3, boxY + 2);
    doc.text(val, boxX + boxW - 3, boxY + 2, { align: "right" });
    boxY += 5.5;
  };

  drawPriceRow("Fornitura serramenti", eurPdf(fornituraVal));
  if (posaVal > 0) {
    drawPriceRow("Posa in opera e smaltimento", eurPdf(posaVal));
  }
  if (scontoVal > 0) {
    drawPriceRow("Subtotale lordo", eurPdf(lordoImponibile));
    drawPriceRow(
      `Sconto commerciale${discountRate > 0 ? ` (${discountRate}%)` : ""}`,
      `- ${eurPdf(scontoVal)}`,
      false,
      true
    );
  }
  drawPriceRow("Totale Imponibile", eurPdf(imponibileTotale), true);
  drawPriceRow(`IVA ${vatRate}% (agevolata stimata)`, eurPdf(ivaVal));
  drawPriceRow("TOTALE DOCUMENTO (IVA incl.)", eurPdf(totaleConIva), true);

  if (deductionRate > 0) {
    boxY += 1;
    drawPriceRow(
      `Recupero IRPEF ${deductionRate}% (10 anni)`,
      `- ${eurPdf(taxSavings)}`,
      false,
      true
    );
    drawPriceRow(
      "Spesa netta stimata post-recupero",
      eurPdf(netCost),
      true
    );
  }

  y = Math.max(leftEndSummaryY, boxY) + 10;

  // ================= FIRME E CERTIFICATO EIDAS =================
  ensureSpace(38);
  doc.setDrawColor(210, 210, 218);
  doc.line(marginX, y, pageWidth - marginX, y);
  y += 6;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(100, 100, 108);
  doc.text(`Per ${companyName}`, marginX, y);
  doc.text(
    "Per accettazione ordine - Il Committente",
    marginX + contentWidth / 2 + 6,
    y
  );

  const signatureCert = parseSignatureCertificate(preventivo.pdfUrl);

  if (
    signatureCert?.decision === "accepted" &&
    signatureCert.signatureDataUrl?.startsWith("data:image/png;base64,")
  ) {
    try {
      doc.addImage(
        signatureCert.signatureDataUrl,
        "PNG",
        marginX + contentWidth / 2 + 6,
        y + 1,
        45,
        12
      );
    } catch {
      // ignore image decode error
    }
  }

  y += 15;
  doc.setDrawColor(180, 180, 188);
  doc.line(marginX, y, marginX + contentWidth / 2 - 6, y);
  doc.line(marginX + contentWidth / 2 + 6, y, pageWidth - marginX, y);
  y += 4;

  doc.setFontSize(7);
  doc.setTextColor(130, 130, 138);
  doc.text("TIMBRO E FIRMA", marginX, y);

  if (signatureCert?.decision === "accepted") {
    doc.setTextColor(17, 17, 19);
    doc.setFont("helvetica", "bold");
    doc.text(
      `${sanitizePdfText(signatureCert.signerName)} - Firmato il ${new Date(
        signatureCert.signedAt
      ).toLocaleString("it-IT")}`,
      marginX + contentWidth / 2 + 6,
      y
    );
    y += 6;
    ensureSpace(18);
    doc.setFillColor(245, 247, 250);
    doc.setDrawColor(210, 215, 220);
    doc.rect(marginX, y, contentWidth, 14, "FD");
    doc.setFont("courier", "bold");
    doc.setFontSize(7);
    doc.setTextColor(4, 120, 87);
    doc.text(
      "CERTIFICATO DI FIRMA ELETTRONICA SEMPLICE (Reg. UE eIDAS 910/2014)",
      marginX + 3,
      y + 4
    );
    doc.setFont("courier", "normal");
    doc.setTextColor(60, 60, 68);
    doc.text(
      `Firmatario: ${sanitizePdfText(signatureCert.signerName)} (${sanitizePdfText(
        signatureCert.signerEmail || customer?.email
      )}) | OTP Email Verificato | IP: ${sanitizePdfText(signatureCert.signerIp)}`,
      marginX + 3,
      y + 8
    );
  } else {
    doc.text("FIRMA E DATA", marginX + contentWidth / 2 + 6, y);
  }

  const arrayBuf = doc.output("arraybuffer");
  return Buffer.from(arrayBuf);
}
