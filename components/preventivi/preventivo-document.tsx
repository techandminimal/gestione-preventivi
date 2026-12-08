"use client";

import React, { useState } from "react";
import { parseQuoteModules, parseSignatureCertificate, sumQuoteModules } from "@/lib/preventive";
import { IconEdit, IconPrinter, IconX } from "@/components/ui/icons";
import type { PreventivoDocumentProps } from "@/types/components";

const eur = (n: number) =>
  n.toLocaleString("it-IT", { style: "currency", currency: "EUR" });

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="pt-7 break-inside-avoid">
      <h2 className="text-[13px] font-semibold text-neutral-900 pb-2 mb-3 border-b border-neutral-300">
        {title}
      </h2>
      {children}
    </section>
  );
}

function Term({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="break-inside-avoid">
      <dt className="text-xs font-semibold text-neutral-900">{label}</dt>
      <dd className="mt-0.5 text-xs leading-relaxed text-neutral-700">
        {children}
      </dd>
    </div>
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

  const toggleBase =
    "px-2.5 py-1 text-[11px] border transition-colors cursor-pointer first:rounded-l last:rounded-r -ml-px first:ml-0";
  const toggleOn = "bg-white text-neutral-900 border-white font-semibold z-10";
  const toggleOff =
    "bg-transparent text-neutral-300 border-neutral-600 hover:text-white hover:border-neutral-400";

  return (
    <div
      className={
        inline
          ? "w-full flex justify-center print:p-0 print:bg-white"
          : "fixed inset-0 z-50 overflow-y-auto bg-neutral-900/70 flex justify-center p-2 sm:p-6 print:p-0 print:bg-white print:static print:inset-auto"
      }
    >
      <div className="w-full max-w-[860px] my-auto flex flex-col gap-3 print:my-0 print:max-w-none">
        {/* Barra strumenti (solo schermo) */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md bg-neutral-800 text-neutral-100 px-4 py-2.5 print:hidden">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <span className="text-xs text-neutral-400">
              Preventivo{" "}
              <span className="font-semibold text-white tabular-nums">
                {preventivo.quoteNumber}
              </span>
            </span>

            <div className="flex items-center gap-2 text-[11px]">
              <span className="text-neutral-400">IVA</span>
              <div className="flex">
                {([10, 22] as const).map((rate) => (
                  <button
                    key={rate}
                    type="button"
                    onClick={() => setVatRate(rate)}
                    aria-pressed={vatRate === rate}
                    className={`${toggleBase} ${vatRate === rate ? toggleOn : toggleOff}`}
                  >
                    {rate}%
                  </button>
                ))}
              </div>
            </div>

            {deductionRate > 0 && (
              <div className="flex items-center gap-2 text-[11px]">
                <span className="text-neutral-400">Pratica ENEA</span>
                <div className="flex">
                  {([true, false] as const).map((inc) => (
                    <button
                      key={String(inc)}
                      type="button"
                      onClick={() => setEneaIncluded(inc)}
                      aria-pressed={eneaIncluded === inc}
                      className={`${toggleBase} ${eneaIncluded === inc ? toggleOn : toggleOff}`}
                    >
                      {inc ? "Inclusa" : "Esclusa"}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            {!inline && onEdit && (
              <button
                type="button"
                onClick={onEdit}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-neutral-100 border border-neutral-600 rounded hover:border-neutral-400 hover:text-white transition-colors cursor-pointer"
                title="Modifica preventivo"
              >
                <IconEdit className="w-3.5 h-3.5" />
                Modifica
              </button>
            )}
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-neutral-900 bg-white rounded hover:bg-neutral-200 transition-colors cursor-pointer"
            >
              <IconPrinter className="w-3.5 h-3.5" />
              Stampa o salva PDF
            </button>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 text-neutral-400 hover:text-white rounded transition-colors cursor-pointer"
                aria-label="Chiudi"
              >
                <IconX className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Foglio */}
        <article
          id="preventivo-print-sheet"
          className="bg-white text-neutral-800 px-8 py-10 sm:px-14 sm:py-14 text-[13px] leading-relaxed rounded-sm shadow-xl print:rounded-none print:shadow-none print:p-0"
        >
          {/* Intestazione */}
          <header className="flex flex-col sm:flex-row sm:items-start justify-between gap-6 pb-6 border-b-2 border-neutral-900">
            <div>
              <h1 className="text-xl font-bold tracking-tight text-neutral-950">
                {companyName}
              </h1>
              <p className="text-xs text-neutral-600 mt-0.5">{companyClaim}</p>
              <div className="text-[11px] text-neutral-500 mt-3 leading-relaxed">
                <p>Via delle Industrie, 42 – 00100 Roma (RM)</p>
                <p>Tel. 06 90001234 – info@sgserramenti.it</p>
                <p>P.IVA / C.F. IT01234567890</p>
              </div>
            </div>

            <div className="sm:text-right">
              <p className="text-lg font-semibold text-neutral-950">Preventivo</p>
              <p className="text-sm tabular-nums text-neutral-700">
                n. {preventivo.quoteNumber}
              </p>
              <dl className="mt-3 text-[11px] text-neutral-600 space-y-0.5">
                <div className="flex sm:justify-end gap-2">
                  <dt className="text-neutral-500">Data di emissione</dt>
                  <dd className="text-neutral-900">{formatDate(issuedAt)}</dd>
                </div>
                <div className="flex sm:justify-end gap-2">
                  <dt className="text-neutral-500">Valido fino al</dt>
                  <dd className="text-neutral-900">{formatDate(validUntil)}</dd>
                </div>
              </dl>
            </div>
          </header>

          {/* Committente e cantiere */}
          <div className="py-6 grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-5">
            <div>
              <p className="text-[11px] text-neutral-500 mb-1">Committente</p>
              <p className="text-sm font-semibold text-neutral-950">{clientName}</p>
              {clientContact && (
                <p className="text-xs text-neutral-700">C.A. {clientContact}</p>
              )}
              {customer?.vatNumber && (
                <p className="text-xs text-neutral-700 tabular-nums">
                  C.F. / P.IVA {customer.vatNumber}
                </p>
              )}
            </div>

            <div>
              <p className="text-[11px] text-neutral-500 mb-1">Luogo di esecuzione</p>
              <p className="text-sm font-semibold text-neutral-950">
                {clientAddress || "Da concordare"}
              </p>
              {customer?.phone && (
                <p className="text-xs text-neutral-700">Tel. {customer.phone}</p>
              )}
              {customer?.email && (
                <p className="text-xs text-neutral-700 truncate">{customer.email}</p>
              )}
            </div>
          </div>

          <Section title="Oggetto dell'intervento">
            <p className="text-neutral-700 max-w-[75ch]">{objectiveText}</p>
          </Section>

          {/* Computo economico */}
          <Section title="Computo economico">
            <table className="w-full text-xs tabular-nums border-collapse">
              <thead>
                <tr className="text-left text-neutral-500 border-b border-neutral-300">
                  <th className="py-2 pr-3 font-medium">Descrizione</th>
                  <th className="py-2 px-3 font-medium text-right whitespace-nowrap">
                    Q.tà
                  </th>
                  <th className="py-2 px-3 font-medium text-right whitespace-nowrap">
                    Prezzo unit.
                  </th>
                  <th className="py-2 pl-3 font-medium text-right whitespace-nowrap">
                    Importo
                  </th>
                </tr>
              </thead>
              <tbody>
                {quoteModules.map((m, idx) => (
                  <tr
                    key={`${m.name}-${idx}`}
                    className="align-top border-b border-neutral-200 break-inside-avoid"
                  >
                    <td className="py-2.5 pr-3">
                      <p className="font-medium text-neutral-900">{m.name}</p>
                      {m.description && (
                        <p className="text-[11px] text-neutral-500 mt-0.5 max-w-[48ch]">
                          {m.description}
                        </p>
                      )}
                      {m.timeline && (
                        <p className="text-[11px] text-neutral-500">
                          Tempistiche: {m.timeline}
                        </p>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-right whitespace-nowrap text-neutral-700">
                      {m.quantity} {m.unit}
                    </td>
                    <td className="py-2.5 px-3 text-right whitespace-nowrap text-neutral-700">
                      {eur(m.unitPrice)}
                    </td>
                    <td className="py-2.5 pl-3 text-right whitespace-nowrap font-medium text-neutral-900">
                      {eur(m.quantity * m.unitPrice)}
                    </td>
                  </tr>
                ))}
                {posaVal > 0 && (
                  <tr className="align-top border-b border-neutral-200 break-inside-avoid">
                    <td className="py-2.5 pr-3 font-medium text-neutral-900" colSpan={3}>
                      Posa qualificata e smaltimento vecchi telai
                    </td>
                    <td className="py-2.5 pl-3 text-right whitespace-nowrap font-medium text-neutral-900">
                      {eur(posaVal)}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>

            {/* Totali */}
            <dl className="mt-4 ml-auto w-full sm:w-[320px] text-xs tabular-nums break-inside-avoid">
              {scontoVal > 0 && (
                <>
                  <div className="flex justify-between py-1 text-neutral-600">
                    <dt>Subtotale</dt>
                    <dd>{eur(lordoImponibile)}</dd>
                  </div>
                  <div className="flex justify-between py-1 text-neutral-600">
                    <dt>Sconto{discountRate > 0 ? ` (${discountRate}%)` : ""}</dt>
                    <dd>− {eur(scontoVal)}</dd>
                  </div>
                </>
              )}
              <div className="flex justify-between py-1 text-neutral-900">
                <dt>Imponibile</dt>
                <dd>{eur(imponibileTotale)}</dd>
              </div>
              <div className="flex justify-between py-1 text-neutral-600">
                <dt>IVA {vatRate}%</dt>
                <dd>{eur(ivaVal)}</dd>
              </div>
              <div className="flex justify-between items-baseline mt-1 pt-2 border-t-2 border-neutral-900 text-neutral-950">
                <dt className="text-sm font-semibold">Totale (IVA inclusa)</dt>
                <dd className="text-base font-bold">{eur(totaleConIva)}</dd>
              </div>
            </dl>

            {deductionRate > 0 && (
              <div className="mt-5 border-l-2 border-neutral-900 pl-4 text-xs break-inside-avoid">
                <p className="font-semibold text-neutral-900">
                  Detrazione fiscale {deductionRate}%
                </p>
                <p className="text-neutral-600 mt-0.5">
                  Recuperabile in 10 rate annuali con la dichiarazione dei redditi (IRPEF).
                </p>
                <dl className="mt-2 tabular-nums max-w-[360px] space-y-0.5">
                  <div className="flex justify-between text-neutral-700">
                    <dt>Detrazione complessiva</dt>
                    <dd>
                      {eur(taxSavings)}{" "}
                      <span className="text-neutral-500">({eur(annualTaxSaving)}/anno)</span>
                    </dd>
                  </div>
                  <div className="flex justify-between font-semibold text-neutral-950">
                    <dt>Costo effettivo stimato</dt>
                    <dd>{eur(netCost)}</dd>
                  </div>
                </dl>
              </div>
            )}
          </Section>

          {/* Fasi: è una sequenza reale, quindi lista numerata */}
          <Section title="Fasi operative">
            <ol className="space-y-1.5 text-neutral-800">
              {timelineLines.map((line, idx) => (
                <li key={idx} className="flex gap-3">
                  <span className="w-5 shrink-0 text-neutral-500 tabular-nums">
                    {idx + 1}.
                  </span>
                  <span>{line}</span>
                </li>
              ))}
            </ol>
          </Section>

          <Section title="Condizioni">
            <dl className="space-y-3.5 max-w-[75ch]">
              <Term label="Pagamento">{paymentTermsText}</Term>

              <Term label="Regime fiscale">
                IVA {vatRate}%
                {vatRate === 10
                  ? " agevolata su beni significativi ed edilizia residenziale (L. 488/99)."
                  : " (aliquota ordinaria di legge)."}
                {deductionRate > 0 && (
                  <>
                    {" "}
                    Asseverazione e pratica ENEA:{" "}
                    {eneaIncluded
                      ? "incluse nel servizio."
                      : "a cura del committente o del suo tecnico."}
                  </>
                )}
              </Term>

              <Term label="Garanzie e posa">
                Infissi con marcatura CE (norma armonizzata EN 14351-1). Posa eseguita
                secondo norma UNI 11673.
              </Term>

              {notesText && (
                <Term label="Note e prescrizioni esecutive">
                  <span className="whitespace-pre-line">{notesText}</span>
                </Term>
              )}
            </dl>

            <p className="mt-4 text-[11px] text-neutral-500">
              Offerta valida 30 giorni dalla data di emissione. Salvo errori od omissioni.
            </p>
          </Section>

          {/* Firme */}
          <footer className="pt-10 mt-8 border-t border-neutral-300 break-inside-avoid space-y-6">
            <div className="grid grid-cols-2 gap-12">
              <div>
                <p className="text-[11px] text-neutral-600 mb-12">
                  Per {companyName}
                </p>
                <div className="border-b border-neutral-400" />
                <p className="text-[10px] text-neutral-500 mt-1.5">Timbro e firma</p>
              </div>
              <div>
                <p className="text-[11px] text-neutral-600 mb-2">
                  Per accettazione – il Committente
                </p>
                {signatureCert?.decision === "accepted" &&
                signatureCert.signatureDataUrl ? (
                  <div>
                    <div className="h-14 flex items-end pb-1 border-b border-neutral-900">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={signatureCert.signatureDataUrl}
                        alt={`Firma di ${signatureCert.signerName ?? clientName}`}
                        className="max-h-12 w-auto object-contain"
                      />
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-neutral-600 pt-1.5">
                      <span className="font-semibold text-neutral-900">
                        {signatureCert.signerName}
                      </span>
                      <span className="tabular-nums">
                        {new Date(signatureCert.signedAt).toLocaleString("it-IT")}
                      </span>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="mt-10 border-b border-neutral-400" />
                    <p className="text-[10px] text-neutral-500 mt-1.5">Firma e data</p>
                  </>
                )}
              </div>
            </div>

            {signatureCert?.decision === "accepted" && (
              <div className="border border-neutral-300 p-3 text-[10px] text-neutral-600 space-y-1">
                <p className="text-[11px] font-semibold text-neutral-900">
                  Attestazione di firma elettronica semplice (FES)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-0.5 tabular-nums">
                  <div>
                    Firmatario: <strong>{signatureCert.signerName}</strong> (
                    {signatureCert.signerEmail || customer?.email})
                  </div>
                  <div>
                    Verifica identità:{" "}
                    <strong>
                      {signatureCert.otpVerified ? "codice OTP via email verificato" : "link firmato"}
                    </strong>
                  </div>
                  <div>Data/ora UTC: {new Date(signatureCert.signedAt).toISOString()}</div>
                  <div>IP firmatario: {signatureCert.signerIp || "N/D"}</div>
                </div>
              </div>
            )}
          </footer>
        </article>
      </div>
    </div>
  );
}