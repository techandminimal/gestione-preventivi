"use client";

import React, { useState } from "react";
import { Preventivo } from "@/types/preventive";
import { Customer } from "@/types/customer";
import { ModuleItem } from "@/schemas/preventive";
import { useSendEmail } from "@/hooks/queries/use-emails";
import { parseSignatureCertificate } from "@/lib/quote-signature";
import { IconEdit, IconMail, IconPrinter, IconX } from "@/components/ui/icons";

interface PreventivoDocumentProps {
  preventivo: Preventivo;
  customer?: Customer;
  onClose?: () => void;
  onEdit?: () => void;
  inline?: boolean;
}

const eur = (n: number) =>
  n.toLocaleString("it-IT", { style: "currency", currency: "EUR" });

const CATEGORY_LABEL: Record<NonNullable<ModuleItem["category"]>, string> = {
  infisso: "Infisso",
  sicurezza: "Sicurezza",
  complemento: "Complemento",
  posa: "Posa",
};

function Section({
  n,
  title,
  children,
}: {
  n: number;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="py-5 border-t border-neutral-200 break-inside-avoid">
      <div className="flex items-baseline gap-3 mb-3">
        <span className="text-[10px] font-mono text-neutral-400 tabular-nums">
          {String(n).padStart(2, "0")}
        </span>
        <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-900">
          {title}
        </h3>
      </div>
      {children}
    </section>
  );
}

const DEFAULT_DEMO_MODULES: ModuleItem[] = [
  {
    code: "V01",
    category: "infisso",
    name: "Zona Giorno — Finestra 2 Ante",
    dimensions: "120 × 140 cm",
    openingType: "Battente + Anta-ribalta",
    materialProfile: "PVC 76 mm 5 camere Classe A",
    glassType: "Doppio vetro 4/16/4 B.E. + Argon, canalina warm-edge",
    finishColor: "Bianco Satinato",
    accessories: "Maniglia Hoppe Secustik, microventilazione, controtelaio termico",
    description:
      "Infisso ad alta tenuta termoacustica con ferramenta a nastro perimetrale.",
    practicalBenefit: "Uw 1,1 W/m²K · Abbattimento acustico 38 dB",
    quantity: 2,
    unitPrice: 1150,
  },
  {
    code: "V01.A",
    category: "complemento",
    parentCode: "V01",
    name: "Zanzariera Plissettata Laterale",
    dimensions: "120 × 140 cm",
    openingType: "Scorrimento laterale frizionato",
    materialProfile: "Alluminio estruso guida bassa 4 mm",
    finishColor: "Bianco RAL 9010",
    accessories: "Rete plissettata nera ad alta visibilità",
    description: "Complemento abbinato al vano V01.",
    practicalBenefit: "Ingombro ridotto · Facile pulizia",
    quantity: 2,
    unitPrice: 180,
  },
  {
    code: "V02",
    category: "infisso",
    name: "Zona Notte — Portafinestra 2 Ante",
    dimensions: "140 × 230 cm",
    openingType: "Battente + Anta-ribalta",
    materialProfile: "PVC 76 mm 5 camere, soglia ribassata H 20 mm",
    glassType: "Stratificato di sicurezza 33.1/14/33.1 B.E. + Argon",
    finishColor: "Bianco Satinato",
    accessories: "Soglia a taglio termico antinciampo, maniglia con chiave",
    description:
      "Portafinestra di sicurezza senza barriere architettoniche.",
    practicalBenefit: "Vetro antinfortunio · Zero spifferi",
    quantity: 1,
    unitPrice: 1790,
  },
  {
    code: "V02.A",
    category: "sicurezza",
    parentCode: "V02",
    name: "Avvolgibile Coibentato Motorizzato",
    dimensions: "140 × 230 cm",
    openingType: "Motorizzato con radiocomando",
    materialProfile: "Alluminio alta densità coibentato",
    finishColor: "Grigio Chiaro",
    accessories: "Motore tubolare 40 Nm, telecomando monocanale, catenaccioli",
    description: "Sistema oscurante e di protezione abbinato al vano V02.",
    practicalBenefit: "Schermatura solare estiva · Comfort automatizzato",
    quantity: 1,
    unitPrice: 650,
  },
];

export function PreventivoDocument({
  preventivo,
  customer,
  onClose,
  onEdit,
  inline = false,
}: PreventivoDocumentProps) {
  const [vatRate, setVatRate] = useState<10 | 22>(10);
  const [eneaIncluded, setEneaIncluded] = useState(true);
  const [emailStatusMsg, setEmailStatusMsg] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const sendEmailMutation = useSendEmail();

  const handleSendEmail = () => {
    setEmailStatusMsg(null);
    sendEmailMutation.mutate(
      {
        preventiveId: preventivo.id,
        commercialId: preventivo.commercialId,
        destinatario: customer?.email,
        emailType: preventivo.status === "sent" ? "followup" : "initial_quote",
        status: "queued",
      },
      {
        onSuccess: (created) => {
          if (created.status === "sent") {
            setEmailStatusMsg({
              type: "success",
              text: `Email inviata a ${created.destinatario}`,
            });
          } else {
            setEmailStatusMsg({
              type: "error",
              text: "Invio email non riuscito (verifica configurazione Brevo)",
            });
          }
        },
        onError: () => {
          setEmailStatusMsg({
            type: "error",
            text: "Errore durante l'invio dell'email",
          });
        },
      }
    );
  };
  const modules: ModuleItem[] =
    Array.isArray(preventivo.modules) && preventivo.modules.length > 0
      ? (preventivo.modules as ModuleItem[])
      : DEFAULT_DEMO_MODULES;

  const issuedAt = new Date(preventivo.createdAt);
  const validUntil = new Date(issuedAt.getTime() + 30 * 24 * 60 * 60 * 1000);

  const formatDate = (d: Date) =>
    d.toLocaleDateString("it-IT", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });

  const modulesSubtotal = modules.reduce((acc, m) => {
    if (typeof m.unitPrice === "number") {
      return acc + m.unitPrice * (m.quantity ?? 1);
    }
    return acc;
  }, 0);

  const hasItemizedPrices = modules.some((m) => typeof m.unitPrice === "number");
  const fornituraVal =
    parseFloat(preventivo.setupFee || preventivo.totalAmount || "0") ||
    modulesSubtotal ||
    5800;
  const posaVal = parseFloat(
    preventivo.installationFee || preventivo.monthlyFee || "0"
  );
  const lordoImponibile = fornituraVal + posaVal;
  const discountRate = preventivo.discountRate
    ? parseFloat(preventivo.discountRate)
    : 0;
  const scontoVal =
    parseFloat(preventivo.discountAmount || "0") ||
    (discountRate > 0 ? (lordoImponibile * discountRate) / 100 : 0);
  const imponibileTotale = Math.max(0, lordoImponibile - scontoVal);
  const ivaVal = (imponibileTotale * vatRate) / 100;
  const totaleConIva = imponibileTotale + ivaVal;

  const deductionRate = preventivo.taxDeductionRate ?? 50;
  const taxSavings = (totaleConIva * deductionRate) / 100;
  const annualTaxSaving = taxSavings / 10;
  const netCost = totaleConIva - taxSavings;

  const clientName = customer?.name || "Sig. Marco Rossi";
  const clientAddress =
    preventivo.recipientAddress ||
    customer?.address ||
    "Via Tiburtina, 412 - 00159 Roma (RM)";
  const clientContact =
    preventivo.recipientContact ||
    customer?.contactPerson ||
    "C.A. Sig. Marco Rossi (Committente)";

  const companyName =
    preventivo.companyName &&
    preventivo.companyName !== "Infissi & Design S.r.l." &&
    preventivo.companyName !== "Rossi Serramenti & Design" &&
    preventivo.companyName !== "SG Serramenti S.n.c."
      ? preventivo.companyName
      : "Aura Serramenti S.r.l.";

  const companyClaim =
    preventivo.companyClaim &&
    preventivo.companyClaim !==
      "Fornitura & Posa Certificata Serramenti ad Alta Efficienza" &&
    preventivo.companyClaim !==
      "Fornitura & Posa Certificata Infissi ad Alta Efficienza Energetica" &&
    preventivo.companyClaim !==
      "di Sebastiani Giovanni & C. · Infissi, Grate e Serramenti su Misura"
      ? preventivo.companyClaim
      : "Infissi ad Alta Efficienza, Grate e Sistemi di Sicurezza su Misura";

  const objectiveText =
    preventivo.objective ||
    "Fornitura su misura e posa in opera qualificata di nuovi serramenti ad alta efficienza termoacustica, comprensiva di sistemi oscuranti/sicurezza abbinati, smontaggio e smaltimento dei vecchi telai in discarica autorizzata e sigillatura perimetrale certificata.";

  const timelineLines = (
    preventivo.timeline ||
    `Rilievo misure esecutivo in cantiere con tecnico specializzato\nProduzione su misura e controllo qualità in stabilimento (3–4 settimane)\nPosa in opera certificata (norma UNI 11673) e smaltimento vecchi infissi`
  )
    .split("\n")
    .map((l) => l.replace(/^\s*Fase\s*\d+\s*:\s*/i, "").trim())
    .filter(Boolean);

  const paymentTermsText =
    preventivo.paymentTerms ||
    "30% alla conferma dell'ordine e rilievo misure esecutivo, 40% alla consegna dei materiali, 30% a saldo ad ultimazione posa e collaudo.";

  const notesText = preventivo.notes?.trim();

  const signatureCert = parseSignatureCertificate(preventivo.pdfUrl);

  return (
    <div
      className={
        inline
          ? "w-full flex justify-center print:p-0 print:bg-white"
          : "fixed inset-0 z-50 overflow-y-auto bg-neutral-950/75 flex justify-center p-2 sm:p-6 print:p-0 print:bg-white print:static print:inset-auto"
      }
    >
      <div className="w-full max-w-[860px] my-auto flex flex-col gap-3 print:my-0 print:max-w-none">
        {/* Toolbar (solo schermo) */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white px-4 py-2.5 border border-neutral-200 print:hidden">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs text-neutral-500">
              Documento ·{" "}
              <span className="font-mono font-medium text-neutral-900">
                {preventivo.quoteNumber}
              </span>
            </span>

            <div className="h-3.5 w-px bg-neutral-200 hidden sm:block" />

            <div className="flex items-center gap-1 text-[11px]">
              <span className="text-neutral-400 mr-1">IVA:</span>
              {([10, 22] as const).map((rate) => (
                <button
                  key={rate}
                  type="button"
                  onClick={() => setVatRate(rate)}
                  className={`px-2 py-0.5 rounded border transition-colors cursor-pointer ${
                    vatRate === rate
                      ? "bg-neutral-900 text-white border-neutral-900"
                      : "bg-white text-neutral-600 border-neutral-200 hover:border-neutral-400"
                  }`}
                >
                  {rate}%
                </button>
              ))}
            </div>

            {deductionRate > 0 && (
              <div className="flex items-center gap-1 text-[11px]">
                <span className="text-neutral-400 mr-1">Pratica ENEA:</span>
                {([true, false] as const).map((inc) => (
                  <button
                    key={String(inc)}
                    type="button"
                    onClick={() => setEneaIncluded(inc)}
                    className={`px-2 py-0.5 rounded border transition-colors cursor-pointer ${
                      eneaIncluded === inc
                        ? "bg-neutral-900 text-white border-neutral-900"
                        : "bg-white text-neutral-600 border-neutral-200 hover:border-neutral-400"
                    }`}
                  >
                    {inc ? "Inclusa" : "Esclusa"}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            {!inline && emailStatusMsg && (
              <span
                className={`text-[11px] font-medium px-2 py-1 rounded ${
                  emailStatusMsg.type === "success"
                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                    : "bg-red-50 text-red-700 border border-red-200"
                }`}
              >
                {emailStatusMsg.text}
              </span>
            )}
            {!inline && onEdit && (
              <button
                type="button"
                onClick={onEdit}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-neutral-800 bg-white border border-neutral-300 hover:bg-neutral-50 transition-colors cursor-pointer"
                title="Modifica voci, importi o intestazione di questo preventivo"
              >
                <IconEdit className="w-3.5 h-3.5" />
                Modifica
              </button>
            )}
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-white bg-neutral-900 hover:bg-neutral-700 transition-colors cursor-pointer"
            >
              <IconPrinter className="w-3.5 h-3.5" />
              Stampa / Salva PDF
            </button>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 text-neutral-500 hover:text-neutral-900 transition-colors cursor-pointer"
                aria-label="Chiudi"
              >
                <IconX className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Foglio A4 */}
        <article
          id="preventivo-print-sheet"
          className="bg-white text-neutral-800 px-8 py-10 sm:px-14 sm:py-12 font-sans text-[13px] leading-relaxed shadow-xl print:shadow-none print:p-0"
        >
          {/* Intestazione Aziendale */}
          <header className="flex flex-col sm:flex-row sm:items-start justify-between gap-6 pb-8 border-b-2 border-neutral-900">
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 bg-neutral-900 text-white flex items-center justify-center font-semibold text-sm tracking-wider shrink-0 mt-0.5">
                AS
              </div>
              <div>
                <h1 className="text-lg font-bold tracking-tight text-neutral-950">
                  {companyName}
                </h1>
                <p className="text-xs text-neutral-600">{companyClaim}</p>
                <p className="text-[11px] text-neutral-500 mt-2 leading-5">
                  Via delle Industrie, 42 · 00100 Roma (RM)
                  <br />
                  Tel. 06 90001234 · info@auraserramenti.it
                  <br />
                  www.auraserramenti.it
                </p>
              </div>
            </div>

            <div className="sm:text-right shrink-0 space-y-1">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-neutral-400">
                Proposta Commerciale
              </p>
              <p className="font-mono text-base font-semibold text-neutral-950">
                {preventivo.quoteNumber}
              </p>
              <div className="text-[11px] text-neutral-500 pt-1 space-y-0.5">
                <p>Data emissione: {formatDate(issuedAt)}</p>
                <p>Validità offerta: {formatDate(validUntil)} (30 gg)</p>
              </div>
            </div>
          </header>

          {/* Destinatario */}
          <div className="py-6 grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-neutral-400 mb-1">
                Spett.le Committente
              </p>
              <p className="text-[15px] font-semibold text-neutral-950">
                {clientName}
              </p>
              {clientContact && (
                <p className="text-neutral-600 mt-0.5">{clientContact}</p>
              )}
              {customer?.vatNumber && (
                <p className="text-neutral-500 font-mono text-[11px] mt-1">
                  C.F. / P.IVA {customer.vatNumber}
                </p>
              )}
            </div>

            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-neutral-400 mb-1">
                Luogo di Esecuzione / Cantiere
              </p>
              <p className="text-neutral-800">{clientAddress}</p>
              {customer?.phone && (
                <p className="text-neutral-500 text-[12px] mt-0.5">
                  Tel. {customer.phone}
                </p>
              )}
            </div>
          </div>

          <Section n={1} title="Oggetto dell'intervento">
            <p className="text-neutral-700 max-w-[68ch]">{objectiveText}</p>
          </Section>

          <Section n={2} title="Abaco vani, specifiche tecniche e sicurezza">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-neutral-300 text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
                    <th className="py-2 pr-4">Vano / Specifiche Tecniche</th>
                    <th className="py-2 px-3 text-right w-14">Qtà</th>
                    <th className="py-2 px-3 text-right w-28">Prezzo Unit.</th>
                    <th className="py-2 pl-3 text-right w-28">Importo</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {modules.map((m, idx) => {
                    const qty = m.quantity ?? 1;
                    const hasPrice = typeof m.unitPrice === "number";
                    const rowTotal = hasPrice ? (m.unitPrice ?? 0) * qty : null;
                    const isChild = Boolean(m.parentCode);
                    const hasStructuredSpecs = Boolean(
                      m.materialProfile ||
                        m.glassType ||
                        m.finishColor ||
                        m.accessories
                    );

                    return (
                      <tr key={idx} className="break-inside-avoid align-top">
                        <td className={`py-3.5 pr-4 ${isChild ? "pl-5" : ""}`}>
                          <div className="flex flex-wrap items-baseline gap-2">
                            {m.code && (
                              <span className="font-mono text-[11px] font-semibold text-neutral-900 bg-neutral-100 px-1.5 py-0.5">
                                {m.code}
                              </span>
                            )}
                            <span className="font-semibold text-neutral-950">
                              {m.name}
                            </span>
                            {m.category && (
                              <span className="text-[10px] uppercase tracking-wider text-neutral-400">
                                · {CATEGORY_LABEL[m.category]}
                                {m.parentCode ? ` (abb. ${m.parentCode})` : ""}
                              </span>
                            )}
                          </div>

                          {(m.dimensions || m.openingType) && (
                            <p className="text-[12px] text-neutral-700 mt-1">
                              {m.dimensions && (
                                <span>
                                  <span className="text-neutral-400">Misure: </span>
                                  <span className="font-mono">{m.dimensions}</span>
                                </span>
                              )}
                              {m.dimensions && m.openingType && " · "}
                              {m.openingType && (
                                <span>
                                  <span className="text-neutral-400">Apertura: </span>
                                  {m.openingType}
                                </span>
                              )}
                            </p>
                          )}

                          {hasStructuredSpecs ? (
                            <dl className="mt-1.5 space-y-0.5 text-[12px] text-neutral-600">
                              {m.materialProfile && (
                                <div>
                                  <dt className="inline text-neutral-400">Profilo / Materiale: </dt>
                                  <dd className="inline">{m.materialProfile}</dd>
                                </div>
                              )}
                              {m.glassType && (
                                <div>
                                  <dt className="inline text-neutral-400">Vetro: </dt>
                                  <dd className="inline">{m.glassType}</dd>
                                </div>
                              )}
                              {m.finishColor && (
                                <div>
                                  <dt className="inline text-neutral-400">Finitura: </dt>
                                  <dd className="inline">{m.finishColor}</dd>
                                </div>
                              )}
                              {m.accessories && (
                                <div>
                                  <dt className="inline text-neutral-400">Accessori: </dt>
                                  <dd className="inline">{m.accessories}</dd>
                                </div>
                              )}
                            </dl>
                          ) : (
                            <p className="text-neutral-600 mt-1 text-[12px] leading-snug">
                              {m.description}
                            </p>
                          )}

                          {m.practicalBenefit && (
                            <p className="text-neutral-500 mt-1 text-[11px]">
                              Prestazioni: {m.practicalBenefit}
                            </p>
                          )}
                        </td>
                        <td className="py-3.5 px-3 text-right tabular-nums text-neutral-700">
                          {hasPrice ? qty : "—"}
                        </td>
                        <td className="py-3.5 px-3 text-right tabular-nums text-neutral-700">
                          {hasPrice ? eur(m.unitPrice ?? 0) : "—"}
                        </td>
                        <td className="py-3.5 pl-3 text-right tabular-nums font-medium text-neutral-950">
                          {rowTotal !== null ? eur(rowTotal) : "—"}
                        </td>
                      </tr>
                    );
                  })}

                  {posaVal > 0 && (
                    <tr className="break-inside-avoid align-top">
                      <td className="py-3.5 pr-4">
                        <div className="flex items-baseline gap-2">
                          <span className="font-mono text-[11px] font-semibold text-neutral-900 bg-neutral-100 px-1.5 py-0.5">
                            POSA
                          </span>
                          <span className="font-semibold text-neutral-950">
                            Posa in Opera Qualificata, Smaltimento e Materiali di Consumo
                          </span>
                        </div>
                        <p className="text-neutral-600 mt-1 text-[12px] leading-snug">
                          Smontaggio accurato dei vecchi telai e trasporto a discarica autorizzata;
                          posa certificata a norma UNI 11673 con nastri autoespandenti, schiume
                          isolanti certificate e sigillanti elastici perimetrali; pulizia di fine
                          cantiere e collaudo finale.
                        </p>
                      </td>
                      <td className="py-3.5 px-3 text-right tabular-nums text-neutral-700">
                        1
                      </td>
                      <td className="py-3.5 px-3 text-right tabular-nums text-neutral-700">
                        {eur(posaVal)}
                      </td>
                      <td className="py-3.5 pl-3 text-right tabular-nums font-medium text-neutral-950">
                        {eur(posaVal)}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
              {!hasItemizedPrices && (
                <p className="text-[11px] text-neutral-400 mt-2">
                  Importo fornitura calcolato a corpo come da riepilogo economico.
                </p>
              )}
            </div>
          </Section>

          <Section n={3} title="Tempistiche di produzione e consegna">
            <ol className="space-y-1.5">
              {timelineLines.map((line, idx) => (
                <li
                  key={idx}
                  className="grid grid-cols-[4.5rem_1fr] text-neutral-700"
                >
                  <span className="text-neutral-400 font-mono text-[11px] pt-0.5">
                    FASE {String(idx + 1).padStart(2, "0")}
                  </span>
                  <span>{line}</span>
                </li>
              ))}
            </ol>
          </Section>

          <Section n={4} title="Condizioni fiscali, pagamento e riepilogo economico">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-8 items-start">
              {/* Condizioni e garanzie a sinistra */}
              <div className="sm:col-span-6 space-y-3 text-[12px] text-neutral-600">
                <div>
                  <p className="font-semibold text-neutral-900 mb-0.5">
                    Termini di pagamento
                  </p>
                  <p>{paymentTermsText}</p>
                </div>
                <div>
                  <p className="font-semibold text-neutral-900 mb-0.5">
                    Regime IVA e pratica ENEA
                  </p>
                  <p>
                    Aliquota applicata:{" "}
                    <span className="font-medium text-neutral-900">
                      IVA {vatRate}%
                    </span>
                    {vatRate === 10
                      ? " (agevolata per interventi di manutenzione/ristrutturazione su edilizia residenziale, L. 488/99, previa dichiarazione del committente)."
                      : " (aliquota ordinaria)."}
                  </p>
                  {deductionRate > 0 && (
                    <p className="mt-1">
                      Pratica di asseverazione ENEA:{" "}
                      <span className="font-medium text-neutral-900">
                        {eneaIncluded
                          ? "Inclusa nella presente offerta"
                          : "Esclusa (a carico del committente o del tecnico incaricato)"}
                      </span>
                      .
                    </p>
                  )}
                </div>
                <div>
                  <p className="font-semibold text-neutral-900 mb-0.5">
                    Garanzie e conformità
                  </p>
                  <p>
                    Serramenti marcati CE (EN 14351-1) con garanzia di legge su
                    profili e ferramenta. Posa eseguita secondo norma UNI 11673.
                  </p>
                </div>
                {notesText && (
                  <div className="pt-2 border-t border-neutral-200">
                    <p className="font-semibold text-neutral-900 mb-0.5">
                      Note e condizioni speciali
                    </p>
                    <p className="whitespace-pre-line text-neutral-700 bg-neutral-50 p-2.5 border border-neutral-200 rounded">
                      {notesText}
                    </p>
                  </div>
                )}
                <p className="text-[11px] text-neutral-400">
                  Offerta valida 30 giorni dalla data di emissione. Escluse opere
                  murarie o elettriche non espressamente indicate.
                </p>
              </div>

              {/* Totali a destra */}
              <div className="sm:col-span-6">
                <dl className="tabular-nums space-y-1.5 border border-neutral-200 p-4">
                  <div className="flex justify-between text-neutral-600">
                    <dt>Fornitura serramenti e complementi</dt>
                    <dd>{eur(fornituraVal)}</dd>
                  </div>
                  {posaVal > 0 && (
                    <div className="flex justify-between text-neutral-600">
                      <dt>Posa in opera, smaltimento e materiali</dt>
                      <dd>{eur(posaVal)}</dd>
                    </div>
                  )}
                  {scontoVal > 0 && (
                    <>
                      <div className="flex justify-between text-neutral-500 pt-1 border-t border-dashed border-neutral-200">
                        <dt>Subtotale Lordo Imponibile</dt>
                        <dd>{eur(lordoImponibile)}</dd>
                      </div>
                      <div className="flex justify-between text-emerald-700 font-medium">
                        <dt>
                          Sconto Commerciale
                          {discountRate > 0 ? ` (${discountRate}%)` : ""}
                        </dt>
                        <dd>- {eur(scontoVal)}</dd>
                      </div>
                    </>
                  )}
                  <div className="flex justify-between pt-2 border-t border-neutral-200 font-medium text-neutral-900">
                    <dt>Totale Imponibile</dt>
                    <dd>{eur(imponibileTotale)}</dd>
                  </div>
                  <div className="flex justify-between text-neutral-600">
                    <dt>IVA {vatRate}%</dt>
                    <dd>{eur(ivaVal)}</dd>
                  </div>
                  <div className="flex justify-between pt-2.5 mt-1 border-t-2 border-neutral-900 font-bold text-neutral-950 text-[15px]">
                    <dt>Totale Documento</dt>
                    <dd>{eur(totaleConIva)}</dd>
                  </div>
                </dl>

                {deductionRate > 0 && (
                  <div className="mt-3 border border-neutral-200 bg-neutral-50/70 p-3.5 text-[12px] tabular-nums">
                    <p className="font-semibold text-neutral-900">
                      Stima Detrazione Fiscale {deductionRate}% (Bonus Casa / Ecobonus)
                    </p>
                    <p className="text-[11px] text-neutral-500 mt-0.5 leading-snug">
                      Recupero IRPEF in 10 quote annuali nella dichiarazione dei
                      redditi (non è uno sconto immediato in fattura).
                    </p>
                    <div className="mt-2.5 pt-2 border-t border-neutral-200 space-y-1">
                      <div className="flex justify-between text-neutral-700">
                        <span>Totale recuperabile ({deductionRate}%)</span>
                        <span className="font-medium">
                          {eur(taxSavings)} ({eur(annualTaxSaving)}/anno)
                        </span>
                      </div>
                      <div className="flex justify-between text-neutral-950 font-semibold">
                        <span>Spesa netta stimata post-recupero</span>
                        <span>{eur(netCost)}</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </Section>

          {/* Firme */}
          <footer className="pt-10 mt-4 border-t border-neutral-200 break-inside-avoid space-y-6">
            <div className="grid grid-cols-2 gap-12">
              <div>
                <p className="text-[11px] text-neutral-500 mb-10">
                  Per {companyName}
                </p>
                <div className="border-b border-neutral-300" />
                <p className="text-[10px] text-neutral-400 mt-1.5 uppercase tracking-wider">
                  Timbro e firma
                </p>
              </div>
              <div>
                <p className="text-[11px] text-neutral-500 mb-2">
                  Per accettazione ordine — Il Committente
                </p>
                {signatureCert?.decision === "accepted" &&
                signatureCert.signatureDataUrl ? (
                  <div className="space-y-1">
                    <div className="h-14 flex items-end pb-1 border-b border-neutral-900">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={signatureCert.signatureDataUrl}
                        alt={`Firma di ${signatureCert.signerName ?? clientName}`}
                        className="max-h-12 w-auto object-contain"
                      />
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-neutral-600 pt-1">
                      <span className="font-semibold text-neutral-900">
                        {signatureCert.signerName}
                      </span>
                      <span className="font-mono">
                        {new Date(signatureCert.signedAt).toLocaleString("it-IT")}
                      </span>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="mt-8 border-b border-neutral-300" />
                    <p className="text-[10px] text-neutral-400 mt-1.5 uppercase tracking-wider">
                      Firma e data
                    </p>
                  </>
                )}
              </div>
            </div>

            {signatureCert?.decision === "accepted" && (
              <div className="p-3 bg-neutral-50 border border-neutral-200 text-[10px] font-mono text-neutral-600 space-y-1">
                <div className="font-sans font-semibold text-[11px] text-emerald-800 uppercase tracking-wider">
                  Certificato di Firma Elettronica Semplice (Reg. UE eIDAS 910/2014)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-0.5">
                  <div>
                    Firmatario: <strong>{signatureCert.signerName}</strong> (
                    {signatureCert.signerEmail || customer?.email})
                  </div>
                  <div>
                    Verifica identità:{" "}
                    <strong>
                      {signatureCert.otpVerified ? "Codice OTP Email Verificato" : "Link Firmato"}
                    </strong>
                  </div>
                  <div>
                    Data/Ora UTC: {new Date(signatureCert.signedAt).toISOString()}
                  </div>
                  <div>IP Firmatario: {signatureCert.signerIp || "N/D"}</div>
                </div>
              </div>
            )}
          </footer>
        </article>
      </div>
    </div>
  );
}
