import { FinanceTransaction } from "@/types/finance";

export interface QuincenaInfo {
  key: string; // e.g. '2026-12-Q2'
  label: string; // e.g. '15–30 Dic 2026'
  shortLabel: string; // e.g. '2da Dic'
  startDate: Date;
  endDate: Date;
  daysLeft: number;
}

const MONTH_NAMES = [
  "Ene",
  "Feb",
  "Mar",
  "Abr",
  "May",
  "Jun",
  "Jul",
  "Ago",
  "Sep",
  "Oct",
  "Nov",
  "Dic",
];

export function lastDayOfMonth(year: number, monthIndex: number): number {
  return new Date(year, monthIndex + 1, 0).getDate();
}

/**
 * Calcula la quincena para un ciclo de pagos los 15 y 30 de cada mes.
 * En febrero el día 30 se ajusta automáticamente al último día del mes (28 o 29).
 */
export function getQuincenaFromDate(date: Date = new Date()): QuincenaInfo {
  const year = date.getFullYear();
  const month = date.getMonth();
  const day = date.getDate();
  const secondPayDay = Math.min(30, lastDayOfMonth(year, month));
  const paddedMonth = String(month + 1).padStart(2, "0");

  if (day >= 15 && day < secondPayDay) {
    const start = new Date(year, month, 15);
    const end = new Date(year, month, secondPayDay);
    const daysLeft = Math.max(0, Math.ceil((end.getTime() - date.getTime()) / 86400000));
    return {
      key: `${year}-${paddedMonth}-Q1`,
      label: `15–${secondPayDay} ${MONTH_NAMES[month]} ${year}`,
      shortLabel: `1ra ${MONTH_NAMES[month]}`,
      startDate: start,
      endDate: end,
      daysLeft,
    };
  }

  // Del 30 (o último día de feb) hasta el 14 del siguiente mes
  const isEndOfMonth = day >= secondPayDay;
  const startYear = isEndOfMonth ? year : month === 0 ? year - 1 : year;
  const startMonth = isEndOfMonth ? month : month === 0 ? 11 : month - 1;
  const endYear = isEndOfMonth ? (month === 11 ? year + 1 : year) : year;
  const endMonth = isEndOfMonth ? (month === 11 ? 0 : month + 1) : month;
  const startDay = Math.min(30, lastDayOfMonth(startYear, startMonth));
  const paddedStartMonth = String(startMonth + 1).padStart(2, "0");

  const start = new Date(startYear, startMonth, startDay);
  const end = new Date(endYear, endMonth, 14);
  const daysLeft = Math.max(0, Math.ceil((end.getTime() - date.getTime()) / 86400000));

  return {
    key: `${startYear}-${paddedStartMonth}-Q2`,
    label: `${startDay} ${MONTH_NAMES[startMonth]} – 14 ${MONTH_NAMES[endMonth]} ${endYear}`,
    shortLabel: `2da ${MONTH_NAMES[startMonth]}`,
    startDate: start,
    endDate: end,
    daysLeft,
  };
}

export function formatQuincenaKey(key: string): string {
  const [yearStr, monthStr, half] = key.split("-");
  const monthIdx = Math.max(0, Math.min(11, Number(monthStr) - 1));
  const year = Number(yearStr);
  if (half === "Q1") {
    const endDay = Math.min(30, lastDayOfMonth(year, monthIdx));
    return `15–${endDay} ${MONTH_NAMES[monthIdx]} ${year}`;
  }
  const nextMonthIdx = monthIdx === 11 ? 0 : monthIdx + 1;
  const nextYear = monthIdx === 11 ? year + 1 : year;
  const startDay = Math.min(30, lastDayOfMonth(year, monthIdx));
  return `${startDay} ${MONTH_NAMES[monthIdx]} – 14 ${MONTH_NAMES[nextMonthIdx]} ${nextYear}`;
}

export function getNextQuincenaKey(currentKey: string): string {
  const [yearStr, monthStr, half] = currentKey.split("-");
  const year = Number(yearStr);
  const month = Number(monthStr);
  if (half === "Q1") {
    return `${year}-${String(month).padStart(2, "0")}-Q2`;
  }
  const nextMonth = month === 12 ? 1 : month + 1;
  const nextYear = month === 12 ? year + 1 : year;
  return `${nextYear}-${String(nextMonth).padStart(2, "0")}-Q1`;
}

export function formatUSD(amount: number): string {
  const sign = amount < 0 ? "-" : "";
  return `${sign}$${Math.abs(amount).toLocaleString("en-US", {
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export function todayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function exportTransactionsToCSV(
  transactions: FinanceTransaction[],
  filename = "movimientos-quincenaflow.csv"
) {
  const typeLabel: Record<FinanceTransaction["type"], string> = {
    income: "Ingreso",
    expense: "Gasto",
    fixed_reserve: "Apartado Fijo",
    goal_contribution: "Abono a Meta",
  };

  const escape = (val: string | number) => {
    let str = String(val ?? "");
    // Protege contra inyección de fórmulas al abrir el CSV en Excel / Sheets
    if (
      typeof val === "string" &&
      /^[=+\-@\t\r]/.test(str) &&
      !/^-\d+(\.\d+)?$/.test(str)
    ) {
      str = `'${str}`;
    }
    if (str.includes(",") || str.includes('"') || str.includes("\n")) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const headers = ["Fecha", "Quincena", "Tipo", "Categoria", "Descripcion", "Monto (USD)"];
  const rows = transactions.map((t) => [
    t.date,
    formatQuincenaKey(t.quincenaKey),
    typeLabel[t.type],
    t.category,
    t.description,
    t.type === "income" ? t.amount.toFixed(2) : (-t.amount).toFixed(2),
  ]);

  const csvContent =
    "\uFEFF" +
    [headers, ...rows].map((row) => row.map(escape).join(",")).join("\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export const EXPENSE_CATEGORIES = [
  "Súper",
  "Comida",
  "Salidas",
  "Regalos",
  "Transporte",
  "Hogar",
  "Vivienda",
  "Servicios",
  "Suscripciones",
  "Salud",
  "Cuidado personal",
  "Ropa",
  "Tecnología",
  "Educación",
  "Imprevistos",
  "Otros",
] as const;

export const CATEGORY_COLORS: Record<string, string> = {
  Súper: "#22c55e",
  Comida: "#0ea5e9",
  Salidas: "#8b5cf6",
  Regalos: "#ec4899",
  Transporte: "#f59e0b",
  Hogar: "#06b6d4",
  Vivienda: "#3b82f6",
  Servicios: "#0ea5e9",
  Suscripciones: "#14b8a6",
  Salud: "#10b981",
  "Cuidado personal": "#d946ef",
  Ropa: "#f43f5e",
  Tecnología: "#6366f1",
  Educación: "#a855f7",
  Imprevistos: "#fb923c",
  Otros: "#64748b",
  Ingresos: "#22c55e",
  Metas: "#6366f1",
};
