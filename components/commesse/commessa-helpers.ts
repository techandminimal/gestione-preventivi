import type { CommessaPhase } from "@/types/commessa";

export const PHASE_CONFIG: Record<
  CommessaPhase,
  { label: string; badgeCls: string; dotCls: string; step: number }
> = {
  rilievo: {
    label: "Rilievo misure",
    badgeCls: "bg-amber-500/10 text-amber-600 border border-amber-500/20",
    dotCls: "bg-amber-500",
    step: 1,
  },
  produzione: {
    label: "Produzione",
    badgeCls: "bg-blue-500/10 text-blue-600 border border-blue-500/20",
    dotCls: "bg-blue-500",
    step: 2,
  },
  consegna: {
    label: "Consegna",
    badgeCls: "bg-purple-500/10 text-purple-600 border border-purple-500/20",
    dotCls: "bg-purple-500",
    step: 3,
  },
  posa: {
    label: "Posa in opera",
    badgeCls: "bg-indigo-500/10 text-indigo-600 border border-indigo-500/20",
    dotCls: "bg-indigo-500",
    step: 4,
  },
  completata: {
    label: "Completata",
    badgeCls: "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20",
    dotCls: "bg-emerald-500",
    step: 5,
  },
};

export const formatDate = (date: string | Date | null | undefined) => {
  if (!date) return "-";
  return new Intl.DateTimeFormat("it-IT", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(date));
};

export const formatDateForInput = (date: string | Date | null | undefined) => {
  if (!date) return "";
  const d = new Date(date);
  if (isNaN(d.getTime())) return "";
  return d.toISOString().split("T")[0];
};

export function parseTasksFromNotes(notes: string | null | undefined) {
  const lines = (notes ?? "").split("\n");
  const tasks: Array<{ lineIndex: number; text: string; done: boolean }> = [];
  const otherLines: string[] = [];

  lines.forEach((line, idx) => {
    const trimmed = line.trim();
    if (trimmed.startsWith("- [ ] ")) {
      tasks.push({ lineIndex: idx, text: trimmed.slice(6), done: false });
    } else if (trimmed.startsWith("- [x] ") || trimmed.startsWith("- [X] ")) {
      tasks.push({ lineIndex: idx, text: trimmed.slice(6), done: true });
    } else if (trimmed.length > 0) {
      otherLines.push(line);
    }
  });

  return { tasks, otherNotes: otherLines.join("\n") };
}

export function toggleTaskInNotes(notes: string | null | undefined, lineIndex: number): string {
  const lines = (notes ?? "").split("\n");
  const line = lines[lineIndex];
  if (line !== undefined) {
    const trimmed = line.trim();
    if (trimmed.startsWith("- [ ] ")) {
      lines[lineIndex] = `- [x] ${trimmed.slice(6)}`;
    } else if (trimmed.startsWith("- [x] ") || trimmed.startsWith("- [X] ")) {
      lines[lineIndex] = `- [ ] ${trimmed.slice(6)}`;
    }
  }
  return lines.join("\n");
}

export function addTaskToNotes(notes: string | null | undefined, taskText: string): string {
  const base = (notes ?? "").trim();
  const newLine = `- [ ] ${taskText.trim()}`;
  return base ? `${base}\n${newLine}` : newLine;
}
