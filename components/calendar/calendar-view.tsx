"use client";

import React, { useState, useMemo } from "react";
import {
  useAppointments,
  useCreateAppointment,
  useUpdateAppointment,
  useDeleteAppointment,
} from "@/hooks/queries/use-appointments";
import { useCustomers } from "@/hooks/queries/use-customers";
import { useCommesse } from "@/hooks/queries/use-commesse";
import { useQuoteRequests } from "@/hooks/queries/use-quote-requests";
import { QueryResult } from "@/components/query-state/query-result";
import { Modal } from "@/components/ui/modal";
import {
  IconCalendar,
  IconPlus,
  IconAlertCircle,
  IconUsers,
  IconTrash,
} from "@/components/ui/icons";
import type {
  AppointmentStatus,
  AppointmentType,
  AppointmentWithRelations,
} from "@/types/appointment";
import type {
  CreateAppointmentInput,
} from "@/schemas/appointment";

const TYPE_CONFIG: Record<
  AppointmentType,
  { label: string; badgeCls: string; dotCls: string }
> = {
  sopralluogo: {
    label: "Sopralluogo",
    badgeCls: "bg-amber-500/10 text-amber-700 border-amber-500/20",
    dotCls: "bg-amber-500",
  },
  rilievo: {
    label: "Rilievo misure",
    badgeCls: "bg-blue-500/10 text-blue-700 border-blue-500/20",
    dotCls: "bg-blue-500",
  },
  consegna: {
    label: "Consegna",
    badgeCls: "bg-purple-500/10 text-purple-700 border-purple-500/20",
    dotCls: "bg-purple-500",
  },
  posa: {
    label: "Posa in opera",
    badgeCls: "bg-indigo-500/10 text-indigo-700 border-indigo-500/20",
    dotCls: "bg-indigo-500",
  },
};

const STATUS_CONFIG: Record<
  AppointmentStatus,
  { label: string; cls: string }
> = {
  proposto: { label: "Proposto", cls: "bg-amber-50 text-amber-700 border-amber-200" },
  confermato: { label: "Confermato", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  completato: { label: "Completato", cls: "bg-slate-100 text-slate-700 border-slate-200" },
  riprogrammato: { label: "Riprogrammato", cls: "bg-rose-50 text-rose-700 border-rose-200" },
};

export function CalendarView() {
  const [viewMode, setViewMode] = useState<"week" | "month" | "list">("week");
  const [currentDate, setCurrentDate] = useState<Date>(new Date());
  const [filterType, setFilterType] = useState<string>("all");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [filterTeam, setFilterTeam] = useState<string>("all");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAppointment, setEditingAppointment] = useState<AppointmentWithRelations | null>(null);

  const appointmentsQuery = useAppointments();
  const customersQuery = useCustomers();
  const commesseQuery = useCommesse();
  const quoteRequestsQuery = useQuoteRequests({ type: "survey", status: "open" });

  const createMutation = useCreateAppointment();
  const updateMutation = useUpdateAppointment();
  const deleteMutation = useDeleteAppointment();

  const appointments = useMemo(
    () => appointmentsQuery.data ?? [],
    [appointmentsQuery.data]
  );
  const customers = useMemo(() => customersQuery.data ?? [], [customersQuery.data]);
  const commesse = useMemo(() => commesseQuery.data ?? [], [commesseQuery.data]);
  const pendingSurveys = useMemo(
    () => quoteRequestsQuery.data ?? [],
    [quoteRequestsQuery.data]
  );

  // Form State
  const [formData, setFormData] = useState<{
    customerId: number | "";
    commessaId: number | "";
    type: AppointmentType;
    title: string;
    status: AppointmentStatus;
    startDate: string; // YYYY-MM-DDTHH:mm
    durationMinutes: number;
    address: string;
    assignedTeam: string;
    notes: string;
  }>({
    customerId: "",
    commessaId: "",
    type: "sopralluogo",
    title: "",
    status: "confermato",
    startDate: new Date().toISOString().slice(0, 16),
    durationMinutes: 60,
    address: "",
    assignedTeam: "",
    notes: "",
  });

  const [formConflictWarning, setFormConflictWarning] = useState<string | null>(null);

  // Date range helpers for Week and Month
  const currentMonthEnd = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0);

  const startOfWeek = useMemo(() => {
    const d = new Date(currentDate);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1); // Lunedì come primo giorno
    return new Date(d.setDate(diff));
  }, [currentDate]);

  const weekDays = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(startOfWeek);
      d.setDate(d.getDate() + i);
      return d;
    });
  }, [startOfWeek]);

  // Filtro
  const filteredAppointments = useMemo(() => {
    return appointments.filter((apt) => {
      if (filterType !== "all" && apt.type !== filterType) return false;
      if (filterStatus !== "all" && apt.status !== filterStatus) return false;
      if (filterTeam !== "all" && apt.assignedTeam !== filterTeam) return false;
      return true;
    });
  }, [appointments, filterType, filterStatus, filterTeam]);

  // Lista squadre uniche per filtro
  const availableTeams = useMemo(() => {
    const set = new Set<string>();
    appointments.forEach((a) => {
      if (a.assignedTeam) set.add(a.assignedTeam);
    });
    return Array.from(set);
  }, [appointments]);

  const openNewModal = (prefill?: Partial<typeof formData>) => {
    setEditingAppointment(null);
    setFormConflictWarning(null);
    setFormData({
      customerId: prefill?.customerId || (customers[0]?.id ?? ""),
      commessaId: prefill?.commessaId || "",
      type: prefill?.type || "sopralluogo",
      title: prefill?.title || "Sopralluogo tecnico in cantiere",
      status: prefill?.status || "confermato",
      startDate: prefill?.startDate || new Date().toISOString().slice(0, 16),
      durationMinutes: prefill?.durationMinutes || 60,
      address: prefill?.address || "",
      assignedTeam: prefill?.assignedTeam || "",
      notes: prefill?.notes || "",
    });
    setIsModalOpen(true);
  };

  const openEditModal = (apt: AppointmentWithRelations) => {
    setEditingAppointment(apt);
    setFormConflictWarning(
      apt.hasConflict && apt.conflictDetails?.length
        ? apt.conflictDetails.join(" | ")
        : null
    );
    const dateStr = new Date(apt.startDate).toISOString().slice(0, 16);
    setFormData({
      customerId: apt.customerId,
      commessaId: apt.commessaId || "",
      type: apt.type as AppointmentType,
      title: apt.title,
      status: apt.status as AppointmentStatus,
      startDate: dateStr,
      durationMinutes: apt.durationMinutes,
      address: apt.address || "",
      assignedTeam: apt.assignedTeam || "",
      notes: apt.notes || "",
    });
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.customerId) return;

    const payload: CreateAppointmentInput = {
      customerId: Number(formData.customerId),
      commessaId: formData.commessaId ? Number(formData.commessaId) : null,
      type: formData.type,
      title: formData.title,
      status: formData.status,
      startDate: new Date(formData.startDate),
      durationMinutes: Number(formData.durationMinutes),
      address: formData.address || null,
      assignedTeam: formData.assignedTeam || null,
      notes: formData.notes || null,
    };

    try {
      if (editingAppointment) {
        const res = await updateMutation.mutateAsync({
          id: editingAppointment.id,
          data: payload,
        });
        if (res.hasConflict && res.conflictDetails?.length) {
          alert(`Salvataggio completato con avviso di conflitto:\n${res.conflictDetails.join("\n")}`);
        }
      } else {
        const res = await createMutation.mutateAsync(payload);
        if (res.hasConflict && res.conflictDetails?.length) {
          alert(`Appuntamento creato con avviso di conflitto:\n${res.conflictDetails.join("\n")}`);
        }
      }
      setIsModalOpen(false);
    } catch (err) {
      console.error("Errore salvataggio appuntamento:", err);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Sei sicuro di voler eliminare questo appuntamento dal calendario?")) return;
    try {
      await deleteMutation.mutateAsync(id);
      if (editingAppointment?.id === id) {
        setIsModalOpen(false);
      }
    } catch (err) {
      console.error("Errore cancellazione appuntamento:", err);
    }
  };

  return (
    <div className="p-4 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-5 border-neutral-200">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900 tracking-tight flex items-center gap-2">
            <IconCalendar className="w-6 h-6 text-[#b89b68]" />
            Calendario Operativo
          </h1>
          <p className="text-sm text-neutral-500 mt-1">
            Pianificazione di sopralluoghi, rilievi esecutivi, consegne e posa con rilevamento conflitti di orario.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => openNewModal()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#b89b68] text-white hover:bg-[#a68a57] transition-colors cursor-pointer shadow-sm"
          >
            <IconPlus className="w-4 h-4" />
            Nuovo Appuntamento
          </button>
        </div>
      </div>

      {/* Proposte sopralluogo in attesa dal portale */}
      {pendingSurveys.length > 0 && (
        <div className="bg-amber-50/80 border border-amber-200 rounded-xl p-4 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-950">
              <IconAlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                {pendingSurveys.length} richiesta/e di sopralluogo con disponibilità proposte dai clienti
              </span>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-1">
            {pendingSurveys.map((req) => (
              <div
                key={req.id}
                className="bg-white p-3 rounded-lg border border-amber-200/80 text-xs shadow-2xs flex flex-col justify-between"
              >
                <div className="space-y-1">
                  <div className="font-semibold text-neutral-900 flex justify-between">
                    <span>{req.preventive?.customer?.name || "Cliente"}</span>
                    <span className="text-[10px] text-neutral-500">{req.preventive?.quoteNumber}</span>
                  </div>
                  <p className="text-[11px] text-neutral-600 line-clamp-2">{req.text}</p>
                  {req.proposedAvailability && req.proposedAvailability.length > 0 && (
                    <div className="text-[11px] font-medium text-amber-800 bg-amber-50 p-1.5 rounded">
                      Proposte: {req.proposedAvailability.join(" · ")}
                    </div>
                  )}
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    type="button"
                    onClick={() =>
                      openNewModal({
                        customerId: req.preventive?.customer?.id,
                        commessaId: "",
                        type: "sopralluogo",
                        title: `Sopralluogo per ${req.preventive?.quoteNumber}`,
                        address: req.preventive?.customer?.address || "",
                        notes: `Confermata proposta cliente: ${req.proposedAvailability?.join(" | ") || ""}`,
                      })
                    }
                    className="px-2.5 py-1 text-[11px] font-semibold rounded bg-amber-600 text-white hover:bg-amber-700 cursor-pointer"
                  >
                    Conferma a Calendario
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Bar Controls (Visualizzazione, navigazione date e filtri) */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-white p-3.5 rounded-xl border border-neutral-200">
        {/* Switch Vista */}
        <div className="flex items-center gap-1 bg-neutral-100 p-1 rounded-lg self-start">
          <button
            type="button"
            onClick={() => setViewMode("week")}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all cursor-pointer ${
              viewMode === "week"
                ? "bg-white text-neutral-900 shadow-2xs"
                : "text-neutral-600 hover:text-neutral-900"
            }`}
          >
            Settimanale
          </button>
          <button
            type="button"
            onClick={() => setViewMode("month")}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all cursor-pointer ${
              viewMode === "month"
                ? "bg-white text-neutral-900 shadow-2xs"
                : "text-neutral-600 hover:text-neutral-900"
            }`}
          >
            Mensile
          </button>
          <button
            type="button"
            onClick={() => setViewMode("list")}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all cursor-pointer ${
              viewMode === "list"
                ? "bg-white text-neutral-900 shadow-2xs"
                : "text-neutral-600 hover:text-neutral-900"
            }`}
          >
            Elenco
          </button>
        </div>

        {/* Date Selector */}
        <div className="flex items-center gap-2 self-start lg:self-auto">
          <button
            type="button"
            onClick={() => {
              const d = new Date(currentDate);
              if (viewMode === "week") d.setDate(d.getDate() - 7);
              else if (viewMode === "month") d.setMonth(d.getMonth() - 1);
              else d.setDate(d.getDate() - 1);
              setCurrentDate(d);
            }}
            className="p-1.5 rounded-md border border-neutral-200 hover:bg-neutral-50 text-neutral-700 cursor-pointer"
          >
            ←
          </button>
          <button
            type="button"
            onClick={() => setCurrentDate(new Date())}
            className="px-2.5 py-1 text-xs font-medium rounded-md border border-neutral-200 hover:bg-neutral-50 text-neutral-700 cursor-pointer"
          >
            Oggi
          </button>
          <button
            type="button"
            onClick={() => {
              const d = new Date(currentDate);
              if (viewMode === "week") d.setDate(d.getDate() + 7);
              else if (viewMode === "month") d.setMonth(d.getMonth() + 1);
              else d.setDate(d.getDate() + 1);
              setCurrentDate(d);
            }}
            className="p-1.5 rounded-md border border-neutral-200 hover:bg-neutral-50 text-neutral-700 cursor-pointer"
          >
            →
          </button>

          <span className="text-xs font-bold text-neutral-800 ml-1">
            {viewMode === "month"
              ? currentDate.toLocaleDateString("it-IT", { month: "long", year: "numeric" })
              : `Settimana del ${startOfWeek.toLocaleDateString("it-IT", { day: "numeric", month: "short", year: "numeric" })}`}
          </span>
        </div>

        {/* Filters */}
        <div className="flex items-center gap-2 flex-wrap">
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="ui-input text-xs font-medium py-1"
          >
            <option value="all">Tutti i tipi</option>
            <option value="sopralluogo">Sopralluoghi</option>
            <option value="rilievo">Rilievi</option>
            <option value="consegna">Consegne</option>
            <option value="posa">Posa in opera</option>
          </select>

          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="ui-input text-xs font-medium py-1"
          >
            <option value="all">Tutti gli stati</option>
            <option value="confermato">Confermati</option>
            <option value="proposto">Proposti</option>
            <option value="completato">Completati</option>
            <option value="riprogrammato">Riprogrammati</option>
          </select>

          {availableTeams.length > 0 && (
            <select
              value={filterTeam}
              onChange={(e) => setFilterTeam(e.target.value)}
              className="ui-input text-xs font-medium py-1"
            >
              <option value="all">Tutte le squadre</option>
              {availableTeams.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Main Calendar Content */}
      <QueryResult
        query={appointmentsQuery}
        isEmpty={() => filteredAppointments.length === 0 && viewMode === "list"}
        emptyFallback={
          <div className="p-8 text-center text-sm text-neutral-500">
            Nessun appuntamento trovato con i filtri attuali.
          </div>
        }
      >
        {() => (
          <>
        {/* VISTA SETTIMANALE */}
        {viewMode === "week" && (
          <div className="grid grid-cols-1 sm:grid-cols-7 gap-2 bg-neutral-200/50 p-2 rounded-xl">
            {weekDays.map((day, idx) => {
              const dayStr = day.toISOString().split("T")[0];
              const isToday = new Date().toISOString().split("T")[0] === dayStr;
              const dayAppointments = filteredAppointments.filter((a) => {
                const aDateStr = new Date(a.startDate).toISOString().split("T")[0];
                return aDateStr === dayStr;
              });

              return (
                <div
                  key={idx}
                  className={`min-h-[220px] rounded-lg p-2.5 flex flex-col bg-white border ${
                    isToday ? "border-[#b89b68] shadow-xs ring-1 ring-[#b89b68]/30" : "border-neutral-200"
                  }`}
                >
                  <div className="flex items-center justify-between pb-2 border-b border-neutral-100">
                    <span className={`text-[11px] font-bold ${isToday ? "text-[#b89b68]" : "text-neutral-700"}`}>
                      {day.toLocaleDateString("it-IT", { weekday: "short" }).toUpperCase()}
                    </span>
                    <span
                      className={`text-xs font-semibold px-1.5 py-0.5 rounded-full ${
                        isToday ? "bg-[#b89b68] text-white" : "text-neutral-500"
                      }`}
                    >
                      {day.getDate()}
                    </span>
                  </div>

                  {/* Appointments per day */}
                  <div className="mt-2 space-y-1.5 flex-1">
                    {dayAppointments.length === 0 ? (
                      <span className="text-[10px] text-neutral-300 block pt-4 text-center">
                        Nessun evento
                      </span>
                    ) : (
                      dayAppointments.map((apt) => {
                        const typeInfo = TYPE_CONFIG[apt.type as AppointmentType] || TYPE_CONFIG.sopralluogo;
                        const timeStr = new Date(apt.startDate).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        });

                        return (
                          <div
                            key={apt.id}
                            onClick={() => openEditModal(apt)}
                            className={`p-2 rounded-md border text-left cursor-pointer transition-all hover:scale-[1.01] ${typeInfo.badgeCls} ${
                              apt.hasConflict ? "ring-2 ring-red-500 border-red-500 bg-red-50" : ""
                            }`}
                          >
                            <div className="flex items-center justify-between text-[10px] font-bold">
                              <span>{timeStr}</span>
                              <span className="truncate max-w-[65px] font-mono">{apt.durationMinutes}m</span>
                            </div>
                            <div className="font-semibold text-xs text-neutral-900 truncate mt-0.5">
                              {apt.title}
                            </div>
                            <div className="text-[10px] text-neutral-600 truncate">
                              {apt.customer?.name}
                            </div>
                            {apt.assignedTeam && (
                              <div className="text-[9px] text-neutral-500 truncate mt-1">
                                <span className="inline-flex items-center gap-1">
                                  <IconUsers className="w-3 h-3" />
                                  {apt.assignedTeam}
                                </span>
                              </div>
                            )}
                            {apt.hasConflict && (
                              <div className="text-[9px] font-bold text-red-600 mt-1 flex items-center gap-1">
                                <IconAlertCircle className="w-3 h-3 shrink-0" />
                                <span>Conflitto orario</span>
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* VISTA MENSILE */}
        {viewMode === "month" && (
          <div className="bg-white rounded-xl border border-neutral-200 p-4">
            <div className="grid grid-cols-7 gap-1 text-center font-bold text-xs text-neutral-500 pb-2 border-b">
              <span>LUN</span>
              <span>MAR</span>
              <span>MER</span>
              <span>GIO</span>
              <span>VEN</span>
              <span>SAB</span>
              <span>DOM</span>
            </div>
            <div className="grid grid-cols-7 gap-1 pt-2">
              {Array.from({ length: currentMonthEnd.getDate() }, (_, i) => {
                const dayNum = i + 1;
                const d = new Date(currentDate.getFullYear(), currentDate.getMonth(), dayNum);
                const dayStr = d.toISOString().split("T")[0];
                const dayAppointments = filteredAppointments.filter((a) => {
                  return new Date(a.startDate).toISOString().split("T")[0] === dayStr;
                });
                const isToday = new Date().toISOString().split("T")[0] === dayStr;

                return (
                  <div
                    key={i}
                    onClick={() => {
                      if (dayAppointments.length === 1) openEditModal(dayAppointments[0]);
                      else if (dayAppointments.length === 0) {
                        openNewModal({ startDate: `${dayStr}T09:00` });
                      }
                    }}
                    className={`min-h-[75px] sm:min-h-[90px] p-1.5 border rounded-lg flex flex-col justify-between hover:bg-neutral-50 cursor-pointer ${
                      isToday ? "border-[#b89b68] bg-amber-50/20" : "border-neutral-100"
                    }`}
                  >
                    <span className={`text-xs font-semibold ${isToday ? "text-[#b89b68]" : "text-neutral-700"}`}>
                      {dayNum}
                    </span>
                    <div className="space-y-0.5">
                      {dayAppointments.slice(0, 2).map((a) => (
                        <div
                          key={a.id}
                          className={`text-[9px] truncate px-1 py-0.5 rounded font-medium ${
                            a.hasConflict
                              ? "bg-red-100 text-red-800"
                              : "bg-neutral-100 text-neutral-800"
                          }`}
                        >
                          {a.title}
                        </div>
                      ))}
                      {dayAppointments.length > 2 && (
                        <span className="text-[9px] font-bold text-neutral-500 block text-right">
                          +{dayAppointments.length - 2} altri
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* VISTA ELENCO */}
        {viewMode === "list" && (
          <div className="space-y-3">
            {filteredAppointments.map((apt) => {
              const typeInfo = TYPE_CONFIG[apt.type as AppointmentType] || TYPE_CONFIG.sopralluogo;
              const statusInfo = STATUS_CONFIG[apt.status as AppointmentStatus] || STATUS_CONFIG.confermato;

              return (
                <div
                  key={apt.id}
                  onClick={() => openEditModal(apt)}
                  className={`bg-white p-4 rounded-xl border border-neutral-200/90 shadow-sm hover:border-neutral-300 transition-all cursor-pointer space-y-2 ${
                    apt.hasConflict ? "ring-1 ring-red-400 border-red-300" : ""
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-neutral-100 pb-2.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`text-xs px-2.5 py-0.5 rounded-full font-medium border ${typeInfo.badgeCls}`}>
                        {typeInfo.label}
                      </span>
                      <span className={`text-xs px-2.5 py-0.5 rounded-full font-semibold border ${statusInfo.cls}`}>
                        {statusInfo.label}
                      </span>
                      {apt.hasConflict && (
                        <span className="text-xs px-2.5 py-0.5 rounded-full font-bold bg-red-100 text-red-700 flex items-center gap-1">
                          <IconAlertCircle className="w-3.5 h-3.5" />
                          Conflitto orario segnalato
                        </span>
                      )}
                    </div>

                    <div className="text-xs font-bold text-neutral-800 font-mono">
                      {new Date(apt.startDate).toLocaleString("it-IT", {
                        day: "2-digit",
                        month: "2-digit",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}{" "}
                      ({apt.durationMinutes} min)
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-neutral-900">{apt.title}</h3>
                      <p className="text-xs text-neutral-500 mt-0.5">
                        Cliente: <strong className="text-neutral-700">{apt.customer?.name}</strong>
                        {apt.address && ` · Indirizzo: ${apt.address}`}
                        {apt.commessa && ` · Commessa: ${apt.commessa.code}`}
                      </p>
                    </div>

                    {apt.assignedTeam && (
                      <div className="text-xs font-medium text-neutral-600 bg-neutral-100 px-2.5 py-1 rounded-md self-start sm:self-auto">
                        <IconUsers className="w-3.5 h-3.5" />
                        Squadra: <strong>{apt.assignedTeam}</strong>
                      </div>
                    )}
                  </div>

                  {apt.hasConflict && apt.conflictDetails?.length ? (
                    <div className="text-[11px] text-red-700 bg-red-50 p-2 rounded border border-red-200">
                      {apt.conflictDetails.join(" | ")}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
          </>
        )}
      </QueryResult>

      {/* MODALE CREAZIONE / MODIFICA */}
      {isModalOpen && (
        <Modal
          isOpen={true}
          onClose={() => setIsModalOpen(false)}
          title={editingAppointment ? "Modifica Appuntamento" : "Pianifica Nuovo Appuntamento"}
        >
          <form onSubmit={handleSave} className="space-y-4 text-xs">
            {formConflictWarning && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-800 font-medium flex items-center gap-2">
                <IconAlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                <span>{formConflictWarning}</span>
              </div>
            )}

            <div>
              <label className="block font-medium text-neutral-700 mb-1">
                Cliente Associato *
              </label>
              <select
                required
                value={formData.customerId}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    customerId: Number(e.target.value),
                    address: customers.find(c => c.id === Number(e.target.value))?.address || prev.address,
                  }))
                }
                className="ui-input w-full"
              >
                <option value="">Seleziona cliente...</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} {c.address ? `(${c.address})` : ""}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-medium text-neutral-700 mb-1">
                  Tipologia Appuntamento *
                </label>
                <select
                  value={formData.type}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      type: e.target.value as AppointmentType,
                    }))
                  }
                  className="ui-input w-full"
                >
                  <option value="sopralluogo">Sopralluogo</option>
                  <option value="rilievo">Rilievo misure</option>
                  <option value="consegna">Consegna materiali</option>
                  <option value="posa">Posa in opera</option>
                </select>
              </div>

              <div>
                <label className="block font-medium text-neutral-700 mb-1">
                  Stato *
                </label>
                <select
                  value={formData.status}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      status: e.target.value as AppointmentStatus,
                    }))
                  }
                  className="ui-input w-full"
                >
                  <option value="confermato">Confermato</option>
                  <option value="proposto">Proposto</option>
                  <option value="completato">Completato</option>
                  <option value="riprogrammato">Riprogrammato</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block font-medium text-neutral-700 mb-1">
                Titolo / Descrizione Operazione *
              </label>
              <input
                type="text"
                required
                value={formData.title}
                onChange={(e) => setFormData((prev) => ({ ...prev, title: e.target.value }))}
                placeholder="Es. Rilievo esecutivo serramenti piano terra"
                className="ui-input w-full"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-medium text-neutral-700 mb-1">
                  Data e Ora di Inizio *
                </label>
                <input
                  type="datetime-local"
                  required
                  value={formData.startDate}
                  onChange={(e) => setFormData((prev) => ({ ...prev, startDate: e.target.value }))}
                  className="ui-input w-full"
                />
              </div>

              <div>
                <label className="block font-medium text-neutral-700 mb-1">
                  Durata (minuti) *
                </label>
                <input
                  type="number"
                  required
                  min={15}
                  step={15}
                  value={formData.durationMinutes}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      durationMinutes: Number(e.target.value),
                    }))
                  }
                  className="ui-input w-full"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-medium text-neutral-700 mb-1">
                  Squadra / Referente Assegnato
                </label>
                <input
                  type="text"
                  value={formData.assignedTeam}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, assignedTeam: e.target.value }))
                  }
                  placeholder="Es. Squadra 1, Tecnico Mario..."
                  className="ui-input w-full"
                />
              </div>

              <div>
                <label className="block font-medium text-neutral-700 mb-1">
                  Commessa Collegata (opzionale)
                </label>
                <select
                  value={formData.commessaId}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      commessaId: e.target.value ? Number(e.target.value) : "",
                    }))
                  }
                  className="ui-input w-full"
                >
                  <option value="">Nessuna commessa collegata</option>
                  {commesse.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code} ({c.phase})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block font-medium text-neutral-700 mb-1">
                Indirizzo Intervento
              </label>
              <input
                type="text"
                value={formData.address}
                onChange={(e) => setFormData((prev) => ({ ...prev, address: e.target.value }))}
                placeholder="Via Roma 10, Milano..."
                className="ui-input w-full"
              />
            </div>

            <div>
              <label className="block font-medium text-neutral-700 mb-1">
                Note &amp; Istruzioni Cantiere
              </label>
              <textarea
                rows={2}
                value={formData.notes}
                onChange={(e) => setFormData((prev) => ({ ...prev, notes: e.target.value }))}
                placeholder="Es. Portare scala alta, chiave presso portineria..."
                className="ui-input w-full"
              />
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-neutral-200">
              {editingAppointment ? (
                <button
                  type="button"
                  onClick={() => handleDelete(editingAppointment.id)}
                  className="text-red-600 hover:text-red-700 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <IconTrash className="w-3.5 h-3.5" />
                  Elimina
                </button>
              ) : <div />}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-3 py-1.5 rounded-md border border-neutral-300 text-neutral-700 hover:bg-neutral-50 cursor-pointer"
                >
                  Annulla
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isPending || updateMutation.isPending}
                  className="px-4 py-1.5 font-semibold rounded-md bg-[#b89b68] text-white hover:bg-[#a68a57] disabled:opacity-50 cursor-pointer"
                >
                  {createMutation.isPending || updateMutation.isPending
                    ? "Salvataggio..."
                    : "Salva Appuntamento"}
                </button>
              </div>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
