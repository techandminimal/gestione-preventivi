"use client";

import React, { useState } from "react";
import {
  usePreventivi,
  useCreatePreventivo,
  useUpdatePreventivo,
  useDeletePreventivo,
} from "@/hooks/queries/use-preventivi";
import { useCustomers } from "@/hooks/queries/use-customers";
import { useSendEmail } from "@/hooks/queries/use-emails";
import { useSession } from "@/lib/auth-client";
import { QueryResult } from "@/components/query-state/query-result";
import { Modal } from "@/components/ui/modal";
import { PreventivoDocument } from "./preventivo-document";
import { Preventivo } from "@/types/preventive";
import { ModuleItem } from "@/schemas/preventive";
import {
  IconPlus,
  IconSearch,
  IconTrash,
  IconRefresh,
  IconX,
  IconEdit,
  IconMail,
} from "@/components/ui/icons";

type ModuleInput = ModuleItem;

interface PreventivoViewProps {
  onCountChange?: (count: number) => void;
}

const DEFAULT_COMPANY = "Aura Serramenti S.r.l.";
const DEFAULT_CLAIM =
  "Infissi ad Alta Efficienza, Grate e Sistemi di Sicurezza su Misura";
const DEFAULT_OBJECTIVE =
  "Fornitura e posa in opera qualificata di nuovi serramenti ad alta efficienza termoacustica, comprensiva di smontaggio e smaltimento dei vecchi telai, sigillatura perimetrale certificata e predisposizione della documentazione tecnica per l'accesso alle detrazioni fiscali vigenti.";
const DEFAULT_TIMELINE =
  "Rilievo misure esecutivo in cantiere con tecnico specializzato\nProduzione su misura e controllo qualità in stabilimento (3–4 settimane)\nPosa in opera certificata (norma UNI 11673) e smaltimento vecchi infissi";
const DEFAULT_PAYMENT =
  "30% alla conferma dell'ordine e rilievo misure esecutivo, 40% alla consegna dei materiali, 30% a saldo ad ultimazione posa e collaudo.";

const CATALOG_PRESETS: Array<{
  label: string;
  item: Omit<ModuleInput, "code" | "parentCode">;
}> = [
  {
    label: "Finestra 2 Ante PVC",
    item: {
      category: "infisso",
      name: "Finestra 2 Ante Battente",
      dimensions: "120 × 140 cm",
      openingType: "Battente + Anta-ribalta",
      materialProfile: "PVC 76 mm 5 camere Classe A",
      glassType: "Doppio vetro 4/16/4 B.E. + Argon, canalina warm-edge",
      finishColor: "Bianco Satinato",
      accessories: "Maniglia Hoppe Secustik, microventilazione, controtelaio termico",
      description: "Infisso in PVC ad alta tenuta termoacustica.",
      practicalBenefit: "Uw 1,1 W/m²K · Abbattimento acustico 38 dB",
      quantity: 1,
      unitPrice: 1150,
    },
  },
  {
    label: "Portafinestra 2 Ante PVC",
    item: {
      category: "infisso",
      name: "Portafinestra 2 Ante Soglia Ribassata",
      dimensions: "140 × 230 cm",
      openingType: "Battente + Anta-ribalta",
      materialProfile: "PVC 76 mm 5 camere, soglia ribassata H 20 mm",
      glassType: "Stratificato di sicurezza 33.1/14/33.1 B.E. + Argon",
      finishColor: "Bianco Satinato",
      accessories: "Soglia a taglio termico antinciampo, maniglia con chiave",
      description: "Portafinestra di sicurezza senza barriere architettoniche.",
      practicalBenefit: "Vetro antinfortunio · Zero spifferi",
      quantity: 1,
      unitPrice: 1790,
    },
  },
  {
    label: "Scorrevole Alzante Alluminio",
    item: {
      category: "infisso",
      name: "Scorrevole Alzante Panoramico",
      dimensions: "260 × 230 cm",
      openingType: "Scorrevole alzante a 2 ante",
      materialProfile: "Alluminio a Taglio Termico profilo minimale",
      glassType: "Doppio stratificato 44.1/16/33.1 B.E. + Argon",
      finishColor: "Grigio Antracite RAL 7016",
      accessories: "Carrelli portata 300 kg, guida incassata a filo pavimento",
      description: "Sistema scorrevole ad ampie vetrate.",
      practicalBenefit: "Massima luce naturale · Scorrimento fluido",
      quantity: 1,
      unitPrice: 4200,
    },
  },
  {
    label: "Grata Sicurezza RC3",
    item: {
      category: "sicurezza",
      name: "Grata di Sicurezza Apribile con Snodo",
      dimensions: "120 × 140 cm",
      openingType: "Battente apribile interno/esterno con snodo",
      materialProfile: "Acciaio zincato a caldo verniciato a forno",
      glassType: "",
      finishColor: "Grigio Micaceo",
      accessories: "Serratura triplice espansione, cilindro europeo antitrapano (Classe RC3)",
      description: "Sistema antintrusione certificato Classe RC3.",
      practicalBenefit: "Protezione antintrusione certificata · Zero manutenzione",
      quantity: 1,
      unitPrice: 980,
    },
  },
  {
    label: "Persiana Blindata",
    item: {
      category: "sicurezza",
      name: "Persiana Blindata in Acciaio",
      dimensions: "120 × 140 cm",
      openingType: "Battente a 2 ante con lamelle ovali",
      materialProfile: "Acciaio zincato spessore 20/10",
      glassType: "",
      finishColor: "Verde Bosco RAL 6005 / Marrone",
      accessories: "Rostri antistrappo, serratura di sicurezza a 3 punti",
      description: "Persiana blindata ad alta resistenza.",
      practicalBenefit: "Sicurezza passiva + Oscuramento solare",
      quantity: 1,
      unitPrice: 1050,
    },
  },
  {
    label: "Zanzariera Plissettata",
    item: {
      category: "complemento",
      name: "Zanzariera Plissettata Laterale",
      dimensions: "120 × 140 cm",
      openingType: "Scorrimento laterale frizionato",
      materialProfile: "Alluminio estruso guida bassa 4 mm",
      glassType: "",
      finishColor: "In tinta con l'infisso",
      accessories: "Rete plissettata nera ad alta visibilità",
      description: "Zanzariera senza barriere a pavimento.",
      practicalBenefit: "Ingombro ridotto · Facile pulizia",
      quantity: 1,
      unitPrice: 180,
    },
  },
  {
    label: "Avvolgibile Motorizzato",
    item: {
      category: "complemento",
      name: "Avvolgibile Coibentato Motorizzato",
      dimensions: "140 × 230 cm",
      openingType: "Motorizzato con pulsante / radiocomando",
      materialProfile: "Alluminio alta densità coibentato con poliuretano",
      glassType: "",
      finishColor: "Bianco / Grigio Chiaro",
      accessories: "Motore tubolare 40 Nm, finecorsa elettronico, catenaccioli",
      description: "Tapparella coibentata motorizzata.",
      practicalBenefit: "Comfort automatizzato · Isolamento termico cassonetto",
      quantity: 1,
      unitPrice: 650,
    },
  },
];

const STATUSES = [
  { id: "sent", label: "Inviato", dot: "bg-sky-500" },
  { id: "accepted", label: "Accettato", dot: "bg-emerald-500" },
  { id: "rejected", label: "Rifiutato", dot: "bg-red-400" },
] as const;

const eur = (n: number) =>
  n.toLocaleString("it-IT", { style: "currency", currency: "EUR" });

/* ------------------------------------------------------------------ */
/* Primitive UI                                                        */
/* ------------------------------------------------------------------ */

const inputCls =
  "w-full px-3 py-2 text-sm bg-white border border-neutral-300 rounded-md text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:border-neutral-900 transition-colors";

function Field({
  label,
  hint,
  children,
  className = "",
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={`block ${className}`}>
      <span className="block text-xs font-medium text-neutral-700 mb-1.5">{label}</span>
      {children}
      {hint && <span className="block text-[11px] text-neutral-400 mt-1">{hint}</span>}
    </label>
  );
}

function FormSection({
  title,
  aside,
  children,
}: {
  title: string;
  aside?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="py-6 first:pt-0 border-t border-neutral-200 first:border-t-0">
      <div className="flex items-center justify-between mb-4">
        <h4 className="text-sm font-semibold text-neutral-900">{title}</h4>
        {aside}
      </div>
      <div className="space-y-4">{children}</div>
    </section>
  );
}

/* ------------------------------------------------------------------ */

export function PreventivoView({ onCountChange }: PreventivoViewProps) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPreventivo, setEditingPreventivo] = useState<Preventivo | null>(null);
  const [previewPreventivo, setPreviewPreventivo] = useState<Preventivo | null>(null);

  const [quoteNumber, setQuoteNumber] = useState("");
  const [customerId, setCustomerId] = useState<number | "">("");
  const [recipientContact, setRecipientContact] = useState("");
  const [recipientAddress, setRecipientAddress] = useState("");
  const [objective, setObjective] = useState("");
  const [timeline, setTimeline] = useState("");
  const [fornituraFee, setFornituraFee] = useState("");
  const [posaFee, setPosaFee] = useState("");
  const [discountRate, setDiscountRate] = useState<number>(0);
  const [taxDeductionRate, setTaxDeductionRate] = useState(50);
  const [paymentTerms, setPaymentTerms] = useState("");
  const [notes, setNotes] = useState("");
  const [status, setStatus] = useState("draft");
  const [followupDays, setFollowupDays] = useState("3");
  const [autoFollowup, setAutoFollowup] = useState(true);
  const [modules, setModules] = useState<ModuleInput[]>([]);

  const { data: session } = useSession();
  const preventiviQuery = usePreventivi();
  const customersQuery = useCustomers();
  const createMutation = useCreatePreventivo();
  const updateMutation = useUpdatePreventivo();
  const deleteMutation = useDeletePreventivo();
  const sendEmailMutation = useSendEmail();
  const [sendingEmailId, setSendingEmailId] = useState<number | null>(null);
  const [sentSuccessId, setSentSuccessId] = useState<number | null>(null);

  React.useEffect(() => {
    if (preventiviQuery.data && onCountChange) {
      onCountChange(preventiviQuery.data.length);
    }
  }, [preventiviQuery.data, onCountChange]);

  const openCreateModal = () => {
    setEditingPreventivo(null);
    const year = new Date().getFullYear();
    const count = (preventiviQuery.data?.length || 0) + 1;
    setQuoteNumber(`INF-${year}-${String(count).padStart(3, "0")}`);

    const firstCust = customersQuery.data?.[0];
    setCustomerId(firstCust?.id ?? "");
    setRecipientAddress(firstCust?.address || "");
    setRecipientContact(firstCust?.contactPerson || "");

    setObjective(DEFAULT_OBJECTIVE);
    setTimeline(DEFAULT_TIMELINE);
    setFornituraFee("1150.00");
    setPosaFee("350.00");
    setDiscountRate(0);
    setTaxDeductionRate(50);
    setPaymentTerms(DEFAULT_PAYMENT);
    setNotes("• Opere murarie, ponteggi e tinteggiatura a carico del committente.\n• Rilievo misure esecutivo vincolante solo a falsotelai/intonaci finiti.\n• Offerta valida 30 giorni.");
    setStatus("draft");
    setFollowupDays("3");
    setAutoFollowup(true);
    setModules([
      {
        code: "V01",
        ...CATALOG_PRESETS[0].item,
        parentCode: "",
      },
    ]);
    setIsModalOpen(true);
  };

  const openEditModal = (item: Preventivo) => {
    setEditingPreventivo(item);
    setQuoteNumber(item.quoteNumber);
    setCustomerId(item.customerId);
    setRecipientContact(item.recipientContact || "");
    setRecipientAddress(item.recipientAddress || "");
    setObjective(item.objective || DEFAULT_OBJECTIVE);
    setTimeline(item.timeline || DEFAULT_TIMELINE);
    setFornituraFee(item.setupFee || item.totalAmount || "0.00");
    setPosaFee(item.installationFee || item.monthlyFee || "0.00");
    setDiscountRate(item.discountRate ? Number(item.discountRate) : 0);
    setTaxDeductionRate(item.taxDeductionRate ?? 50);
    setPaymentTerms(item.paymentTerms || DEFAULT_PAYMENT);
    setNotes(item.notes || "");
    setStatus(item.status || "draft");
    setFollowupDays(String(item.followupDays ?? 3));
    setAutoFollowup(Boolean(item.autoFollowup));
    setModules(
      Array.isArray(item.modules) && item.modules.length > 0
        ? (item.modules as ModuleInput[])
        : []
    );
    setIsModalOpen(true);
  };

  const handleCustomerChange = (id: number | "") => {
    setCustomerId(id);
    const selected = id ? customersQuery.data?.find((c) => c.id === id) : undefined;
    if (selected?.address) setRecipientAddress(selected.address);
    if (selected?.contactPerson) setRecipientContact(selected.contactPerson);
  };

  const syncFornituraFromModules = (next: ModuleInput[]) => {
    const sum = next.reduce(
      (acc, m) => acc + (m.unitPrice ?? 0) * (m.quantity ?? 1),
      0
    );
    if (sum > 0) setFornituraFee(sum.toFixed(2));
  };

  const handleModuleChange = (
    index: number,
    field: keyof ModuleInput,
    value: string | number
  ) => {
    setModules((prev) => {
      const next = prev.map((m, i) => (i === index ? { ...m, [field]: value } : m));
      if (field === "quantity" || field === "unitPrice") {
        syncFornituraFromModules(next);
      }
      return next;
    });
  };

  const computeNextCode = (
    current: ModuleInput[],
    category: ModuleInput["category"]
  ): { code: string; parentCode: string } => {
    const infissiCount = current.filter(
      (m) => (m.category ?? "infisso") === "infisso"
    ).length;

    if (!category || category === "infisso") {
      return {
        code: `V${String(infissiCount + 1).padStart(2, "0")}`,
        parentCode: "",
      };
    }

    const lastInfisso = [...current]
      .reverse()
      .find((m) => (m.category ?? "infisso") === "infisso" && m.code);
    const parent =
      lastInfisso?.code || `V${String(Math.max(1, infissiCount)).padStart(2, "0")}`;
    const childrenCount = current.filter((m) => m.parentCode === parent).length;
    const suffixLetter = String.fromCharCode(65 + childrenCount);
    return {
      code: `${parent}.${suffixLetter}`,
      parentCode: parent,
    };
  };

  const addModuleRow = () =>
    setModules((prev) => {
      const { code, parentCode } = computeNextCode(prev, "infisso");
      return [
        ...prev,
        {
          code,
          category: "infisso",
          parentCode,
          name: "",
          dimensions: "",
          openingType: "",
          materialProfile: "",
          glassType: "",
          finishColor: "",
          accessories: "",
          description: "",
          practicalBenefit: "",
          quantity: 1,
          unitPrice: 0,
        },
      ];
    });

  const addPresetModule = (
    presetItem: Omit<ModuleInput, "code" | "parentCode">
  ) => {
    setModules((prev) => {
      const { code, parentCode } = computeNextCode(prev, presetItem.category);
      const next: ModuleInput[] = [
        ...prev,
        {
          ...presetItem,
          code,
          parentCode,
        },
      ];
      syncFornituraFromModules(next);
      return next;
    });
  };

  const removeModuleRow = (index: number) => {
    if (modules.length <= 1) return;
    setModules((prev) => {
      const next = prev.filter((_, i) => i !== index);
      syncFornituraFromModules(next);
      return next;
    });
  };

  const fornituraNumeric = parseFloat(fornituraFee || "0") || 0;
  const posaNumeric = parseFloat(posaFee || "0") || 0;
  const lordoImponibile = fornituraNumeric + posaNumeric;
  const scontoApplicato = Math.min(
    lordoImponibile,
    Math.max(0, (lordoImponibile * discountRate) / 100)
  );
  const totaleCalcolato = Math.max(0, lordoImponibile - scontoApplicato);
  const ivaStimata = totaleCalcolato * 0.1;
  const totaleConIva = totaleCalcolato + ivaStimata;
  const risparmioFiscale = (totaleConIva * taxDeductionRate) / 100;
  const costoNettoCliente = totaleConIva - risparmioFiscale;

  const handleSubmitPreventivo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quoteNumber.trim() || !customerId) return;

    const parsedFollowupDays = Number.parseInt(followupDays, 10);
    const resolvedFollowupDays = Number.isNaN(parsedFollowupDays)
      ? 3
      : Math.max(0, parsedFollowupDays);

    const payload = {
      quoteNumber: quoteNumber.trim().toUpperCase(),
      customerId: Number(customerId),
      commercialId: editingPreventivo?.commercialId || session?.user.id || "",
      status,
      totalAmount: totaleCalcolato.toFixed(2),
      setupFee: fornituraNumeric.toFixed(2),
      installationFee: posaNumeric.toFixed(2),
      monthlyFee: "0.00",
      discountRate: Number(discountRate || 0).toFixed(2),
      discountAmount: scontoApplicato.toFixed(2),
      taxDeductionRate: Number(taxDeductionRate) || 0,
      paymentTerms: paymentTerms.trim(),
      notes: notes.trim(),
      companyName: editingPreventivo?.companyName || DEFAULT_COMPANY,
      companyClaim: editingPreventivo?.companyClaim || DEFAULT_CLAIM,
      objective: objective.trim(),
      timeline: timeline.trim(),
      recipientAddress: recipientAddress.trim(),
      recipientContact: recipientContact.trim(),
      modules,
      followupDays: resolvedFollowupDays,
      autoFollowup,
    };

    if (editingPreventivo) {
      updateMutation.mutate(
        {
          id: editingPreventivo.id,
          data: {
            ...payload,
            resendEmail: editingPreventivo.status !== "draft",
          },
        },
        {
          onSuccess: (updated) => {
            setIsModalOpen(false);
            setEditingPreventivo(null);
            setPreviewPreventivo(updated);
          },
        }
      );
    } else {
      if (!payload.commercialId) return;
      createMutation.mutate(payload, {
        onSuccess: (created) => {
          setIsModalOpen(false);
          setPreviewPreventivo(created);
        },
      });
    }
  };

  const preventivi = preventiviQuery.data || [];
  const customers = customersQuery.data || [];
  const customerMap = new Map(customers.map((c) => [c.id, c]));

  const q = search.toLowerCase();
  const filteredPreventivi = preventivi.filter((p) => {
    const clientName = customerMap.get(p.customerId)?.name || "";
    const matchesSearch =
      p.quoteNumber.toLowerCase().includes(q) || clientName.toLowerCase().includes(q);
    const matchesStatus = statusFilter === "all" || p.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const amountOf = (p: Preventivo) => parseFloat(p.totalAmount || "0") || 0;
  const totalVolume = preventivi.reduce((acc, p) => acc + amountOf(p), 0);
  const accepted = preventivi.filter((p) => p.status === "accepted");
  const acceptedVolume = accepted.reduce((acc, p) => acc + amountOf(p), 0);
  const pendingCount = preventivi.filter(
    (p) => p.status === "sent" || p.status === "draft"
  ).length;

  const stats = [
    { label: "Preventivi", value: String(preventivi.length) },
    { label: "Valore totale", value: eur(totalVolume) },
    { label: "Accettati", value: eur(acceptedVolume), note: `${accepted.length} ordini` },
    { label: "In trattativa", value: String(pendingCount) },
  ];

  const isSaving = createMutation.isPending || updateMutation.isPending;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-neutral-950">Preventivi</h2>
          <p className="text-sm text-neutral-500 mt-1">
            Crea, modifica e gestisci i solleciti ai clienti.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-neutral-900 rounded-md hover:bg-neutral-700 transition-colors cursor-pointer"
          >
            <IconPlus className="w-4 h-4" />
            Nuovo preventivo
          </button>
        </div>
      </div>

      {/* Numeri chiave */}
      <dl className="grid grid-cols-2 lg:grid-cols-4 border-y border-neutral-200 divide-x divide-neutral-200">
        {stats.map((s) => (
          <div key={s.label} className="px-5 py-4 first:pl-0">
            <dt className="text-xs text-neutral-500">{s.label}</dt>
            <dd className="mt-1 text-xl font-semibold tabular-nums text-neutral-950">
              {s.value}
              {s.note && (
                <span className="ml-2 text-xs font-normal text-neutral-400">{s.note}</span>
              )}
            </dd>
          </div>
        ))}
      </dl>

      {/* Elenco */}
      <div>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-1 text-sm overflow-x-auto">
            {[{ id: "all", label: "Tutti" }, ...STATUSES].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1.5 rounded-md whitespace-nowrap transition-colors cursor-pointer ${
                  statusFilter === tab.id
                    ? "bg-neutral-100 text-neutral-950 font-medium"
                    : "text-neutral-500 hover:text-neutral-900"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full md:max-w-xs">
            <IconSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400 pointer-events-none" />
            <input
              type="search"
              placeholder="Cerca numero o cliente"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className={`${inputCls} pl-9`}
            />
          </div>
        </div>

        <QueryResult query={preventiviQuery}>
          {() =>
            filteredPreventivi.length === 0 ? (
              <div className="py-16 text-center border-t border-neutral-200">
                <p className="text-sm text-neutral-700">Nessun preventivo trovato</p>
                <p className="text-xs text-neutral-400 mt-1">
                  {preventivi.length === 0
                    ? "Crea il primo preventivo per iniziare."
                    : "Prova a cambiare filtro o ricerca."}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-y border-neutral-200 text-xs text-neutral-500">
                      <th className="py-2.5 pr-4 font-medium">Numero</th>
                      <th className="py-2.5 px-4 font-medium">Cliente</th>
                      <th className="py-2.5 px-4 font-medium text-right">Totale</th>
                      <th className="py-2.5 px-4 font-medium">Stato</th>
                      <th className="py-2.5 px-4 font-medium">Data &amp; Sollecito</th>
                      <th className="py-2.5 pl-4 text-right font-medium">Azioni</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {filteredPreventivi.map((item) => {
                      const client = customerMap.get(item.customerId);
                      const st = STATUSES.find((s) => s.id === item.status) ?? STATUSES[0];
                      return (
                        <tr
                          key={item.id}
                          onClick={() => setPreviewPreventivo(item)}
                          className="group hover:bg-neutral-50 cursor-pointer"
                        >
                          <td className="py-3 pr-4 font-mono text-xs text-neutral-900">
                            {item.quoteNumber}
                          </td>
                          <td className="py-3 px-4">
                            <p className="text-neutral-900">
                              {client?.name || `Cliente #${item.customerId}`}
                            </p>
                            {item.recipientAddress && (
                              <p className="text-xs text-neutral-400 truncate max-w-xs">
                                {item.recipientAddress}
                              </p>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right tabular-nums text-neutral-900">
                            {eur(amountOf(item))}
                          </td>
                          <td className="py-3 px-4">
                            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 text-xs text-neutral-700 bg-neutral-50 border border-neutral-200 rounded-md">
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${st.dot}`}
                              />
                              {st.label}
                            </span>
                          </td>
                          <td
                            className="py-3 px-4 text-xs text-neutral-500 tabular-nums"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div>
                              {new Date(item.createdAt).toLocaleDateString("it-IT", {
                                day: "2-digit",
                                month: "short",
                                year: "numeric",
                              })}
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                updateMutation.mutate({
                                  id: item.id,
                                  data: { autoFollowup: !item.autoFollowup },
                                })
                              }
                              title={
                                item.autoFollowup
                                  ? `Sollecito automatico attivo (${item.followupDays}gg) — clicca per disattivare`
                                  : "Sollecito automatico disattivato — clicca per attivare"
                              }
                              className={`mt-0.5 inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded border transition-colors cursor-pointer ${
                                item.autoFollowup
                                  ? "bg-sky-50 text-sky-700 border-sky-200 hover:bg-sky-100"
                                  : "bg-neutral-50 text-neutral-400 border-neutral-200 hover:text-neutral-600"
                              }`}
                            >
                              {item.autoFollowup
                                ? `Auto: dopo ${item.followupDays} gg`
                                : "Auto: disattivato"}
                            </button>
                          </td>
                          <td
                            className="py-3 pl-4 text-right whitespace-nowrap"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="inline-flex items-center gap-1.5">
                              {item.status !== "accepted" && (
                                <button
                                  type="button"
                                  disabled={sendingEmailId === item.id || !client?.email}
                                  onClick={() => {
                                    if (!client?.email) return;
                                    setSendingEmailId(item.id);
                                    setSentSuccessId(null);
                                    sendEmailMutation.mutate(
                                      {
                                        preventiveId: item.id,
                                        commercialId:
                                          item.commercialId || session?.user.id || "system",
                                        destinatario: client.email,
                                        emailType:
                                          item.status === "sent"
                                            ? "followup"
                                            : "initial_quote",
                                        status: "queued",
                                      },
                                      {
                                        onSuccess: () => {
                                          setSentSuccessId(item.id);
                                          setTimeout(() => {
                                            setSentSuccessId((prev) =>
                                              prev === item.id ? null : prev
                                            );
                                          }, 4000);
                                        },
                                        onError: () => {
                                          alert(
                                            `Impossibile inviare il sollecito a ${client.email}. Verifica l'indirizzo email del cliente.`
                                          );
                                        },
                                        onSettled: () => setSendingEmailId(null),
                                      }
                                    );
                                  }}
                                  title={
                                    client?.email
                                      ? `Invia sollecito email con PDF a ${client.email}`
                                      : "Email cliente non disponibile"
                                  }
                                  className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded border transition cursor-pointer disabled:opacity-40 ${
                                    sentSuccessId === item.id
                                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                      : "bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100"
                                  }`}
                                  aria-label="Invia sollecito email"
                                >
                                  <IconMail
                                    className={`w-3.5 h-3.5 ${
                                      sendingEmailId === item.id ? "animate-pulse" : ""
                                    }`}
                                  />
                                  <span>
                                    {sendingEmailId === item.id
                                      ? "Invio…"
                                      : sentSuccessId === item.id
                                      ? "Inviato ✓"
                                      : "Sollecita"}
                                  </span>
                                </button>
                              )}
                              {item.status !== "accepted" && (
                                <button
                                  type="button"
                                  onClick={() => openEditModal(item)}
                                  title="Modifica preventivo e rinvia versione aggiornata"
                                  className="p-1.5 text-neutral-400 hover:text-neutral-900 hover:bg-neutral-100 rounded transition cursor-pointer"
                                  aria-label="Modifica preventivo"
                                >
                                  <IconEdit className="w-4 h-4" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  if (confirm(`Eliminare il preventivo ${item.quoteNumber}?`)) {
                                    deleteMutation.mutate(item.id);
                                  }
                                }}
                                className="p-1.5 text-neutral-400 hover:text-red-600 hover:bg-red-50 rounded transition cursor-pointer"
                                aria-label="Elimina preventivo"
                              >
                                <IconTrash className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )
          }
        </QueryResult>
      </div>

      {/* ============ Modale creazione / modifica preventivo ============ */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingPreventivo(null);
        }}
        maxWidth="max-w-3xl"
        title={editingPreventivo ? "Modifica preventivo" : "Nuovo preventivo"}
        subtitle={quoteNumber}
      >
        <form onSubmit={handleSubmitPreventivo}>
          <FormSection title="Cliente">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Field label="Cliente" className="sm:col-span-2">
                <select
                  required
                  value={customerId}
                  onChange={(e) => handleCustomerChange(Number(e.target.value) || "")}
                  className={inputCls}
                >
                  <option value="">Seleziona…</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Numero">
                <input
                  type="text"
                  required
                  value={quoteNumber}
                  onChange={(e) => setQuoteNumber(e.target.value)}
                  className={`${inputCls} font-mono`}
                />
              </Field>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Referente">
                <input
                  type="text"
                  value={recipientContact}
                  onChange={(e) => setRecipientContact(e.target.value)}
                  placeholder="C.A. Sig. Mario Rossi"
                  className={inputCls}
                />
              </Field>
              <Field label="Indirizzo cantiere">
                <input
                  type="text"
                  value={recipientAddress}
                  onChange={(e) => setRecipientAddress(e.target.value)}
                  placeholder="Via, civico, città"
                  className={inputCls}
                />
              </Field>
            </div>
          </FormSection>

          <FormSection title="Oggetto">
            <textarea
              rows={3}
              required
              value={objective}
              onChange={(e) => setObjective(e.target.value)}
              aria-label="Oggetto dell'intervento"
              className={`${inputCls} leading-relaxed`}
            />
          </FormSection>

          <FormSection
            title="Voci e Abaco Vani"
            aside={
              <button
                type="button"
                onClick={addModuleRow}
                className="inline-flex items-center gap-1 text-xs font-medium text-neutral-600 hover:text-neutral-950 cursor-pointer"
              >
                <IconPlus className="w-3.5 h-3.5" />
                Voce vuota
              </button>
            }
          >
            {/* Barra Catalogo / Listino Rapido */}
            <div className="p-3 bg-neutral-50 border border-neutral-200 rounded-md space-y-2">
              <span className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                Aggiungi rapido da listino tipologie:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {CATALOG_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => addPresetModule(preset.item)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-neutral-800 bg-white border border-neutral-300 rounded hover:border-neutral-900 hover:bg-neutral-100 transition-colors cursor-pointer"
                  >
                    <IconPlus className="w-3 h-3 text-neutral-500" />
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <ol className="space-y-3">
              {modules.map((m, index) => (
                <li
                  key={index}
                  className="grid grid-cols-[1.5rem_1fr_auto] gap-x-3 gap-y-2 p-4 border border-neutral-200 rounded-md"
                >
                  <span className="text-xs text-neutral-400 tabular-nums pt-2.5">
                    {index + 1}
                  </span>
                  <div className="space-y-2.5">
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                      <input
                        type="text"
                        value={m.code ?? ""}
                        onChange={(e) => handleModuleChange(index, "code", e.target.value)}
                        placeholder="Cod. (V01)"
                        aria-label="Codice vano"
                        className={`${inputCls} font-mono sm:col-span-2`}
                      />
                      <select
                        value={m.category ?? "infisso"}
                        onChange={(e) =>
                          handleModuleChange(
                            index,
                            "category",
                            e.target.value as NonNullable<ModuleInput["category"]>
                          )
                        }
                        aria-label="Tipologia voce"
                        className={`${inputCls} sm:col-span-3`}
                      >
                        <option value="infisso">Infisso</option>
                        <option value="sicurezza">Sicurezza (Grate/Persiane)</option>
                        <option value="complemento">Complemento (Zanz./Tapp.)</option>
                      </select>
                      <input
                        type="text"
                        required
                        value={m.name}
                        onChange={(e) => handleModuleChange(index, "name", e.target.value)}
                        placeholder="Stanza e tipologia (es. Cucina - Finestra 2 ante)"
                        aria-label="Voce"
                        className={`${inputCls} font-medium sm:col-span-7`}
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                      <input
                        type="text"
                        value={m.dimensions ?? ""}
                        onChange={(e) => handleModuleChange(index, "dimensions", e.target.value)}
                        placeholder="Misure B × H (es. 120 × 140 cm)"
                        aria-label="Dimensioni"
                        className={`${inputCls} sm:col-span-4`}
                      />
                      <input
                        type="text"
                        value={m.openingType ?? ""}
                        onChange={(e) => handleModuleChange(index, "openingType", e.target.value)}
                        placeholder="Apertura (es. Anta-ribalta, Scorrevole)"
                        aria-label="Senso di apertura"
                        className={`${inputCls} sm:col-span-4`}
                      />
                      <input
                        type="text"
                        value={m.parentCode ?? ""}
                        onChange={(e) => handleModuleChange(index, "parentCode", e.target.value)}
                        placeholder="Abbinato a (es. V01)"
                        aria-label="Vano abbinato"
                        className={`${inputCls} font-mono sm:col-span-4`}
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={m.materialProfile ?? ""}
                        onChange={(e) =>
                          handleModuleChange(index, "materialProfile", e.target.value)
                        }
                        placeholder="Materiale / Profilo (es. PVC 76 mm, Alluminio TT)"
                        aria-label="Materiale e profilo"
                        className={inputCls}
                      />
                      <input
                        type="text"
                        value={m.glassType ?? ""}
                        onChange={(e) => handleModuleChange(index, "glassType", e.target.value)}
                        placeholder="Vetro (es. Doppio 4/16/4 B.E. Argon, Stratificato)"
                        aria-label="Tipologia di vetro"
                        className={inputCls}
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                      <input
                        type="text"
                        value={m.finishColor ?? ""}
                        onChange={(e) => handleModuleChange(index, "finishColor", e.target.value)}
                        placeholder="Colore / Finitura (es. RAL 7016, Effetto legno)"
                        aria-label="Colore e finitura"
                        className={`${inputCls} sm:col-span-4`}
                      />
                      <input
                        type="text"
                        value={m.accessories ?? ""}
                        onChange={(e) => handleModuleChange(index, "accessories", e.target.value)}
                        placeholder="Accessori (maniglie, soglie, controtelai...)"
                        aria-label="Accessori"
                        className={`${inputCls} sm:col-span-4`}
                      />
                      <input
                        type="number"
                        min={1}
                        step={1}
                        value={m.quantity ?? 1}
                        onChange={(e) =>
                          handleModuleChange(
                            index,
                            "quantity",
                            Math.max(1, parseInt(e.target.value, 10) || 1)
                          )
                        }
                        placeholder="Qtà"
                        aria-label="Quantità"
                        title="Quantità"
                        className={`${inputCls} tabular-nums sm:col-span-2`}
                      />
                      <input
                        type="number"
                        min={0}
                        step="0.01"
                        value={m.unitPrice ?? 0}
                        onChange={(e) =>
                          handleModuleChange(
                            index,
                            "unitPrice",
                            Math.max(0, parseFloat(e.target.value) || 0)
                          )
                        }
                        placeholder="Prezzo (€)"
                        aria-label="Prezzo unitario"
                        title="Prezzo unitario (€)"
                        className={`${inputCls} tabular-nums sm:col-span-2`}
                      />
                    </div>

                    <input
                      type="text"
                      value={m.practicalBenefit}
                      onChange={(e) =>
                        handleModuleChange(index, "practicalBenefit", e.target.value)
                      }
                      placeholder="Prestazioni / note (es. Uw 1,1 W/m²K · Isolamento 38 dB)"
                      aria-label="Prestazioni"
                      className={`${inputCls} text-neutral-600`}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => removeModuleRow(index)}
                    disabled={modules.length <= 1}
                    className="self-start p-1.5 text-neutral-300 hover:text-red-600 disabled:invisible cursor-pointer"
                    aria-label="Rimuovi voce"
                  >
                    <IconX className="w-4 h-4" />
                  </button>
                </li>
              ))}
            </ol>
          </FormSection>

          <FormSection title="Tempistiche">
            <Field label="Una fase per riga">
              <textarea
                rows={3}
                required
                value={timeline}
                onChange={(e) => setTimeline(e.target.value)}
                className={`${inputCls} leading-relaxed`}
              />
            </Field>
          </FormSection>

          <FormSection title="Prezzi e pagamento">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <Field label="Fornitura (€)">
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={fornituraFee}
                  onChange={(e) => setFornituraFee(e.target.value)}
                  className={`${inputCls} tabular-nums`}
                />
              </Field>
              <Field label="Posa e smaltimento (€)">
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={posaFee}
                  onChange={(e) => setPosaFee(e.target.value)}
                  className={`${inputCls} tabular-nums`}
                />
              </Field>
              <Field label="Sconto commerciale (%)">
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  max="100"
                  value={discountRate === 0 ? "" : discountRate}
                  placeholder="0%"
                  onChange={(e) => {
                    const val = parseFloat(e.target.value);
                    setDiscountRate(isNaN(val) ? 0 : Math.min(100, Math.max(0, val)));
                  }}
                  className={`${inputCls} tabular-nums`}
                />
              </Field>
              <Field label="Detrazione fiscale">
                <select
                  value={taxDeductionRate}
                  onChange={(e) => setTaxDeductionRate(Number(e.target.value))}
                  className={inputCls}
                >
                  <option value={50}>50% — Bonus Casa</option>
                  <option value={65}>65% — Ecobonus</option>
                  <option value={0}>Nessuna</option>
                </select>
              </Field>
            </div>

            <dl className="text-sm tabular-nums bg-neutral-50 rounded-md px-4 py-3 space-y-1">
              {discountRate > 0 && (
                <>
                  <div className="flex justify-between text-neutral-500">
                    <dt>Subtotale Lordo Imponibile</dt>
                    <dd>{eur(lordoImponibile)}</dd>
                  </div>
                  <div className="flex justify-between text-emerald-600 font-medium">
                    <dt>Sconto Commerciale ({discountRate}%)</dt>
                    <dd>- {eur(scontoApplicato)}</dd>
                  </div>
                </>
              )}
              <div className="flex justify-between text-neutral-600">
                <dt>Totale Imponibile Netto</dt>
                <dd>{eur(totaleCalcolato)}</dd>
              </div>
              <div className="flex justify-between text-neutral-600">
                <dt>IVA 10% (agevolata stimata)</dt>
                <dd>{eur(ivaStimata)}</dd>
              </div>
              <div className="flex justify-between font-medium text-neutral-950 pt-1 border-t border-neutral-200">
                <dt>Totale Documento (IVA incl.)</dt>
                <dd>{eur(totaleConIva)}</dd>
              </div>
              {taxDeductionRate > 0 && (
                <>
                  <div className="flex justify-between text-neutral-500 pt-1">
                    <dt>Recupero IRPEF {taxDeductionRate}% (10 anni)</dt>
                    <dd>{eur(risparmioFiscale)}</dd>
                  </div>
                  <div className="flex justify-between text-neutral-700">
                    <dt>Spesa netta stimata post-recupero</dt>
                    <dd>{eur(costoNettoCliente)}</dd>
                  </div>
                </>
              )}
            </dl>

            <Field label="Condizioni di pagamento">
              <textarea
                rows={2}
                value={paymentTerms}
                onChange={(e) => setPaymentTerms(e.target.value)}
                className={inputCls}
              />
            </Field>

            <Field
              label="Note e avvertenze"
            >
              <textarea
                rows={3}
                placeholder="• Opere murarie, ponteggi e tinteggiature a carico del committente.&#10;• Rilievo misure esecutivo vincolante solo a falsotelai finiti."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className={inputCls}
              />
            </Field>
          </FormSection>

          <details className="group py-6 border-t border-neutral-200">
            <summary className="text-sm font-semibold text-neutral-900 cursor-pointer list-none flex items-center justify-between">
              Altre impostazioni
              <span className="text-xs font-normal text-neutral-400 group-open:hidden">
                sollecito
              </span>
            </summary>
            <div className="space-y-4 mt-4">
              <Field label="Sollecito dopo (giorni)" hint="Imposta 0 per inviare il sollecito subito (utile per test)">
                <input
                  type="number"
                  min="0"
                  value={followupDays}
                  onChange={(e) => setFollowupDays(e.target.value)}
                  className={inputCls}
                />
              </Field>
              <label className="flex items-center gap-2.5 pt-1 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={autoFollowup}
                  onChange={(e) => setAutoFollowup(e.target.checked)}
                  className="w-4 h-4 rounded border-neutral-300 text-neutral-900 focus:ring-neutral-900"
                />
                <span className="text-xs font-medium text-neutral-800">
                  Invia sollecito automatico via email dopo {followupDays || "—"}{" "}
                  {followupDays === "1" ? "giorno" : "giorni"} se il preventivo resta in attesa
                </span>
              </label>
            </div>
          </details>

          {(createMutation.isError || updateMutation.isError) && (
            <p role="alert" className="text-sm text-red-600 mb-3">
              {createMutation.error?.message || updateMutation.error?.message}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-4 border-t border-neutral-200">
            <button
              type="button"
              onClick={() => {
                setIsModalOpen(false);
                setEditingPreventivo(null);
              }}
              className="px-4 py-2 text-sm text-neutral-600 hover:text-neutral-950 cursor-pointer"
            >
              Annulla
            </button>
            <button
              type="submit"
              disabled={isSaving || !session}
              className="px-4 py-2 text-sm font-medium text-white bg-neutral-900 hover:bg-neutral-700 rounded-md transition-colors disabled:opacity-50 cursor-pointer"
            >
              {isSaving
                ? "Salvataggio…"
                : editingPreventivo
                ? editingPreventivo.status !== "draft"
                  ? "Salva e rinvia PDF via email"
                  : "Salva modifiche"
                : "Crea preventivo"}
            </button>
          </div>
        </form>
      </Modal>

      {previewPreventivo && (
        <PreventivoDocument
          preventivo={previewPreventivo}
          customer={customerMap.get(previewPreventivo.customerId)}
          onClose={() => setPreviewPreventivo(null)}
          onEdit={
            previewPreventivo.status !== "accepted"
              ? () => {
                  const target = previewPreventivo;
                  setPreviewPreventivo(null);
                  openEditModal(target);
                }
              : undefined
          }
        />
      )}
    </div>
  );
}
