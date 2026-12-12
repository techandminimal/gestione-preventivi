"use client";

import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/axios";
import { ROLE_LABELS, USER_ROLES, type UserRole } from "@/lib/permissions";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

interface TeamUser {
  id: string;
  name: string;
  email: string;
  role: string;
  isActive: boolean;
}

const USERS_KEY = ["team-users"] as const;

export function TeamManagement() {
  const queryClient = useQueryClient();
  const [showAddForm, setShowAddForm] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>("sales");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [userToDelete, setUserToDelete] = useState<TeamUser | null>(null);

  const { data: users = [], isLoading } = useQuery({
    queryKey: USERS_KEY,
    queryFn: async () => {
      const { data } = await apiClient.get<TeamUser[]>("/users");
      return data;
    },
  });

  const createUser = useMutation({
    mutationFn: async (payload: {
      name: string;
      email: string;
      password: string;
      role: UserRole;
    }) => {
      const { data } = await apiClient.post<TeamUser>("/users", payload);
      return data;
    },
    onSuccess: () => {
      setName("");
      setEmail("");
      setPassword("");
      setRole("sales");
      setShowAddForm(false);
      setErrorMsg(null);
      queryClient.invalidateQueries({ queryKey: USERS_KEY });
    },
    onError: (err: unknown) => {
      const msg =
        (err as { response?: { data?: { error?: string } } })?.response?.data?.error ||
        "Errore nella creazione del collaboratore";
      setErrorMsg(msg);
    },
  });

  const updateUser = useMutation({
    mutationFn: async ({
      id,
      payload,
    }: {
      id: string;
      payload: { role?: UserRole; isActive?: boolean };
    }) => {
      const { data } = await apiClient.patch<TeamUser>(`/users/${id}`, payload);
      return data;
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: USERS_KEY });
    },
  });

  const deleteUser = useMutation({
    mutationFn: async (id: string) => {
      await apiClient.delete(`/users/${id}`);
    },
    onSuccess: () => {
      setErrorMsg(null);
      queryClient.invalidateQueries({ queryKey: USERS_KEY });
    },
    onError: (err: unknown) => {
      const msg =
        (err as { response?: { data?: { error?: string } } })?.response?.data?.error ||
        "Errore nella rimozione del collaboratore";
      setErrorMsg(msg);
    },
  });

  function handleCreateSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    createUser.mutate({ name, email, password, role });
  }

  return (
    <div className="settings-card bg-white rounded-xl border border-neutral-200 p-6 space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-neutral-900">Gestione Team &amp; Ruoli</h2>
          <p className="text-xs text-neutral-500 mt-0.5">
            Aggiungi collaboratori, modifica il ruolo o attiva/disattiva e rimuovi l&apos;accesso.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setShowAddForm((prev) => !prev);
            setErrorMsg(null);
          }}
          className={`${showAddForm ? "cancel-button" : ""} px-2.5 py-1 rounded-lg bg-[#2563eb] border border-[#3b82f6] text-white text-[11px] font-semibold hover:bg-[#3b82f6] shadow-xs transition-colors cursor-pointer shrink-0`}
        >
          {showAddForm ? "Annulla" : "+ Aggiungi collaboratore"}
        </button>
      </div>

      {errorMsg && (
        <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {errorMsg}
        </p>
      )}

      {showAddForm && (
        <form
          onSubmit={handleCreateSubmit}
          className="rounded-xl border border-[var(--border-strong)] bg-[#0d1426]/80 p-4 shadow-[0_12px_32px_rgba(0,0,0,0.2)] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
        >
          <div className="space-y-1">
            <label className="block text-[11px] font-medium text-[var(--text-muted)]">Nome</label>
            <input
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Mario Rossi"
              className="ui-input w-full text-xs"
            />
          </div>
          <div className="space-y-1">
            <label className="block text-[11px] font-medium text-[var(--text-muted)]">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="mario@azienda.it"
              className="ui-input w-full text-xs"
            />
          </div>
          <div className="space-y-1">
            <label className="block text-[11px] font-medium text-[var(--text-muted)]">Password</label>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Min. 8 caratteri"
              className="ui-input w-full text-xs"
            />
          </div>
          <div className="space-y-1">
            <label className="block text-[11px] font-medium text-[var(--text-muted)]">Ruolo</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as UserRole)}
              className="ui-input w-full text-xs"
            >
              {USER_ROLES.map((r) => (
                <option key={r} value={r}>
                  {ROLE_LABELS[r]}
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            disabled={createUser.isPending}
            className="px-3.5 py-2 rounded-lg bg-[#2563eb] border border-[#3b82f6] text-white text-xs font-semibold hover:bg-[#3b82f6] transition-colors disabled:opacity-50 cursor-pointer"
          >
            {createUser.isPending ? "Salvataggio..." : "Crea utente"}
          </button>
        </form>
      )}

      {isLoading ? (
        <p className="text-xs text-neutral-500">Caricamento utenti...</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="hidden w-full text-left border-collapse text-xs md:table">
            <thead>
              <tr className="border-b border-neutral-200 text-neutral-500">
                <th className="py-2 pr-4 font-medium">Nome</th>
                <th className="py-2 pr-4 font-medium">Email</th>
                <th className="py-2 pr-4 font-medium">Ruolo</th>
                <th className="py-2 pr-4 font-medium">Stato</th>
                <th className="py-2 font-medium text-right">Azioni</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="py-2.5 pr-4 font-medium text-neutral-900">{u.name}</td>
                  <td className="py-2.5 pr-4 text-neutral-600">{u.email}</td>
                  <td className="py-2.5 pr-4">
                    <select
                      value={u.role}
                      disabled={updateUser.isPending}
                      onChange={(e) =>
                        updateUser.mutate({
                          id: u.id,
                          payload: { role: e.target.value as UserRole },
                        })
                      }
                      className="ui-input text-xs py-1"
                    >
                      {USER_ROLES.map((r) => (
                        <option key={r} value={r}>
                          {ROLE_LABELS[r]}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-2.5 pr-4">
                    <button
                      type="button"
                      disabled={updateUser.isPending}
                      onClick={() =>
                        updateUser.mutate({
                          id: u.id,
                          payload: { isActive: !u.isActive },
                        })
                      }
                      className={`px-2.5 py-1 rounded-full text-[11px] font-medium cursor-pointer ${
                        u.isActive
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : "bg-neutral-100 text-neutral-600 border border-neutral-200"
                      }`}
                    >
                      {u.isActive ? "Attivo" : "Disattivato"}
                    </button>
                  </td>
                  <td className="py-2.5 text-right">
                    <button
                      type="button"
                      disabled={deleteUser.isPending}
                      onClick={() => setUserToDelete(u)}
                      className="text-xs text-red-600 hover:text-red-800 font-medium cursor-pointer disabled:opacity-50"
                    >
                      Rimuovi
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="divide-y divide-neutral-100 md:hidden">
            {users.map((u) => (
              <article key={u.id} className="settings-user-mobile-card py-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-neutral-900">{u.name}</p>
                    <p className="truncate text-xs text-neutral-500">{u.email}</p>
                  </div>
                  <button
                    type="button"
                    disabled={updateUser.isPending}
                    onClick={() => updateUser.mutate({ id: u.id, payload: { isActive: !u.isActive } })}
                    className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium ${u.isActive ? "border border-emerald-200 bg-emerald-50 text-emerald-700" : "border border-neutral-200 bg-neutral-100 text-neutral-600"}`}
                  >
                    {u.isActive ? "Attivo" : "Disattivato"}
                  </button>
                </div>
                <div className="mt-3 flex items-center justify-between gap-3">
                  <select
                    value={u.role}
                    disabled={updateUser.isPending}
                    onChange={(e) => updateUser.mutate({ id: u.id, payload: { role: e.target.value as UserRole } })}
                    className="ui-input min-h-9 flex-1 text-xs"
                  >
                    {USER_ROLES.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
                  </select>
                  <button type="button" disabled={deleteUser.isPending} onClick={() => setUserToDelete(u)} className="min-h-9 rounded-lg border border-red-100 px-3 text-xs font-medium text-red-600">Rimuovi</button>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={userToDelete !== null}
        title="Rimuovi utente"
        description={
          userToDelete
            ? `Rimuovere ${userToDelete.name} (${userToDelete.email})?`
            : ""
        }
        confirmLabel="Rimuovi"
        onCancel={() => setUserToDelete(null)}
        onConfirm={() => {
          if (!userToDelete) return;
          deleteUser.mutate(userToDelete.id, {
            onSettled: () => setUserToDelete(null),
          });
        }}
        loading={deleteUser.isPending}
      />
    </div>
  );
}
