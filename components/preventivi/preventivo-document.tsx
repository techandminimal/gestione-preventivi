"use client";

import React, { useState } from "react";
import { parseQuoteModules, parseSignatureCertificate, sumQuoteModules } from "@/lib/preventive";
import { IconEdit, IconPrinter, IconX } from "@/components/ui/icons";
import type { PreventivoDocumentProps } from "@/types/components";

const eur = (n: number) =>
  n.toLocaleString("it-IT", { style: "currency", currency: "EUR" });

function Section({
  n,
  title,
  subtitle,
  children,
}: {
  n: number;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="py-6 border-t border-slate-200/80 break-inside-avoid">
      <div className="flex items-baseline justify-between gap-3 mb-3.5">
        <div className="flex items-center gap-2.5">
          <span className="w-5 h-5 rounded flex items-center justify-center bg-slate-900 text-white font-mono text-[10px] font-semibold tabular-nums">
            {n}
          </span>
          <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-slate-900">
            {title}
          </h3>
        </div>
        {subtitle && (
          <span className="text-[11px] text-slate-400 font-medium">
            {subtitle}
          </span>
        )}
      </div>
      {children}
    </section>
  );
}

export function PreventivoDocument({
  preventivo,
  customer,
  onClose,
  onEdit,
  inline = false,
}: PreventivoDocumentProps) {
  const [vatRate, setVatRate] = useState<10 | 22>(10);
  const [eneaIncluded, setEneaIncluded] = useState(true);
  const issuedAt = new Date(preventivo.createdAt);
  const validUntil = new Date(issuedAt.getTime() + 30 * 24 * 60 * 60 * 1000);

  const formatDate = (d: Date) =>
    d.toLocaleDateString("it-IT", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });

  const quoteModules = parseQuoteModules(preventivo.modules);
  const itemsTotal = sumQuoteModules(quoteModules);
  const posaVal = parseFloat(preventivo.installationFee || "0") || 0;
  const lordoImponibile = itemsTotal + posaVal;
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

  const clientName = customer?.name || "Cliente";
  const clientAddress =
    preventivo.recipientAddress ||
    customer?.address || "";
  const clientContact =
    preventivo.recipientContact ||
    customer?.contactPerson || "";

  const companyName =
    process.env.COMPANY_NAME ||
    preventivo.companyName ||
    "Aura Serramenti S.r.l.";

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
          : "fixed inset-0 z-50 overflow-y-auto bg-[#061020]/80 backdrop-blur-xs flex justify-center p-2 sm:p-6 print:p-0 print:bg-white print:static print:inset-auto"
      }
    >
      <div className="w-full max-w-[860px] my-auto flex flex-col gap-3 print:my-0 print:max-w-none">
        {/* Toolbar (solo schermo) */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#152e54] text-[#f8fafc] px-4 py-2.5 border border-[#254675] shadow-lg print:hidden">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs text-[#93b4dc]">
              Documento ·{" "}
              <span className="font-mono font-semibold text-white">
                {preventivo.quoteNumber}
              </span>
            </span>

            <div className="h-3.5 w-px bg-[#254675] hidden sm:block" />

            <div className="flex items-center gap-1 text-[11px]">
              <span className="text-[#93b4dc] mr-1">IVA:</span>
              {([10, 22] as const).map((rate) => (
                <button
                  key={rate}
                  type="button"
                  onClick={() => setVatRate(rate)}
                  className={`px-2 py-0.5 rounded border transition-colors cursor-pointer ${
                    vatRate === rate
                      ? "bg-[#2563eb] text-white border-[#3b82f6] font-semibold"
                      : "bg-[#0c1d38] text-[#cbd5e1] border-[#254675] hover:border-[#60a5fa] hover:text-white"
                  }`}
                >
                  {rate}%
                </button>
              ))}
            </div>

            {deductionRate > 0 && (
              <div className="flex items-center gap-1 text-[11px]">
                <span className="text-[#93b4dc] mr-1">Pratica ENEA:</span>
                {([true, false] as const).map((inc) => (
                  <button
                    key={String(inc)}
                    type="button"
                    onClick={() => setEneaIncluded(inc)}
                    className={`px-2 py-0.5 rounded border transition-colors cursor-pointer ${
                      eneaIncluded === inc
                        ? "bg-[#2563eb] text-white border-[#3b82f6] font-semibold"
                        : "bg-[#0c1d38] text-[#cbd5e1] border-[#254675] hover:border-[#60a5fa] hover:text-white"
                    }`}
                  >
                    {inc ? "Inclusa" : "Esclusa"}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            {!inline && onEdit && (
              <button
                type="button"
                onClick={onEdit}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#e2e8f0] bg-[#183561] border border-[#355e96] rounded-lg hover:bg-[#1f4278] hover:text-white transition-colors cursor-pointer"
                title="Modifica preventivo"
              >
                <IconEdit className="w-3.5 h-3.5" />
                Modifica
              </button>
            )}
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-semibold text-white bg-[#2563eb] border border-[#3b82f6] rounded-lg hover:bg-[#3b82f6] transition-colors cursor-pointer"
            >
              <IconPrinter className="w-3.5 h-3.5" />
              Stampa / Salva PDF
            </button>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 text-[#93b4dc] hover:text-white hover:bg-[#1b3966] rounded-lg transition-colors cursor-pointer"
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
          className="bg-white text-slate-800 px-8 py-10 sm:px-14 sm:py-12 font-sans text-[13px] leading-relaxed shadow-2xl rounded-sm print:rounded-none print:shadow-none print:p-0 border border-slate-200/60 print:border-none"
        >
          {/* Barra decorativa superiore per eleganza professionale */}
          <div className="h-1.5 w-full bg-gradient-to-r from-[#0a192f] via-[#152e54] to-[#2563eb] rounded-t mb-8 -mt-2 print:hidden" />

          {/* Intestazione Aziendale */}
          <header className="flex flex-col sm:flex-row sm:items-start justify-between gap-6 pb-8 border-b-2 border-slate-900">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-lg bg-slate-900 text-white flex items-center justify-center font-bold text-base tracking-wider shrink-0 shadow-sm">
                AS
              </div>
              <div>
                <div className="inline-block px-2 py-0.5 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-700 bg-slate-100 rounded">
                  SG Serramenti S.n.c.
                </div>
                <h1 className="text-xl font-black tracking-tight text-slate-950">
                  {companyName}
                </h1>
                <p className="text-xs font-medium text-slate-600 mt-0.5">{companyClaim}</p>
                <div className="text-[11px] text-slate-500 mt-2.5 leading-relaxed space-y-0.5">
                  <p>Sede Operativa: Via delle Industrie, 42 · 00100 Roma (RM)</p>
                  <p>Tel. 06 90001234 · Assistenza &amp; Ordini: info@sgserramenti.it</p>
                  <p className="text-slate-400 font-mono text-[10px]">P.IVA / C.F. IT01234567890 · Certificazione Posa Qualificata UNI 11673</p>
                </div>
              </div>
            </div>

            <div className="sm:text-right shrink-0 bg-slate-50 p-4 rounded-lg border border-slate-200/80 min-w-[220px]">
              <span className="inline-block text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500 mb-1">
                Proposta Commerciale
              </span>
              <p className="font-mono text-lg font-bold text-slate-950 tracking-tight">
                {preventivo.quoteNumber}
              </p>
              <div className="text-[11px] text-slate-600 pt-2 border-t border-slate-200 mt-2 space-y-1">
                <div className="flex sm:justify-end gap-2">
                  <span className="text-slate-400">Emissione:</span>
                  <span className="font-medium text-slate-800">{formatDate(issuedAt)}</span>
                </div>
                <div className="flex sm:justify-end gap-2">
                  <span className="text-slate-400">Validità:</span>
                  <span className="font-medium text-slate-800">{formatDate(validUntil)} (30 gg)</span>
                </div>
              </div>
            </div>
          </header>

          {/* Destinatario e Cantiere */}
          <div className="py-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-lg bg-slate-50/60 border border-slate-200/70">
              <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400 block mb-1">
                Spett.le Committente
              </span>
              <p className="text-[15px] font-bold text-slate-950">
                {clientName}
              </p>
              {clientContact && (
                <p className="text-xs text-slate-600 mt-1 flex items-center gap-1.5">
                  <span className="font-medium text-slate-700">C.A.:</span> {clientContact}
                </p>
              )}
              {customer?.vatNumber && (
                <p className="text-slate-500 font-mono text-[11px] mt-1.5 bg-white px-2 py-0.5 rounded border border-slate-200 inline-block">
                  C.F. / P.IVA: {customer.vatNumber}
                </p>
              )}
            </div>

            <div className="p-4 rounded-lg bg-slate-50/60 border border-slate-200/70">
              <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400 block mb-1">
                Luogo di Esecuzione / Cantiere
              </span>
              <p className="text-sm font-semibold text-slate-900">
                {clientAddress || "Indirizzo cliente / Da concordare"}
              </p>
              {customer?.phone && (
                <p className="text-slate-600 text-xs mt-1">
                  Recapito tel: <span className="font-medium">{customer.phone}</span>
                </p>
              )}
              {customer?.email && (
                <p className="text-slate-500 text-[11px] mt-0.5 truncate">
                  Email: {customer.email}
                </p>
              )}
            </div>
          </div>

          <Section n={1} title="Oggetto dell'intervento" subtitle="Capitolato &amp; Prestazioni">
            <div className="bg-slate-50/40 rounded-lg p-4 border border-slate-200/60">
              <p className="text-slate-700 text-xs sm:text-[13px] leading-relaxed max-w-[72ch]">
                {objectiveText}
              </p>
            </div>
          </Section>

          <Section n={2} title="Fasi operative e cronoprogramma" subtitle="Dalla conferma al collaudo">
            <div className="space-y-2">
              {timelineLines.map((line, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-3 p-3 rounded-lg bg-white border border-slate-200/70 shadow-2xs hover:border-slate-300 transition-colors"
                >
                  <div className="shrink-0 flex items-center justify-center w-7 h-7 rounded-full bg-slate-100 text-slate-800 font-mono text-xs font-bold border border-slate-200">
                    {idx + 1}
                  </div>
                  <div className="pt-0.5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-0.5">
                      Fase {String(idx + 1).padStart(2, "0")}
                    </p>
                    <p className="text-xs sm:text-[13px] text-slate-800 font-medium">
                      {line}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </Section>

          <Section n={3} title="Condizioni contrattuali e riepilogo economico" subtitle="Quadro finanziario">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-8 items-start">
              {/* Condizioni e garanzie a sinistra */}
              <div className="sm:col-span-6 space-y-4 text-xs text-slate-600">
                <div className="p-3.5 rounded-lg border border-slate-200/80 bg-slate-50/50">
                  <p className="font-bold text-slate-900 mb-1 flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-900"></span>
                    Termini e modalità di pagamento
                  </p>
                  <p className="text-slate-700 leading-relaxed">{paymentTermsText}</p>
                </div>

                <div className="p-3.5 rounded-lg border border-slate-200/80 bg-slate-50/50">
                  <p className="font-bold text-slate-900 mb-1 flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-900"></span>
                    Regime fiscale e Pratica ENEA
                  </p>
                  <p className="text-slate-700 leading-relaxed">
                    Aliquota applicata:{" "}
                    <strong className="text-slate-900">IVA {vatRate}%</strong>
                    {vatRate === 10
                      ? " (agevolata su beni significativi ed edilizia residenziale, L. 488/99)."
                      : " (aliquota ordinaria di legge)."}
                  </p>
                  {deductionRate > 0 && (
                    <p className="mt-1 text-slate-700 leading-relaxed">
                      Gestione asseverazione e pratica ENEA:{" "}
                      <strong className="text-slate-900">
                        {eneaIncluded
                          ? "Inclusa nel servizio"
                          : "A cura del committente o suo tecnico"}
                      </strong>.
                    </p>
                  )}
                </div>

                <div className="p-3.5 rounded-lg border border-slate-200/80 bg-slate-50/50">
                  <p className="font-bold text-slate-900 mb-1 flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-900"></span>
                    Garanzie, Marcatura CE e Posa Qualificata
                  </p>
                  <p className="text-slate-700 leading-relaxed">
                    Infissi provvisti di marcatura CE (normativa armonizzata EN 14351-1). 
                    Posa eseguita secondo criteri ad alta efficienza e norma UNI 11673.
                  </p>
                </div>

                {notesText && (
                  <div className="p-3.5 rounded-lg border border-amber-200 bg-amber-50/40 text-amber-950">
                    <p className="font-bold text-amber-900 mb-1 flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-600"></span>
                      Note e prescrizioni esecutive
                    </p>
                    <p className="whitespace-pre-line text-xs leading-relaxed text-amber-900">
                      {notesText}
                    </p>
                  </div>
                )}

                <p className="text-[11px] text-slate-400 italic">
                  * Offerta valida 30 giorni dalla data di emissione. Salvo errori od omissioni di stampa.
                </p>
              </div>

              {/* Totali a destra */}
              <div className="sm:col-span-6">
                <div className="rounded-xl border border-slate-300 shadow-sm overflow-hidden bg-white">
                  <div className="bg-slate-900 text-white px-4 py-2.5 flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider">Computo Economico</span>
                    <span className="font-mono text-xs text-slate-300">EUR</span>
                  </div>

                  <dl className="p-4 tabular-nums space-y-2 text-xs">
                    {quoteModules.map((m, idx) => (
                      <div key={`${m.name}-${idx}`} className="text-slate-600">
                        <div className="flex justify-between gap-3">
                          <dt className="font-medium text-slate-800">
                            {m.name}
                            <span className="font-normal text-slate-500">
                              {" "}× {m.quantity} {m.unit}
                            </span>
                          </dt>
                          <dd className="font-medium text-slate-900">
                            {eur(m.quantity * m.unitPrice)}
                          </dd>
                        </div>
                        {m.description && (
                          <p className="text-[11px] text-slate-500">{m.description}</p>
                        )}
                        {m.timeline && (
                          <p className="text-[11px] text-slate-400">
                            Tempistiche: {m.timeline}
                          </p>
                        )}
                      </div>
                    ))}
                    {posaVal > 0 && (
                      <div className="flex justify-between text-slate-600">
                        <dt>Posa qualificata e smaltimento vecchi telai</dt>
                        <dd className="font-medium text-slate-900">{eur(posaVal)}</dd>
                      </div>
                    )}

                    {scontoVal > 0 && (
                      <>
                        <div className="flex justify-between text-slate-400 pt-2 border-t border-dashed border-slate-200">
                          <dt>Subtotale Lordo Imponibile</dt>
                          <dd>{eur(lordoImponibile)}</dd>
                        </div>
                        <div className="flex justify-between text-emerald-700 font-semibold bg-emerald-50/70 px-2 py-1 rounded">
                          <dt>
                            Sconto Commerciale Applicato
                            {discountRate > 0 ? ` (${discountRate}%)` : ""}
                          </dt>
                          <dd>- {eur(scontoVal)}</dd>
                        </div>
                      </>
                    )}

                    <div className="flex justify-between pt-2 border-t border-slate-200 font-semibold text-slate-900">
                      <dt>Totale Imponibile Netto</dt>
                      <dd className="text-sm">{eur(imponibileTotale)}</dd>
                    </div>

                    <div className="flex justify-between text-slate-600">
                      <dt>IVA {vatRate}% (stimata)</dt>
                      <dd>{eur(ivaVal)}</dd>
                    </div>

                    <div className="flex justify-between items-center pt-3 mt-1 border-t-2 border-slate-900 font-bold text-slate-950 bg-slate-50/80 -mx-4 -mb-4 px-4 py-3">
                      <div>
                        <dt className="text-xs uppercase tracking-wider text-slate-600">Totale Documento</dt>
                        <p className="text-[10px] text-slate-400 font-normal">IVA inclusa</p>
                      </div>
                      <dd className="text-lg font-black text-slate-900">{eur(totaleConIva)}</dd>
                    </div>
                  </dl>
                </div>

                {deductionRate > 0 && (
                  <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 text-xs tabular-nums">
                    <div className="flex items-center gap-2 text-emerald-900 font-bold mb-1">
                      <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                      <span>Opportunità Detrazione Fiscale {deductionRate}%</span>
                    </div>
                    <p className="text-[11px] text-emerald-800 leading-relaxed">
                      Recuperabile tramite detrazione IRPEF in 10 rate annuali in dichiarazione dei redditi.
                    </p>
                    <div className="mt-3 pt-2.5 border-t border-emerald-200/80 space-y-1.5">
                      <div className="flex justify-between text-emerald-900">
                        <span>Detrazione complessiva ({deductionRate}%):</span>
                        <span className="font-bold">
                          {eur(taxSavings)} ({eur(annualTaxSaving)}/anno)
                        </span>
                      </div>
                      <div className="flex justify-between text-slate-950 font-black text-sm pt-1 border-t border-emerald-200/60">
                        <span>Costo effettivo stimato:</span>
                        <span className="text-emerald-950 font-extrabold">{eur(netCost)}</span>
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
                  Attestazione di Firma Elettronica Semplice (FES)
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
