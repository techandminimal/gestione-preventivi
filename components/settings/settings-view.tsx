"use client";

import React, { useState } from "react";
import {
  useCompanySettings,
  useUpdateCompanySettings,
  type CompanySettingsData,
} from "@/hooks/queries/use-company-settings";
import { TeamManagement } from "./team-management";
import type { CompanySettingsInput } from "@/schemas/company-settings";

function CompanySettingsForm({ initialData }: { initialData: CompanySettingsData }) {
  const updateSettings = useUpdateCompanySettings();
  const [form, setForm] = useState<CompanySettingsInput>({
    name: initialData.name ?? "",
    claim: initialData.claim ?? "",
    category: initialData.category ?? "",
    vatNumber: initialData.vatNumber ?? "",
    address: initialData.address ?? "",
    iban: initialData.iban ?? "",
    email: initialData.email ?? "",
    phone: initialData.phone ?? "",
    logoUrl: initialData.logoUrl ?? "",
    defaultTaxDeductionRate: initialData.defaultTaxDeductionRate ?? 50,
    defaultPaymentTerms: initialData.defaultPaymentTerms ?? "",
    defaultFollowupDays: initialData.defaultFollowupDays ?? 3,
    defaultAutoFollowup: initialData.defaultAutoFollowup ?? true,
  });
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavedMsg(null);
    setErrorMsg(null);
    try {
      await updateSettings.mutateAsync(form);
      setSavedMsg("Impostazioni aziendali salvate con successo.");
    } catch {
      setErrorMsg("Errore durante il salvataggio delle impostazioni.");
    }
  };

  return (
    <form onSubmit={handleSubmit} className="settings-card bg-white rounded-xl border border-neutral-200 p-6 space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-medium text-neutral-700 mb-1">
            Ragione Sociale *
          </label>
          <input
            type="text"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="ui-input w-full text-sm"
            placeholder="Es. Rossi Impianti S.r.l."
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-neutral-700 mb-1">
            Categoria / Settore
          </label>
          <input
            type="text"
            value={form.category ?? ""}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
            className="ui-input w-full text-sm"
            placeholder="Es. Serramenti, Impiantistica, Edilizia..."
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-neutral-700 mb-1">
            Partita IVA / C.F.
          </label>
          <input
            type="text"
            value={form.vatNumber ?? ""}
            onChange={(e) => setForm({ ...form, vatNumber: e.target.value })}
            className="ui-input w-full text-sm"
            placeholder="IT01234567890"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-neutral-700 mb-1">
            IBAN
          </label>
          <input
            type="text"
            value={form.iban ?? ""}
            onChange={(e) => setForm({ ...form, iban: e.target.value })}
            className="ui-input w-full text-sm"
            placeholder="IT60X0542811101000000123456"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-neutral-700 mb-1">
            Email Aziendale
          </label>
          <input
            type="email"
            value={form.email ?? ""}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="ui-input w-full text-sm"
            placeholder="info@azienda.it"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-neutral-700 mb-1">
            Telefono
          </label>
          <input
            type="text"
            value={form.phone ?? ""}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            className="ui-input w-full text-sm"
            placeholder="+39 02 1234567"
          />
        </div>
        <div className="md:col-span-2">
          <label className="block text-xs font-medium text-neutral-700 mb-1">
            Indirizzo Sede Legale / Operativa
          </label>
          <input
            type="text"
            value={form.address ?? ""}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            className="ui-input w-full text-sm"
            placeholder="Via Roma 10, 20100 Milano (MI)"
          />
        </div>
        <div className="md:col-span-2">
          <label className="block text-xs font-medium text-neutral-700 mb-1">
            Claim / Sottotitolo Documenti
          </label>
          <input
            type="text"
            value={form.claim ?? ""}
            onChange={(e) => setForm({ ...form, claim: e.target.value })}
            className="ui-input w-full text-sm"
            placeholder="Soluzioni su misura per la tua casa e azienda"
          />
        </div>
        <div className="md:col-span-2">
          <label className="block text-xs font-medium text-neutral-700 mb-1">
            URL Logo (per PDF ed Email)
          </label>
          <input
            type="text"
            value={form.logoUrl ?? ""}
            onChange={(e) => setForm({ ...form, logoUrl: e.target.value })}
            className="ui-input w-full text-sm"
            placeholder="https://..."
          />
        </div>
        <div className="md:col-span-2 border-t border-neutral-200 pt-4">
          <h3 className="text-sm font-semibold text-neutral-800">Valori predefiniti dei nuovi preventivi</h3>
          <p className="text-xs text-neutral-500 mt-1">Questi valori vengono proposti quando crei un preventivo e restano modificabili sul singolo documento.</p>
        </div>
        <div>
          <label className="block text-xs font-medium text-neutral-700 mb-1">Detrazione fiscale predefinita (%)</label>
          <input type="number" min="0" max="100" value={form.defaultTaxDeductionRate} onChange={(e) => setForm({ ...form, defaultTaxDeductionRate: Number(e.target.value) })} className="ui-input w-full text-sm" />
        </div>
        <div>
          <label className="block text-xs font-medium text-neutral-700 mb-1">Giorni prima del sollecito</label>
          <input type="number" min="0" max="365" value={form.defaultFollowupDays} onChange={(e) => setForm({ ...form, defaultFollowupDays: Number(e.target.value) })} className="ui-input w-full text-sm" />
        </div>
        <div className="md:col-span-2">
          <label className="block text-xs font-medium text-neutral-700 mb-1">Termini di pagamento predefiniti</label>
          <textarea rows={3} value={form.defaultPaymentTerms ?? ""} onChange={(e) => setForm({ ...form, defaultPaymentTerms: e.target.value })} className="ui-input w-full text-sm" placeholder="Es. acconto alla conferma e saldo a fine lavori" />
        </div>
        <label className="md:col-span-2 inline-flex items-center gap-2 text-xs text-neutral-700">
          <input type="checkbox" checked={form.defaultAutoFollowup} onChange={(e) => setForm({ ...form, defaultAutoFollowup: e.target.checked })} className="rounded border-neutral-300" />
          Attiva il sollecito automatico per impostazione predefinita
        </label>
      </div>

      {savedMsg && (
        <p className="text-xs text-emerald-600 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
          {savedMsg}
        </p>
      )}
      {errorMsg && (
        <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
          {errorMsg}
        </p>
      )}

      <div className="flex justify-end pt-2">
        <button
          type="submit"
          disabled={updateSettings.isPending}
          className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#2563eb] border border-[#3b82f6] text-white hover:bg-[#3b82f6] shadow-xs disabled:opacity-50 cursor-pointer"
        >
          {updateSettings.isPending ? "Salvataggio..." : "Salva Impostazioni"}
        </button>
      </div>
    </form>
  );
}

export function SettingsView() {
  const { data, isLoading } = useCompanySettings();

  return (
    <div className="settings-section space-y-6">
      <div>
        <h1 className="text-xl font-bold text-neutral-900">Impostazioni Aziendali</h1>
        <p className="text-xs text-neutral-500 mt-1">
          Configura i dati della tua azienda mostrati nei preventivi, nei PDF e nelle email.
        </p>
      </div>

      {isLoading || !data ? (
        <div className="settings-card bg-white rounded-xl border border-neutral-200 p-6 text-xs text-neutral-500">
          Caricamento impostazioni...
        </div>
      ) : (
        <CompanySettingsForm key={data.id} initialData={data} />
      )}

      <TeamManagement />
    </div>
  );
}
