/**
 * Domain-shaped Query Key Factories for TanStack Query
 * 
 * Hierarchy:
 *  - all: base domain key (e.g. ['customers'])
 *  - lists: all list queries for this domain (e.g. ['customers', 'list'])
 *  - list(filters): specific filtered list (e.g. ['customers', 'list', { search: 'acme' }])
 *  - details: all detail queries (e.g. ['customers', 'detail'])
 *  - detail(id): single item query (e.g. ['customers', 'detail', 42])
 */

export const customerKeys = {
  all: ["customers"] as const,
  lists: () => [...customerKeys.all, "list"] as const,
  list: (filters?: Record<string, unknown>) =>
    [...customerKeys.lists(), filters ?? {}] as const,
  details: () => [...customerKeys.all, "detail"] as const,
  detail: (id: number) => [...customerKeys.details(), id] as const,
};

export const commercialKeys = {
  all: ["commercials"] as const,
  lists: () => [...commercialKeys.all, "list"] as const,
  list: (filters?: Record<string, unknown>) =>
    [...commercialKeys.lists(), filters ?? {}] as const,
  details: () => [...commercialKeys.all, "detail"] as const,
  detail: (id: string) => [...commercialKeys.details(), id] as const,
};

export const preventivoKeys = {
  all: ["preventivi"] as const,
  lists: () => [...preventivoKeys.all, "list"] as const,
  list: (filters?: { customerId?: number; commercialId?: string }) =>
    [...preventivoKeys.lists(), filters ?? {}] as const,
  details: () => [...preventivoKeys.all, "detail"] as const,
  detail: (id: number) => [...preventivoKeys.details(), id] as const,
};

export const serviceKeys = {
  all: ["services"] as const,
  lists: () => [...serviceKeys.all, "list"] as const,
  list: (filters?: { preventivoId?: number }) =>
    [...serviceKeys.lists(), filters ?? {}] as const,
  details: () => [...serviceKeys.all, "detail"] as const,
  detail: (id: number) => [...serviceKeys.details(), id] as const,
};

export const priceListKeys = {
  all: ["price-list"] as const,
  lists: () => [...priceListKeys.all, "list"] as const,
  list: (filters?: Record<string, unknown>) =>
    [...priceListKeys.lists(), filters ?? {}] as const,
};

export const emailKeys = {
  all: ["emails"] as const,
  lists: () => [...emailKeys.all, "list"] as const,
  list: (filters?: { preventivoId?: number; commercialId?: string }) =>
    [...emailKeys.lists(), filters ?? {}] as const,
  details: () => [...emailKeys.all, "detail"] as const,
  detail: (id: number) => [...emailKeys.details(), id] as const,
};

export const reminderKeys = {
  all: ["reminders"] as const,
  lists: () => [...reminderKeys.all, "list"] as const,
  list: (filters?: { preventivoId?: number; commercialId?: string; status?: string }) =>
    [...reminderKeys.lists(), filters ?? {}] as const,
  details: () => [...reminderKeys.all, "detail"] as const,
  detail: (id: number) => [...reminderKeys.details(), id] as const,
};

export const commessaKeys = {
  all: ["commesse"] as const,
  lists: () => [...commessaKeys.all, "list"] as const,
  list: (filters?: object) =>
    [...commessaKeys.lists(), filters ?? {}] as const,
  details: () => [...commessaKeys.all, "detail"] as const,
  detail: (id: number) => [...commessaKeys.details(), id] as const,
};

export const quoteRequestKeys = {
  all: ["quoteRequests"] as const,
  lists: () => [...quoteRequestKeys.all, "list"] as const,
  list: (filters?: object) =>
    [...quoteRequestKeys.lists(), filters ?? {}] as const,
  details: () => [...quoteRequestKeys.all, "detail"] as const,
  detail: (id: number) => [...quoteRequestKeys.details(), id] as const,
};

export const appointmentKeys = {
  all: ["appointments"] as const,
  lists: () => [...appointmentKeys.all, "list"] as const,
  list: (filters?: object) =>
    [...appointmentKeys.lists(), filters ?? {}] as const,
  details: () => [...appointmentKeys.all, "detail"] as const,
  detail: (id: number) => [...appointmentKeys.details(), id] as const,
};

export const paymentKeys = {
  all: ["payments"] as const,
  lists: () => [...paymentKeys.all, "list"] as const,
  list: (filters?: Record<string, unknown>) =>
    [...paymentKeys.lists(), filters ?? {}] as const,
  details: () => [...paymentKeys.all, "detail"] as const,
  detail: (id: number) => [...paymentKeys.details(), id] as const,
};
