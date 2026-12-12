"use client";

import React, { useState } from "react";
import {
  useCustomers,
  useCreateCustomer,
  useUpdateCustomer,
  useDeleteCustomer,
} from "@/hooks/queries/use-customers";
import { QueryResult } from "@/components/query-state/query-result";
import { Customer } from "@/types/customer";
import { Modal } from "@/components/ui/modal";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { StatCard } from "@/components/dashboard/stat-card";
import {
  IconUsers,
  IconBuilding,
  IconPlus,
  IconSearch,
  IconEdit,
  IconTrash,
  IconMail,
  IconClock,
  IconAlertCircle,
  IconX,
} from "@/components/ui/icons";

import type { CustomerViewProps } from "@/types/components";

export function CustomerView({ onCountChange }: CustomerViewProps) {
  const [search, setSearch] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [deleteCandidate, setDeleteCandidate] = useState<Customer | null>(null);

  // Form state
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [vatNumber, setVatNumber] = useState("");
  const [address, setAddress] = useState("");
  const [contactPerson, setContactPerson] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const customersQuery = useCustomers();
  const createMutation = useCreateCustomer();
  const updateMutation = useUpdateCustomer();
  const deleteMutation = useDeleteCustomer();

  React.useEffect(() => {
    if (customersQuery.data && onCountChange) {
      onCountChange(customersQuery.data.length);
    }
  }, [customersQuery.data, onCountChange]);

  const openCreateModal = () => {
    setEditingCustomer(null);
    setName("");
    setEmail("");
    setPhone("");
    setVatNumber("");
    setAddress("");
    setContactPerson("");
    setFormError(null);
    setIsModalOpen(true);
  };

  const openEditModal = (c: Customer) => {
    setEditingCustomer(c);
    setName(c.name);
    setEmail(c.email);
    setPhone(c.phone || "");
    setVatNumber(c.vatNumber || "");
    setAddress(c.address || "");
    setContactPerson(c.contactPerson || "");
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;
    setFormError(null);

    if (editingCustomer) {
      updateMutation.mutate(
        {
          id: editingCustomer.id,
          data: {
            name: name.trim(),
            email: email.trim(),
            phone: phone.trim() || undefined,
            vatNumber: vatNumber.trim() || undefined,
            address: address.trim() || undefined,
            contactPerson: contactPerson.trim() || undefined,
          },
        },
        {
          onSuccess: () => setIsModalOpen(false),
          onError: (err) => {
            setFormError(err instanceof Error ? err.message : "Errore durante l'aggiornamento del cliente.");
          },
        }
      );
    } else {
      createMutation.mutate(
        {
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim() || undefined,
          vatNumber: vatNumber.trim() || undefined,
          address: address.trim() || undefined,
          contactPerson: contactPerson.trim() || undefined,
        },
        {
          onSuccess: () => setIsModalOpen(false),
          onError: (err) => {
            setFormError(err instanceof Error ? err.message : "Errore durante la creazione del cliente.");
          },
        }
      );
    }
  };

  const customers = customersQuery.data || [];
  const filteredCustomers = customers.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.email.toLowerCase().includes(search.toLowerCase()) ||
      (c.vatNumber && c.vatNumber.toLowerCase().includes(search.toLowerCase()))
  );

  const vatCount = customers.filter((c) => Boolean(c.vatNumber)).length;
  const lastCustomer = customers[customers.length - 1];

  return (
    <div className="customer-section space-y-6">
      {/* Error Alert Banner */}
      {errorMessage && (
        <div className="flex items-start justify-between gap-3 p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-lg animate-in fade-in">
          <div className="flex items-start gap-2.5">
            <IconAlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div className="text-xs leading-relaxed font-medium">
              {errorMessage}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setErrorMessage(null)}
            className="text-rose-500 hover:text-rose-700 p-1 -mr-1 -mt-1 rounded transition-colors"
            title="Chiudi avviso"
          >
            <IconX className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl lg:text-3xl font-bold text-[#11141a] tracking-tight">
            Clienti
          </h2>
          <p className="text-xs lg:text-sm text-[#667085] mt-1">
            Gestione clienti, partite IVA e recapiti di fatturazione dello studio.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={openCreateModal}
            className="ui-button-primary"
          >
            <IconPlus className="w-4 h-4" />
            <span>Nuovo Cliente</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          title="Totale Clienti"
          value={customers.length}
          subtitle="Anagrafiche in archivio"
          icon={<IconUsers className="h-6 w-6 text-[#176b4d]" />}
          iconBgColor="bg-[#d9f7e8]"
        />
        <StatCard
          title="Partite IVA / Società"
          value={vatCount}
          subtitle={`${Math.round((vatCount / (customers.length || 1)) * 100)}% con posizione fiscale`}
          icon={<IconBuilding className="w-5 h-5 text-emerald-600" />}
          iconBgColor="bg-emerald-50"
        />
        <StatCard
          title="Ultima Registrazione"
          value={lastCustomer ? lastCustomer.name : "—"}
          subtitle={
            lastCustomer?.createdAt
              ? new Date(lastCustomer.createdAt).toLocaleDateString("it-IT")
              : "Nessun cliente registrato"
          }
          icon={<IconClock className="w-5 h-5 text-amber-600" />}
          iconBgColor="bg-amber-50"
        />
      </div>

      {/* Main Table Card */}
      <div className="customer-table-card surface-card overflow-hidden">
        {/* Table Toolbar */}
        <div className="p-4 sm:p-5 border-b border-[#eaecf0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative w-full sm:max-w-sm">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none text-[#667085]">
              <IconSearch className="w-4 h-4" />
            </span>
            <input
              type="text"
              placeholder="Cerca per nome, email o P.IVA..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="ui-search-input"
            />
          </div>

          <div className="text-xs text-[#667085] font-medium">
            Trovati <span className="font-semibold text-[#11141a]">{filteredCustomers.length}</span> su {customers.length} clienti
          </div>
        </div>

        {/* Query Result Wrapper */}
        <QueryResult query={customersQuery}>
          {() => {
            if (filteredCustomers.length === 0) {
              return (
                <div className="py-16 text-center text-slate-500">
                  <div className="inline-flex p-3 rounded-full bg-slate-100 mb-3 text-slate-400">
                    <IconSearch className="w-6 h-6" />
                  </div>
                  <h4 className="text-sm font-semibold text-slate-800">
                    Nessun cliente trovato
                  </h4>
                  <p className="text-xs text-slate-500 mt-1">
                    Nessun risultato corrisponde alla ricerca &ldquo;{search}&rdquo;.
                  </p>
                </div>
              );
            }

            return (
              <>
              <div className="hidden overflow-x-auto md:block">
                <table className="surface-table text-left text-xs">
                  <thead>
                    <tr className="bg-[#fbfcfd] border-b border-[#eaecf0] text-[#667085] font-semibold">
                      <th className="py-3.5 px-5">Cliente / Ragione Sociale</th>
                      <th className="py-3.5 px-4">P.IVA / Cod. Fiscale</th>
                      <th className="py-3.5 px-4">Recapiti</th>
                      <th className="py-3.5 px-4">Data Registrazione</th>
                      <th className="py-3.5 px-5 text-right">Azioni</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#eaecf0]">
                    {filteredCustomers.map((customer) => {
                      const initials = customer.name
                        .split(" ")
                        .map((n) => n[0])
                        .slice(0, 2)
                        .join("")
                        .toUpperCase();

                      return (
                        <tr
                          key={customer.id}
                          className="hover:bg-[#f9fafb] transition-colors"
                        >
                          <td className="py-4 px-5">
                            <div className="flex items-center gap-3">
                              <div className="w-9 h-9 rounded-full bg-[#2563eb]/25 text-[#bfdbfe] border border-[#60a5fa]/35 font-semibold flex items-center justify-center text-xs shrink-0">
                                {initials || "CL"}
                              </div>
                              <div>
                                <span className="font-semibold text-[#11141a] text-xs block">
                                  {customer.name}
                                </span>
                                <span className="text-[11px] text-[#667085]">
                                  #{customer.id} {customer.contactPerson ? `· ${customer.contactPerson}` : ""}
                                </span>
                              </div>
                            </div>
                          </td>

                          <td className="py-4 px-4 font-mono text-[11px] text-[#344054]">
                            {customer.vatNumber ? (
                              <span className="px-2.5 py-1 rounded-full bg-[#f2f4f7] font-medium border border-[#eaecf0]">
                                {customer.vatNumber}
                              </span>
                            ) : (
                              <span className="text-[#98a2b3] italic">Non presente</span>
                            )}
                          </td>

                          <td className="py-4 px-4 text-[#344054]">
                            <div className="space-y-0.5">
                              <div className="flex items-center gap-1.5 text-[#11141a]">
                                <IconMail className="w-3.5 h-3.5 text-[#667085]" />
                                <span>{customer.email}</span>
                              </div>
                              {customer.phone && (
                                <div className="text-[11px] text-[#667085]">
                                  {customer.phone}
                                </div>
                              )}
                            </div>
                          </td>

                          <td className="py-4 px-4 text-[#667085] tabular-nums">
                            {customer.createdAt
                              ? new Date(customer.createdAt).toLocaleDateString("it-IT", {
                                  day: "2-digit",
                                  month: "short",
                                  year: "numeric",
                                })
                              : "—"}
                          </td>

                          <td className="py-4 px-5 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => openEditModal(customer)}
                                className="p-2 text-[#667085] hover:text-[#11141a] hover:bg-[#f2f4f7] rounded-full transition-colors"
                                title="Modifica cliente"
                              >
                                <IconEdit className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteCandidate(customer)}
                                className="p-2 text-[#667085] hover:text-rose-600 hover:bg-rose-50 rounded-full transition-colors"
                                title="Elimina cliente"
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

              <div className="divide-y divide-[var(--border)] md:hidden">
                {filteredCustomers.map((customer) => {
                  const initials = customer.name
                    .split(" ")
                    .map((n) => n[0])
                    .slice(0, 2)
                    .join("")
                    .toUpperCase();

                  return (
                    <article key={customer.id} className="customer-mobile-card p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#60a5fa]/35 bg-[#2563eb]/25 text-xs font-semibold text-[#bfdbfe]">
                            {initials || "CL"}
                          </div>
                          <div className="min-w-0">
                            <h3 className="truncate text-sm font-semibold text-[var(--text-primary)]">
                              {customer.name}
                            </h3>
                            <p className="truncate text-[11px] text-[var(--text-muted)]">
                              #{customer.id}{customer.contactPerson ? ` · ${customer.contactPerson}` : ""}
                            </p>
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditModal(customer)}
                            className="rounded-full p-2 text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-elevated)] hover:text-[var(--text-primary)]"
                            title="Modifica cliente"
                          >
                            <IconEdit className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteCandidate(customer)}
                            className="rounded-full p-2 text-[var(--text-muted)] transition-colors hover:bg-rose-50 hover:text-rose-600"
                            title="Elimina cliente"
                          >
                            <IconTrash className="h-4 w-4" />
                          </button>
                        </div>
                      </div>

                      <div className="mt-4 grid grid-cols-1 gap-2 text-xs text-[var(--text-muted)]">
                        <div className="flex min-w-0 items-center gap-2">
                          <IconMail className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate text-[var(--text-primary)]">{customer.email}</span>
                        </div>
                        {customer.phone && <div className="pl-5">{customer.phone}</div>}
                        <div className="flex flex-wrap items-center gap-2 pl-5">
                          <span className="text-[10px] uppercase tracking-wide">P.IVA / CF</span>
                          {customer.vatNumber ? (
                            <span className="rounded-full border border-[var(--border)] bg-[var(--surface-elevated)] px-2 py-1 font-mono text-[10px] text-[var(--text-primary)]">
                              {customer.vatNumber}
                            </span>
                          ) : (
                            <span className="italic">Non presente</span>
                          )}
                        </div>
                        <div className="pl-5 text-[11px]">
                          Registrato: {customer.createdAt
                            ? new Date(customer.createdAt).toLocaleDateString("it-IT", {
                                day: "2-digit",
                                month: "short",
                                year: "numeric",
                              })
                            : "—"}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
              </>
            );
          }}
        </QueryResult>
      </div>

      {/* Customer Create/Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingCustomer ? "Modifica Anagrafica Cliente" : "Nuova Anagrafica Cliente"}
        subtitle="Inserisci i dettagli fiscali e i recapiti per l'emissione dei preventivi."
      >
        <form onSubmit={handleFormSubmit} className="space-y-4">
          {formError && (
            <div className="flex items-center gap-2 p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-lg">
              <IconAlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{formError}</span>
            </div>
          )}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Ragione Sociale o Nome Completo *
            </label>
            <input
              type="text"
              required
              placeholder="Es. Rossi & Associati S.r.l."
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Indirizzo Email Aziendale *
            </label>
            <input
              type="email"
              required
              placeholder="amministrazione@azienda.it"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-colors"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Partita IVA o Codice Fiscale
              </label>
              <input
                type="text"
                placeholder="IT01234567890 o CF 16 caratteri"
                value={vatNumber}
                onChange={(e) => setVatNumber(e.target.value.toUpperCase())}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-colors font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Telefono / Recapito
              </label>
              <input
                type="tel"
                placeholder="+39 02 9876543"
                value={phone}
                onChange={(e) => {
                  // Permette solo cifre, +, -, spazi, parentesi
                  const val = e.target.value.replace(/[^0-9+\-\s()/]/g, "");
                  setPhone(val);
                }}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-colors"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Referente / Alla Cortese Attenzione
              </label>
              <input
                type="text"
                placeholder="Es. Sig. Marco Rossi (Titolare)"
                value={contactPerson}
                onChange={(e) => setContactPerson(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Indirizzo Sede / Città
              </label>
              <input
                type="text"
                placeholder="Es. Via dell'Artigianato, 14 - 20100 Milano (MI)"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-colors"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 mt-6">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="customer-cancel-button rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-black shadow-sm transition-colors duration-150 hover:bg-slate-300 hover:text-black focus:outline-none focus:ring-2 focus:ring-slate-400 focus:ring-offset-2"
            >
              Annulla
            </button>
            <button
              type="submit"
              disabled={createMutation.isPending || updateMutation.isPending}
              className="px-5 py-2 text-xs font-semibold text-white bg-[#2563eb] border border-[#3b82f6] hover:bg-[#3b82f6] rounded-lg shadow-xs transition-colors disabled:opacity-50"
            >
              {createMutation.isPending || updateMutation.isPending
                ? "Salvataggio..."
                : editingCustomer
                ? "Salva Modifiche"
                : "Crea Cliente"}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={deleteCandidate !== null}
        title="Elimina cliente"
        description={
          deleteCandidate
            ? `Vuoi eliminare definitivamente la scheda di "${deleteCandidate.name}"?`
            : ""
        }
        confirmLabel="Elimina"
        loading={deleteMutation.isPending}
        onCancel={() => setDeleteCandidate(null)}
        onConfirm={() => {
          if (!deleteCandidate) return;
          setErrorMessage(null);
          deleteMutation.mutate(deleteCandidate.id, {
            onSuccess: () => setDeleteCandidate(null),
            onError: (error) => {
              setErrorMessage(
                error instanceof Error
                  ? error.message
                  : "Impossibile eliminare il cliente."
              );
              setDeleteCandidate(null);
            },
          });
        }}
      />
    </div>
  );
}
