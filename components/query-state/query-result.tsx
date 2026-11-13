"use client";

import React from "react";
import { UseQueryResult } from "@tanstack/react-query";
import { IconAlertCircle, IconRefresh } from "@/components/ui/icons";

interface QueryResultProps<TData, TError = Error> {
  query: UseQueryResult<TData, TError>;
  loadingFallback?: React.ReactNode;
  errorFallback?: (error: TError, refetch: () => void) => React.ReactNode;
  emptyFallback?: React.ReactNode;
  showBackgroundFetching?: boolean;
  isEmpty?: (data: TData) => boolean;
  children: (data: TData) => React.ReactNode;
}

export function QueryResult<TData, TError = Error>({
  query,
  loadingFallback,
  errorFallback,
  emptyFallback,
  showBackgroundFetching = true,
  isEmpty = (data) => Array.isArray(data) && data.length === 0,
  children,
}: QueryResultProps<TData, TError>) {
  const { data, error, isLoading, isError, isFetching, refetch } = query;

  // 1. Initial Loading
  if (isLoading) {
    if (loadingFallback) return <>{loadingFallback}</>;

    return (
      <div className="p-12 text-center">
        <div className="inline-flex items-center gap-2 text-xs font-medium text-slate-500">
          <IconRefresh className="w-4 h-4 animate-spin text-blue-600" />
          <span>Caricamento dati dal database...</span>
        </div>
      </div>
    );
  }

  // 2. Error State
  if (isError && !data) {
    if (errorFallback) {
      return <>{errorFallback(error, () => void refetch())}</>;
    }

    return (
      <div className="m-4 p-5 rounded-xl border border-rose-200 bg-rose-50/70 text-rose-900 flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <IconAlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-rose-800">
              Errore di comunicazione
            </h4>
            <p className="text-xs text-rose-700 mt-1">
              {error instanceof Error ? error.message : "Impossibile recuperare i record dal server."}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void refetch()}
          className="px-3 py-1.5 text-xs font-semibold bg-white border border-rose-300 text-rose-800 rounded-lg hover:bg-rose-100 transition-colors shrink-0 shadow-2xs"
        >
          Riprova
        </button>
      </div>
    );
  }

  if (data === undefined || data === null) {
    return null;
  }

  // 3. Empty State
  const dataIsEmpty = isEmpty(data);
  if (dataIsEmpty) {
    if (emptyFallback) return <>{emptyFallback}</>;
  }

  return (
    <div className="relative">
      {/* Background Refetch indicator */}
      {showBackgroundFetching && isFetching && !isLoading && (
        <div className="absolute top-2 right-4 z-20 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-50 border border-blue-200/80 text-[11px] font-medium text-blue-700 shadow-xs">
          <span className="w-1.5 h-1.5 rounded-full bg-blue-600 animate-pulse" />
          <span>Sincronizzazione in background...</span>
        </div>
      )}

      {children(data)}
    </div>
  );
}
