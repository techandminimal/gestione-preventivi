export interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ReactNode;
  iconBgColor?: string;
}

export interface AppSidebarProps {
  activeTab: "clienti" | "preventivi" | "commesse" | "calendario" | "listino" | "analytics" | "settings";
  onTabChange: (tab: "clienti" | "preventivi" | "commesse" | "calendario" | "listino" | "analytics" | "settings") => void;
  customerCount: number;
  preventivoCount: number;
  commessaCount?: number;
  requestCount?: number;
  appointmentCount?: number;
}

export interface AppHeaderProps {
  activeTab: "clienti" | "preventivi";
  onTabChange: (tab: "clienti" | "preventivi") => void;
  recordCount: number;
}

export interface CustomerViewProps {
  onCountChange?: (count: number) => void;
}

export interface CustomerLedgerProps {
  onCountChange?: (count: number) => void;
}

export interface PreventivoViewProps {
  onCountChange?: (count: number) => void;
}

export interface PreventivoDocumentProps {
  preventivo: import("./preventive").Preventivo;
  customer?: import("./customer").Customer;
  onClose?: () => void;
  onEdit?: () => void;
  inline?: boolean;
}

export interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  onCancel: () => void;
  onConfirm: () => void;
  loading?: boolean;
}

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  maxWidth?: string;
  children: React.ReactNode;
}

export interface QueryResultProps<TData, TError = Error> {
  query: import("@tanstack/react-query").UseQueryResult<TData, TError>;
  loadingFallback?: React.ReactNode;
  errorFallback?: (error: TError, refetch: () => void) => React.ReactNode;
  emptyFallback?: React.ReactNode;
  showBackgroundFetching?: boolean;
  isEmpty?: (data: TData) => boolean;
  children: (data: TData) => React.ReactNode;
}
import type React from "react";

