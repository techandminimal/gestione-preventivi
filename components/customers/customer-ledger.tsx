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
import { IconSearch } from "@/components/ui/icons";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import type { CustomerLedgerProps } from "@/types/components";

export function CustomerLedger({ onCountChange }: CustomerLedgerProps) {
  // Client UI state
  const [search, setSearch] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [vatNumber, setVatNumber] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState<{
    name: string;
    email: string;
    phone: string;
    vatNumber: string;
  }>({ name: "", email: "", phone: "", vatNumber: "" });
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [deleteCandidate, setDeleteCandidate] = useState<Customer | null>(null);

  // Server state via TanStack Query
  const customersQuery = useCustomers();
  const createMutation = useCreateCustomer();
  const updateMutation = useUpdateCustomer();
  const deleteMutation = useDeleteCustomer();

  // Notify parent of total records
  React.useEffect(() => {
    if (customersQuery.data && onCountChange) {
      onCountChange(customersQuery.data.length);
    }
  }, [customersQuery.data, onCountChange]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;

    createMutation.mutate(
      {
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
        vatNumber: vatNumber.trim() || undefined,
      },
      {
        onSuccess: () => {
          setName("");
          setEmail("");
          setPhone("");
          setVatNumber("");
        },
      }
    );
  };

  const startEdit = (c: Customer) => {
    setEditingId(c.id);
    setEditForm({
      name: c.name,
      email: c.email,
      phone: c.phone || "",
      vatNumber: c.vatNumber || "",
    });
  };

  const handleSaveEdit = (id: number) => {
    if (!editForm.name.trim() || !editForm.email.trim()) return;

    updateMutation.mutate({
      id,
      data: {
        name: editForm.name.trim(),
        email: editForm.email.trim(),
        phone: editForm.phone.trim() || undefined,
        vatNumber: editForm.vatNumber.trim() || undefined,
      },
    });
    setEditingId(null);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[calc(100vh-65px)]">
      {/* ---------------- Left Rail: Data Entry ---------------- */}
      <aside className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-neutral-200 dark:border-neutral-850 p-6 sm:p-8 bg-neutral-50/50 dark:bg-neutral-950/40">
        <div className="lg:sticky lg:top-24 space-y-8">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-widest text-neutral-400 dark:text-neutral-500 mb-1">
              {"// SEZIONE 01"}
            </div>
            <h2 className="text-xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100 uppercase">
              Registrazione Cliente
            </h2>
            <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-2 font-mono leading-relaxed">
              Inserimento formale nel registro anagrafico per l&apos;emissione di preventivi e ordini.
            </p>
          </div>

          <form onSubmit={handleCreate} className="space-y-5 font-mono text-xs">
            <div>
              <label
                htmlFor="customer-name"
                className="block uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mb-1.5"
              >
                Ragione Sociale / Nome *
              </label>
              <input
                id="customer-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="ES. STUDIO ARCHITETTURA SRL"
                className="w-full bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 px-3 py-2 text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:border-neutral-900 dark:focus:border-neutral-100 transition-colors"
              />
            </div>

            <div>
              <label
                htmlFor="customer-email"
                className="block uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mb-1.5"
              >
                Indirizzo Email *
              </label>
              <input
                id="customer-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="amministrazione@azienda.it"
                className="w-full bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 px-3 py-2 text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:border-neutral-900 dark:focus:border-neutral-100 transition-colors"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="customer-phone"
                  className="block uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mb-1.5"
                >
                  Telefono
                </label>
                <input
                  id="customer-phone"
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+39 02 1234567"
                  className="w-full bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 px-3 py-2 text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:border-neutral-900 dark:focus:border-neutral-100 transition-colors"
                />
              </div>

              <div>
                <label
                  htmlFor="customer-vat"
                  className="block uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mb-1.5"
                >
                  P.IVA / CF
                </label>
                <input
                  id="customer-vat"
                  type="text"
                  value={vatNumber}
                  onChange={(e) => setVatNumber(e.target.value)}
                  placeholder="IT12345678901"
                  className="w-full bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 px-3 py-2 text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:border-neutral-900 dark:focus:border-neutral-100 transition-colors"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={createMutation.isPending}
              className="w-full mt-2 border border-neutral-900 dark:border-neutral-100 bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-950 py-3 uppercase tracking-widest font-semibold hover:bg-transparent hover:text-neutral-900 dark:hover:bg-transparent dark:hover:text-neutral-100 transition-colors duration-150 disabled:opacity-40"
            >
              {createMutation.isPending ? "SCRITTURA REGISTRO..." : "[SALVA ANAGRAFICA]"}
            </button>
          </form>

          {/* Ledger Structural Metadata */}
          <div className="pt-6 border-t border-neutral-200 dark:border-neutral-850 font-mono text-[11px] text-neutral-500 space-y-2">
            <div className="flex justify-between">
              <span>TABELLA DB:</span>
              <span className="text-neutral-900 dark:text-neutral-100">customer</span>
            </div>
            <div className="flex justify-between">
              <span>DRIVER:</span>
              <span className="text-neutral-900 dark:text-neutral-100">PostgreSQL (Drizzle)</span>
            </div>
            <div className="flex justify-between">
              <span>CACHE STATE:</span>
              <span className="text-neutral-900 dark:text-neutral-100">
                {customersQuery.isFetching ? "SINCRONIZZAZIONE..." : "IDLE"}
              </span>
            </div>
          </div>
        </div>
      </aside>

      {/* ---------------- Right Canvas: Technical Ledger Table ---------------- */}
      <section className="lg:col-span-8 p-6 sm:p-8 space-y-6">
        {/* Ledger Toolbar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-neutral-900 dark:border-neutral-100">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-widest text-neutral-400 dark:text-neutral-500 mb-1">
              {"// REGISTRO MASTER"}
            </div>
            <h1 className="text-xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100 uppercase">
              Indice Anagrafiche
            </h1>
          </div>

          <div className="flex items-center gap-3 font-mono text-xs">
            <div className="relative">
              <IconSearch className="absolute left-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="FILTRA INDICE..."
              className="bg-white border border-slate-300 rounded-md pl-7 pr-2 py-1 uppercase text-slate-900 placeholder:text-slate-500 focus:border-[#4f8a68] focus:outline-none"
            />
            </div>
          </div>
        </div>

        {/* Ledger Content */}
        {errorMessage && (
          <div className="p-3 bg-neutral-100 dark:bg-neutral-800 border border-neutral-900 dark:border-neutral-100 text-neutral-900 dark:text-neutral-100 text-xs font-mono flex items-center justify-between">
            <span>[AVVISO]: {errorMessage}</span>
            <button
              type="button"
              onClick={() => setErrorMessage(null)}
              className="ml-4 underline hover:opacity-70"
            >
              [CHIUDI]
            </button>
          </div>
        )}
        <QueryResult query={customersQuery}>
          {(customers) => {
            const filtered = customers.filter(
              (c) =>
                c.name.toLowerCase().includes(search.toLowerCase()) ||
                c.email.toLowerCase().includes(search.toLowerCase()) ||
                (c.vatNumber && c.vatNumber.toLowerCase().includes(search.toLowerCase()))
            );

            if (filtered.length === 0) {
              return (
                <div className="py-20 border-y border-neutral-200 dark:border-neutral-800 text-center font-mono text-xs text-neutral-500 uppercase tracking-widest">
                  Nessun record corrispondente a &ldquo;{search}&rdquo;
                </div>
              );
            }

            return (
              <div className="overflow-x-auto">
                <table className="w-full text-left font-mono border-collapse">
                  <thead>
                    <tr className="border-b border-neutral-900 dark:border-neutral-100 text-[11px] uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
                      <th className="py-3 pr-4 font-normal w-12">#</th>
                      <th className="py-3 px-4 font-normal">Ragione Sociale</th>
                      <th className="py-3 px-4 font-normal">Contatti</th>
                      <th className="py-3 px-4 font-normal">P.IVA / CF</th>
                      <th className="py-3 px-4 font-normal">Data Reg.</th>
                      <th className="py-3 pl-4 text-right font-normal">Azioni</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-200 dark:divide-neutral-850 text-xs">
                    {filtered.map((customer, index) => {
                      const isEditing = editingId === customer.id;
                      const formattedIndex = String(index + 1).padStart(2, "0");
                      const dateStr = customer.createdAt
                        ? new Date(customer.createdAt).toLocaleDateString("it-IT", {
                            year: "numeric",
                            month: "2-digit",
                            day: "2-digit",
                          })
                        : "--/--/----";

                      return (
                        <tr
                          key={customer.id}
                          className="hover:bg-neutral-50 dark:hover:bg-neutral-900/30 transition-colors duration-150"
                        >
                          <td className="py-4 pr-4 text-neutral-400 dark:text-neutral-600 tabular-nums">
                            {formattedIndex}
                          </td>

                          <td className="py-4 px-4 font-medium text-neutral-900 dark:text-neutral-100">
                            {isEditing ? (
                              <input
                                type="text"
                                value={editForm.name}
                                onChange={(e) =>
                                  setEditForm({ ...editForm, name: e.target.value })
                                }
                                className="w-full bg-white dark:bg-neutral-900 border border-neutral-900 dark:border-neutral-100 px-2 py-1 text-xs"
                                autoFocus
                              />
                            ) : (
                              customer.name
                            )}
                          </td>

                          <td className="py-4 px-4 text-neutral-600 dark:text-neutral-400">
                            {isEditing ? (
                              <div className="space-y-1">
                                <input
                                  type="email"
                                  value={editForm.email}
                                  onChange={(e) =>
                                    setEditForm({ ...editForm, email: e.target.value })
                                  }
                                  className="w-full bg-white dark:bg-neutral-900 border border-neutral-900 dark:border-neutral-100 px-2 py-1 text-xs"
                                />
                                <input
                                  type="text"
                                  value={editForm.phone}
                                  placeholder="Telefono"
                                  onChange={(e) =>
                                    setEditForm({ ...editForm, phone: e.target.value })
                                  }
                                  className="w-full bg-white dark:bg-neutral-900 border border-neutral-900 dark:border-neutral-100 px-2 py-1 text-xs"
                                />
                              </div>
                            ) : (
                              <div>
                                <div>{customer.email}</div>
                                {customer.phone && (
                                  <div className="text-neutral-400 text-[11px]">
                                    {customer.phone}
                                  </div>
                                )}
                              </div>
                            )}
                          </td>

                          <td className="py-4 px-4 text-neutral-600 dark:text-neutral-400 tabular-nums">
                            {isEditing ? (
                              <input
                                type="text"
                                value={editForm.vatNumber}
                                onChange={(e) =>
                                  setEditForm({ ...editForm, vatNumber: e.target.value })
                                }
                                className="w-full bg-white dark:bg-neutral-900 border border-neutral-900 dark:border-neutral-100 px-2 py-1 text-xs"
                              />
                            ) : (
                              customer.vatNumber || "—"
                            )}
                          </td>

                          <td className="py-4 px-4 text-neutral-500 tabular-nums">
                            {dateStr}
                          </td>

                          <td className="py-4 pl-4 text-right space-x-3 whitespace-nowrap">
                            {isEditing ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleSaveEdit(customer.id)}
                                  className="underline font-semibold text-neutral-900 dark:text-neutral-100 hover:opacity-70"
                                >
                                  [SALVA]
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingId(null)}
                                  className="text-neutral-400 hover:text-neutral-600"
                                >
                                  [ANNULLA]
                                </button>
                              </>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() => startEdit(customer)}
                                  className="text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 transition-colors"
                                >
                                  [MODIFICA]
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDeleteCandidate(customer)}
                                  className="text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 transition-colors"
                                >
                                  [ELIMINA]
                                </button>
                              </>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            );
          }}
        </QueryResult>
      </section>
      <ConfirmDialog
        isOpen={deleteCandidate !== null}
        title="Elimina cliente"
        description={
          deleteCandidate
            ? `Vuoi eliminare la scheda "${deleteCandidate.name}"?`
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
            onError: (err) => {
              setErrorMessage(
                err instanceof Error
                  ? err.message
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
