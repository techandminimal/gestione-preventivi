"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { PreventivoDocument } from "@/components/preventivi/preventivo-document";
import publicPreventivoService from "@/services/public-preventivo.service";
import type { PublicQuoteResponse } from "@/types/preventive";
import { IconCheckCircle, IconAlertCircle, IconMail } from "@/components/ui/icons";

function ConfermaPreventivoContent() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const id = params?.id;
  const token = searchParams.get("token") ?? "";
  const initialAction =
    searchParams.get("action") === "reject" ? "reject" : "accept";

  const [data, setData] = useState<PublicQuoteResponse | null>(null);
  const missingAccessData = !id || !token;
  const [loading, setLoading] = useState(!missingAccessData);
  const [error, setError] = useState<string | null>(
    missingAccessData ? "Link di accesso mancante o non valido." : null
  );

  const [mode, setMode] = useState<"accept" | "reject">(initialAction);
  const [signerName, setSignerName] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [otpSentTo, setOtpSentTo] = useState<string | null>(null);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [hasDrawnSignature, setHasDrawnSignature] = useState(false);

  // Quote Requests (Domande, Modifiche, Sopralluogo)
  const [existingRequests, setExistingRequests] = useState<Array<{
    id: number;
    type: "question" | "change_request" | "survey";
    text: string;
    status: "open" | "in_progress" | "closed";
    proposedAvailability?: string[] | null;
    scheduledAt?: string | null;
    createdAt: string;
  }>>([]);
  const [activeRequestTab, setActiveRequestTab] = useState<"question" | "change_request" | "survey" | null>(null);
  const [requestText, setRequestText] = useState("");
  const [availabilitySlots, setAvailabilitySlots] = useState(["", "", ""]);
  const [submittingRequest, setSubmittingRequest] = useState(false);
  const [requestSuccessMessage, setRequestSuccessMessage] = useState<string | null>(null);
  const [requestErrorMessage, setRequestErrorMessage] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);

  useEffect(() => {
    if (!id || !token) {
      return;
    }

    publicPreventivoService
      .getByToken(id, token)
      .then((loaded) => {
        setData(loaded);
        setSignerName(
          loaded.customer?.contactPerson?.replace(/^C\.A\.\s*/i, "") ||
            loaded.customer?.name ||
            ""
        );
      })
      .catch((err: Error) => {
        setError(err.message);
      })
      .finally(() => {
        setLoading(false);
      });

    publicPreventivoService
      .getRequests(id, token)
      .then((reqs) => setExistingRequests(reqs))
      .catch((err) => console.error("Errore recupero richieste:", err));
  }, [id, token]);

  const getCanvasPoint = (
    e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>
  ) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    if ("touches" in e) {
      const touch = e.touches[0] || e.changedTouches[0];
      return {
        x: (touch.clientX - rect.left) * scaleX,
        y: (touch.clientY - rect.top) * scaleY,
      };
    }
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const startDrawing = (
    e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>
  ) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    isDrawingRef.current = true;
    const { x, y } = getCanvasPoint(e);
    ctx.strokeStyle = "#111113";
    ctx.lineWidth = 2.2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const draw = (
    e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>
  ) => {
    if (!isDrawingRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const { x, y } = getCanvasPoint(e);
    ctx.lineTo(x, y);
    ctx.stroke();
    setHasDrawnSignature(true);
  };

  const stopDrawing = () => {
    isDrawingRef.current = false;
  };

  const clearSignature = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasDrawnSignature(false);
  };

  const handleRequestOtp = async () => {
    if (!id) return;
    setSendingOtp(true);
    setSubmitError(null);
    try {
      const { maskedEmail } = await publicPreventivoService.requestOtp(
        id,
        token
      );
      setOtpSentTo(maskedEmail || data?.customer?.email || "tua email");
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : "Errore nell'invio del codice OTP"
      );
    } finally {
      setSendingOtp(false);
    }
  };

  const handleAcceptSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !canvasRef.current) return;

    if (!hasDrawnSignature) {
      setSubmitError("Disegna la tua firma nel riquadro prima di confermare.");
      return;
    }

    setSubmitting(true);
    setSubmitError(null);

    try {
      const signatureDataUrl = canvasRef.current.toDataURL("image/png");
      const response = await publicPreventivoService.respond(id, token, {
        action: "accept",
        signerName,
        signatureDataUrl,
        otpCode,
        acceptedTerms,
      });
      setData((prev) => (prev ? { ...prev, ...response } : prev));
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : "Errore durante la conferma"
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleRejectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;

    setSubmitting(true);
    setSubmitError(null);

    try {
      const response = await publicPreventivoService.respond(id, token, {
        action: "reject",
        rejectionReason,
      });
      setData((prev) => (prev ? { ...prev, ...response } : prev));
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : "Errore durante l'operazione"
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuoteRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !activeRequestTab) return;

    setSubmittingRequest(true);
    setRequestErrorMessage(null);
    setRequestSuccessMessage(null);

    try {
      const filteredSlots = availabilitySlots.map(s => s.trim()).filter(Boolean);
      await publicPreventivoService.submitRequest(id, {
        token,
        type: activeRequestTab,
        text: requestText,
        proposedAvailability: activeRequestTab === "survey" ? filteredSlots : undefined,
      });

      setRequestSuccessMessage("Richiesta inviata con successo! Un nostro commerciale ti risponderà a breve.");
      setRequestText("");
      setAvailabilitySlots(["", "", ""]);
      setActiveRequestTab(null);

      // Ricarica la lista delle richieste
      const updatedReqs = await publicPreventivoService.getRequests(id, token);
      setExistingRequests(updatedReqs);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Errore durante l'invio della richiesta";
      setRequestErrorMessage(msg);
    } finally {
      setSubmittingRequest(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-neutral-100 flex items-center justify-center p-6">
        <div className="bg-white border border-neutral-200 rounded-lg px-6 py-5 text-sm text-neutral-600">
          Caricamento proposta commerciale…
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-neutral-100 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-red-200 rounded-lg p-6 text-center space-y-2">
          <IconAlertCircle className="w-6 h-6 text-red-600 mx-auto" />
          <h1 className="text-base font-semibold text-neutral-900">
            Impossibile aprire il preventivo
          </h1>
          <p className="text-xs text-neutral-600">
            {error || "Il link potrebbe essere scaduto o non valido."}
          </p>
        </div>
      </div>
    );
  }

  const { preventivo, customer, documentHash } = data;
  const isAlreadyAccepted = preventivo.status === "accepted";
  const isAlreadyRejected = preventivo.status === "rejected";

  return (
    <div className="min-h-screen bg-slate-100 py-6 px-3 sm:px-6 space-y-6 print:bg-white print:p-0">
      {/* Pannello superiore di Stato / Firma Elettronica (nascosto in stampa) */}
      <div className="max-w-[860px] mx-auto bg-white border border-slate-200 rounded-xl shadow-sm p-5 sm:p-6 print:hidden">
        {isAlreadyAccepted ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-emerald-50 border border-emerald-200 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <IconCheckCircle className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <h2 className="text-sm font-semibold text-emerald-950">
                  Preventivo {preventivo.quoteNumber} Accettato e Firmato Elettronicamente
                </h2>
                <p className="text-xs text-emerald-800 mt-0.5">
                  La tua firma elettronica e il certificato eIDAS sono riportati in calce al documento qui sotto. Puoi stamparlo o salvarlo in PDF.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-md shrink-0 cursor-pointer"
            >
              Scarica / Stampa PDF Firmato
            </button>
          </div>
        ) : isAlreadyRejected ? (
          <div className="flex items-start gap-3 bg-neutral-100 border border-neutral-300 rounded-lg p-4">
            <IconAlertCircle className="w-5 h-5 text-neutral-600 shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-semibold text-neutral-900">
                Preventivo {preventivo.quoteNumber} Rifiutato
              </h2>
              <p className="text-xs text-neutral-600 mt-0.5">
                Hai indicato di non voler procedere con questa proposta commerciale. I solleciti automatici sono stati disattivati.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-neutral-200 pb-4">
              <div>
                <span className="text-[11px] font-mono uppercase tracking-wider text-neutral-400">
                  Portale Clienti · Firma Elettronica Semplice (eIDAS)
                </span>
                <h1 className="text-lg font-bold text-neutral-950">
                  Rispondi alla Proposta Commerciale {preventivo.quoteNumber}
                </h1>
              </div>

              <div className="inline-flex rounded-md border border-neutral-200 p-0.5 bg-neutral-50 self-start">
                <button
                  type="button"
                  onClick={() => {
                    setMode("accept");
                    setSubmitError(null);
                  }}
                  className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer ${
                    mode === "accept"
                      ? "bg-blue-600 text-white"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Accetta e Firma
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode("reject");
                    setSubmitError(null);
                  }}
                  className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer ${
                    mode === "reject"
                      ? "bg-red-600 text-white"
                      : "text-neutral-600 hover:text-neutral-900"
                  }`}
                >
                  Rifiuta senza firma
                </button>
              </div>
            </div>

            {mode === "accept" ? (
              <form onSubmit={handleAcceptSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1">
                      Nome e Cognome del Firmatario *
                    </label>
                    <input
                      type="text"
                      required
                      value={signerName}
                      onChange={(e) => setSignerName(e.target.value)}
                      placeholder="Es. Mario Rossi"
                      className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-md focus:outline-none focus:border-neutral-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1">
                      Verifica Identità via Email (Codice OTP a 6 cifre) *
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        required
                        value={otpCode}
                        onChange={(e) =>
                          setOtpCode(e.target.value.replace(/\D/g, ""))
                        }
                        placeholder="Codice 6 cifre"
                        className="w-full px-3 py-2 text-sm font-mono tracking-widest border border-neutral-300 rounded-md focus:outline-none focus:border-neutral-900"
                      />
                      <button
                        type="button"
                        onClick={handleRequestOtp}
                        disabled={sendingOtp}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-neutral-800 bg-neutral-100 hover:bg-neutral-200 border border-neutral-300 rounded-md whitespace-nowrap disabled:opacity-50 cursor-pointer"
                      >
                        <IconMail className="w-3.5 h-3.5" />
                        {sendingOtp
                          ? "Invio…"
                          : otpSentTo
                          ? "Rinvia OTP"
                          : "Invia codice OTP"}
                      </button>
                    </div>
                    {otpSentTo && (
                      <p className="text-[11px] text-emerald-700 mt-1">
                        Codice OTP inviato a <strong>{otpSentTo}</strong>.
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-medium text-neutral-700">
                      Firma Autografa (disegna col dito o col mouse) *
                    </label>
                    <button
                      type="button"
                      onClick={clearSignature}
                      className="text-[11px] text-neutral-500 hover:text-neutral-900 underline cursor-pointer"
                    >
                      Pulisci riquadro
                    </button>
                  </div>
                  <div className="border border-neutral-300 rounded-md bg-neutral-50/60 overflow-hidden">
                    <canvas
                      ref={canvasRef}
                      width={600}
                      height={150}
                      onMouseDown={startDrawing}
                      onMouseMove={draw}
                      onMouseUp={stopDrawing}
                      onMouseLeave={stopDrawing}
                      onTouchStart={startDrawing}
                      onTouchMove={draw}
                      onTouchEnd={stopDrawing}
                      className="w-full h-[130px] touch-none cursor-crosshair bg-white"
                    />
                  </div>
                  <p className="text-[11px] text-neutral-400 mt-1 font-mono truncate">
                    Impronta SHA-256 documento: {documentHash}
                  </p>
                </div>

                <label className="flex items-start gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    required
                    checked={acceptedTerms}
                    onChange={(e) => setAcceptedTerms(e.target.checked)}
                    className="mt-0.5 w-4 h-4 rounded border-neutral-300 text-neutral-900"
                  />
                  <span className="text-xs text-neutral-700 leading-relaxed">
                    Dichiaro di aver verificato misure, specifiche tecniche e condizioni economiche del preventivo{" "}
                    <strong>{preventivo.quoteNumber}</strong> e confermo l&apos;accettazione dell&apos;ordine tramite Firma Elettronica Semplice (Reg. UE eIDAS 910/2014).
                  </span>
                </label>

                {submitError && (
                  <p className="text-xs font-medium text-red-600 bg-red-50 border border-red-200 rounded px-3 py-2">
                    {submitError}
                  </p>
                )}

                <div className="flex justify-end pt-1">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="ui-button-primary"
                  >
                    {submitting
                      ? "Registrazione firma in corso…"
                      : "Conferma e Firma Preventivo"}
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleRejectSubmit} className="space-y-4">
                <p className="text-xs text-neutral-600">
                  Per rifiutare il preventivo <strong>non è richiesta alcuna firma né codice OTP</strong>. I solleciti automatici verranno interrotti immediatamente.
                </p>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Motivazione o note (facoltativo)
                  </label>
                  <textarea
                    rows={2}
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    placeholder="Es. Ho scelto una soluzione diversa / Budget superiore al previsto..."
                    className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-md focus:outline-none focus:border-neutral-900"
                  />
                </div>

                {submitError && (
                  <p className="text-xs font-medium text-red-600 bg-red-50 border border-red-200 rounded px-3 py-2">
                    {submitError}
                  </p>
                )}

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-md transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    {submitting ? "Registrazione…" : "Conferma Rifiuto Offerta"}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </div>

      {/* Documento Preventivo A4 completo sotto il pannello */}
      <PreventivoDocument
        preventivo={preventivo}
        customer={customer ?? undefined}
        inline
      />

      {/* Sezione Richieste dal Portale (Domande, Modifiche, Sopralluogo) */}
      <div className="max-w-[860px] mx-auto bg-white border border-slate-200 rounded-xl shadow-sm p-5 sm:p-6 print:hidden space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-neutral-200 pb-3">
          <div>
            <h2 className="text-sm font-bold text-neutral-900">
              Hai bisogno di chiarimenti o modifiche prima di procedere?
            </h2>
            <p className="text-xs text-neutral-500 mt-0.5">
              Puoi inviare una richiesta diretta al nostro ufficio commerciale. Riceverai riscontro a breve.
            </p>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => {
                setActiveRequestTab(activeRequestTab === "question" ? null : "question");
                setRequestErrorMessage(null);
                setRequestSuccessMessage(null);
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                activeRequestTab === "question"
                  ? "bg-slate-900 text-white border-slate-900"
                  : "bg-white text-slate-700 border-neutral-300 hover:bg-neutral-50"
              }`}
            >
              Fai una domanda
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveRequestTab(activeRequestTab === "change_request" ? null : "change_request");
                setRequestErrorMessage(null);
                setRequestSuccessMessage(null);
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                activeRequestTab === "change_request"
                  ? "bg-slate-900 text-white border-slate-900"
                  : "bg-white text-slate-700 border-neutral-300 hover:bg-neutral-50"
              }`}
            >
              Richiedi una modifica
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveRequestTab(activeRequestTab === "survey" ? null : "survey");
                setRequestErrorMessage(null);
                setRequestSuccessMessage(null);
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                activeRequestTab === "survey"
                  ? "bg-slate-900 text-white border-slate-900"
                  : "bg-white text-slate-700 border-neutral-300 hover:bg-neutral-50"
              }`}
            >
              Proponi sopralluogo
            </button>
          </div>
        </div>

        {requestSuccessMessage && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-xs font-medium flex items-center gap-2">
            <IconCheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{requestSuccessMessage}</span>
          </div>
        )}

        {/* Form di invio richiesta */}
        {activeRequestTab && (
          <form onSubmit={handleQuoteRequestSubmit} className="space-y-3 bg-neutral-50 p-4 rounded-lg border border-neutral-200">
            <div>
              <label className="block text-xs font-semibold text-neutral-800 mb-1">
                {activeRequestTab === "question" && "La tua domanda per il commerciale:"}
                {activeRequestTab === "change_request" && "Descrivi le modifiche desiderate (es. cambio colore, tipo di vetro, accessori):"}
                {activeRequestTab === "survey" && "Note e preferenze per il sopralluogo tecnico:"}
              </label>
              <textarea
                required
                rows={3}
                value={requestText}
                onChange={(e) => setRequestText(e.target.value)}
                placeholder={
                  activeRequestTab === "survey"
                    ? "Es: Preferenza per la mattina, citofonare al piano 2..."
                    : "Scrivi qui il tuo messaggio..."
                }
                className="w-full px-3 py-2 text-xs border border-neutral-300 rounded-md bg-white focus:outline-none focus:border-neutral-900"
              />
            </div>

            {/* Campi data/ora per il sopralluogo */}
            {activeRequestTab === "survey" && (
              <div className="space-y-1.5">
                <span className="block text-xs font-semibold text-neutral-800">
                  Date e orari proposti per la visita (fino a 3 opzioni):
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="text"
                    required
                    placeholder="Opzione 1 (es. Lun 10:00-12:00)"
                    value={availabilitySlots[0]}
                    onChange={(e) =>
                      setAvailabilitySlots([e.target.value, availabilitySlots[1], availabilitySlots[2]])
                    }
                    className="px-2.5 py-1.5 text-xs border border-neutral-300 rounded bg-white"
                  />
                  <input
                    type="text"
                    placeholder="Opzione 2 (es. Mar pom.)"
                    value={availabilitySlots[1]}
                    onChange={(e) =>
                      setAvailabilitySlots([availabilitySlots[0], e.target.value, availabilitySlots[2]])
                    }
                    className="px-2.5 py-1.5 text-xs border border-neutral-300 rounded bg-white"
                  />
                  <input
                    type="text"
                    placeholder="Opzione 3 (facoltativa)"
                    value={availabilitySlots[2]}
                    onChange={(e) =>
                      setAvailabilitySlots([availabilitySlots[0], availabilitySlots[1], e.target.value])
                    }
                    className="px-2.5 py-1.5 text-xs border border-neutral-300 rounded bg-white"
                  />
                </div>
              </div>
            )}

            {requestErrorMessage && (
              <p className="text-xs font-medium text-red-600 bg-red-50 border border-red-200 rounded px-2.5 py-1.5">
                {requestErrorMessage}
              </p>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setActiveRequestTab(null)}
                className="px-3 py-1.5 text-xs rounded border border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-100 cursor-pointer"
              >
                Annulla
              </button>
              <button
                type="submit"
                disabled={submittingRequest}
                className="px-4 py-1.5 text-xs font-semibold text-white bg-[#b89b68] hover:bg-[#a68a57] rounded cursor-pointer disabled:opacity-50"
              >
                {submittingRequest ? "Invio in corso..." : "Invia Richiesta"}
              </button>
            </div>
          </form>
        )}

        {/* Storico Richieste inviate */}
        {existingRequests.length > 0 && (
          <div className="pt-2">
            <h3 className="text-xs font-semibold text-neutral-700 mb-2">
              Richieste inviate per questo preventivo:
            </h3>
            <div className="space-y-2">
              {existingRequests.map((r) => {
                const statusLabels = {
                  open: { label: "Ricevuta", cls: "bg-amber-100 text-amber-800" },
                  in_progress: { label: "In lavorazione", cls: "bg-blue-100 text-blue-800" },
                  closed: { label: "Completata", cls: "bg-emerald-100 text-emerald-800" },
                };
                const typeLabels = {
                  question: "Domanda",
                  change_request: "Richiesta Modifica",
                  survey: "Sopralluogo",
                };
                const s = statusLabels[r.status] || statusLabels.open;
                return (
                  <div key={r.id} className="p-3 bg-neutral-50 rounded-lg border border-neutral-200 text-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-neutral-800">
                        {typeLabels[r.type] || r.type}
                      </span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${s.cls}`}>
                        {s.label}
                      </span>
                    </div>
                    <p className="text-neutral-600">{r.text}</p>
                    {r.proposedAvailability && r.proposedAvailability.length > 0 && (
                      <p className="text-[11px] text-neutral-500">
                        Disponibilità proposte: {r.proposedAvailability.join(", ")}
                      </p>
                    )}
                    {r.scheduledAt && (
                      <p className="text-[11px] font-medium text-emerald-700">
                        Sopralluogo concordato per il: {new Date(r.scheduledAt).toLocaleDateString("it-IT")}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function ConfermaPreventivoPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-neutral-100 flex items-center justify-center p-6">
          <div className="bg-white border border-neutral-200 rounded-md px-8 py-6 text-sm text-neutral-600">
            Caricamento documento in corso…
          </div>
        </div>
      }
    >
      <ConfermaPreventivoContent />
    </Suspense>
  );
}
