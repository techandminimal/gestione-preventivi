"use client";

import React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/axios";
import { ROLE_LABELS, USER_ROLES, type UserRole } from "@/lib/permissions";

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
  const { data: users = [], isLoading } = useQuery({
    queryKey: USERS_KEY,
    queryFn: async () => {
      const { data } = await apiClient.get<TeamUser[]>("/users");
      return data;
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

  return (
    <div className="bg-white rounded-xl border border-neutral-200 p-6 space-y-4">
      <div>
        <h2 className="text-base font-semibold text-neutral-900">Gestione Team & Ruoli</h2>
        <p className="text-xs text-neutral-500 mt-0.5">
          Modifica il ruolo o attiva/disattiva l&apos;accesso dei collaboratori.
        </p>
      </div>

      {isLoading ? (
        <p className="text-xs text-neutral-500">Caricamento utenti...</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-neutral-200 text-neutral-500">
                <th className="py-2 pr-4 font-medium">Nome</th>
                <th className="py-2 pr-4 font-medium">Email</th>
                <th className="py-2 pr-4 font-medium">Ruolo</th>
                <th className="py-2 font-medium">Stato</th>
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
                  <td className="py-2.5">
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
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
