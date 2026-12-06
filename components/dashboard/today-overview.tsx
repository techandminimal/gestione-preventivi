"use client";

import React, { useEffect, useState } from "react";
import type { Preventive } from "@/types/preventive";
import type { Appointment } from "@/types/appointment";

interface TodayOverviewProps {
  preventivi: Preventive[];
  appointments: Appointment[];
  onNavigate: (tab: "preventivi" | "calendario") => void;
  onOpenPreventivo?: (id: number) => void;
}

export function TodayOverview({
  preventivi,
  appointments,
  onNavigate,
  onOpenPreventivo,
}: TodayOverviewProps) {
  const [nowMs, setNowMs] = useState<number | null>(null);

  useEffect(() => {
    const id = setTimeout(() => setNowMs(Date.now()), 0);
    return () => clearTimeout(id);
  }, []);

  const threeDaysAgo = nowMs !== null ? new Date(nowMs - 3 * 24 * 60 * 60 * 1000) : null;
  const todayStr = nowMs !== null ? new Date(nowMs).toISOString().slice(0, 10) : "";

  const sentPreventivi = preventivi.filter((p) => p.status === "sent");
  const toFollowUp = threeDaysAgo
    ? sentPreventivi.filter((p) => {
        const refDate = p.sentAt ?? p.createdAt;
        return refDate ? new Date(refDate) <= threeDaysAgo : false;
      })
    : [];
  const todayAppointments = todayStr
    ? appointments.filter((a) =>
        a.startDate ? String(a.startDate).slice(0, 10) === todayStr : false
      )
    : [];

  return (
    <div className="customer-overview mb-6 space-y-4">
      {/* 3 KPI essenziali */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <button
          type="button"
          onClick={() => onNavigate("preventivi")}
          className="dashboard-overview-card surface-card text-left rounded-xl p-4 hover:border-[#3b82f6] transition-colors cursor-pointer"
        >
          <p className="overview-label text-[11px] font-medium uppercase tracking-wide">
            Preventivi In Attesa
          </p>
          <p className="overview-value text-2xl font-bold mt-1">
            {sentPreventivi.length}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("preventivi")}
          className="dashboard-overview-card surface-card text-left rounded-xl p-4 hover:border-[#3b82f6] transition-colors cursor-pointer"
        >
          <p className="overview-label text-[11px] font-medium uppercase tracking-wide">
            Da Sollecitare (&gt;3 gg)
          </p>
          <p
            className="overview-value text-2xl font-bold mt-1"
          >
            {toFollowUp.length}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("calendario")}
          className="dashboard-overview-card surface-card text-left rounded-xl p-4 hover:border-[#3b82f6] transition-colors cursor-pointer"
        >
          <p className="overview-label text-[11px] font-medium uppercase tracking-wide">
            Appuntamenti Oggi
          </p>
          <p className="overview-value text-2xl font-bold mt-1">
            {todayAppointments.length}
          </p>
        </button>
      </div>

      {/* Richiede attenzione oggi */}
      {(toFollowUp.length > 0 || todayAppointments.length > 0) && (
        <div className="dashboard-overview-card surface-card rounded-xl p-4 space-y-2">
          <h2 className="overview-label text-xs font-bold uppercase tracking-wider">
            Richiede attenzione oggi
          </h2>
          <div className="divide-y divide-neutral-100 text-xs">
            {toFollowUp.slice(0, 3).map((p) => (
              <div
                key={`followup-${p.id}`}
                className="py-2 flex items-center justify-between gap-2"
              >
                <span className="overview-row text-neutral-700">
                  <span className="inline-block w-2 h-2 rounded-full bg-amber-500 mr-2" />
                  Preventivo <strong>{p.quoteNumber}</strong> inviato da oltre 3 giorni
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onOpenPreventivo ? onOpenPreventivo(p.id) : onNavigate("preventivi")
                  }
                  className="overview-action text-[11px] font-semibold hover:underline cursor-pointer"
                >
                  Apri →
                </button>
              </div>
            ))}
            {todayAppointments.slice(0, 3).map((a) => (
              <div
                key={`appt-${a.id}`}
                className="py-2 flex items-center justify-between gap-2"
              >
                <span className="overview-row text-neutral-700">
                  <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 mr-2" />
                  Appuntamento oggi: <strong>{a.title}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate("calendario")}
                  className="overview-action text-[11px] font-semibold hover:underline cursor-pointer"
                >
                  Calendario →
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
