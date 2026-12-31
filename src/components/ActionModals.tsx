"use client";

import React, { useState } from "react";
import { X, ArrowDownRight, ArrowUpRight, Sparkles, ShieldCheck } from "lucide-react";
import { GlassSurface } from "@/components/GlassSurface";
import { EXPENSE_CATEGORIES, formatUSD, todayISO } from "@/lib/quincena";
import { SavingsGoal } from "@/types/finance";

interface ModalShellProps {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
}

export function ModalShell({ title, subtitle, onClose, children }: ModalShellProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/65 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <GlassSurface
        highlight={false}
        className="animate-sheet-up w-full max-w-md rounded-t-3xl p-5 sm:rounded-3xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-white">{title}</h2>
            {subtitle && <p className="mt-0.5 text-xs text-slate-300">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            aria-label="Cerrar"
            className="liquid-glass glass-interactive flex h-8 w-8 items-center justify-center rounded-full text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        {children}
      </GlassSurface>
    </div>
  );
}

interface AddExpenseModalProps {
  onClose: () => void;
  onSubmit: (payload: {
    amount: number;
    category: string;
    description: string;
    date: string;
  }) => void;
}

export function AddExpenseModal({ onClose, onSubmit }: AddExpenseModalProps) {
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState<string>("Súper");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(todayISO());

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(amount);
    if (!numeric || numeric <= 0) return;
    onSubmit({
      amount: numeric,
      category,
      description: description.trim() || `Gasto en ${category}`,
      date,
    });
    onClose();
  };

  return (
    <ModalShell
      title="Agregar gasto"
      subtitle="Registra un gasto puntual (regalo, transporte ocasional, salida, etc.)."
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-300">
            Monto (USD)
          </label>
          <div className="relative">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-lg font-semibold text-slate-400">
              $
            </span>
            <input
              type="number"
              step="0.01"
              min="0.01"
              max="99999999.99"
              required
              autoFocus
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              className="tabular-nums w-full rounded-2xl border border-white/15 bg-slate-950/60 py-3 pl-8 pr-4 text-xl font-semibold text-white outline-none transition focus:border-sky-400"
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-300">
            Categoría
          </label>
          <div className="flex max-h-36 flex-wrap gap-2 overflow-y-auto pr-1">
            {EXPENSE_CATEGORIES.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                    active
                      ? "liquid-glass-prominent text-white"
                      : "border border-white/15 bg-slate-900/60 text-slate-300 hover:bg-slate-800/80"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Nota (opcional)
            </label>
            <input
              type="text"
              maxLength={160}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ej: Uber de emergencia"
              className="w-full rounded-2xl border border-white/15 bg-slate-950/60 px-3.5 py-2.5 text-sm text-white outline-none focus:border-sky-400"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Fecha
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-2xl border border-white/15 bg-slate-950/60 px-3.5 py-2.5 text-sm text-white outline-none focus:border-sky-400"
            />
          </div>
        </div>

        <button
          type="submit"
          className="liquid-glass-prominent glass-interactive flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-sm font-semibold"
        >
          <ArrowDownRight className="h-4 w-4" />
          Guardar gasto
        </button>
      </form>
    </ModalShell>
  );
}

interface AddIncomeModalProps {
  defaultIncome: number;
  fixedPerQuincenaTotal: number;
  onClose: () => void;
  onSubmit: (payload: {
    amount: number;
    description: string;
    date: string;
    autoReserveFixed: boolean;
  }) => void;
}

export function AddIncomeModal({
  defaultIncome,
  fixedPerQuincenaTotal,
  onClose,
  onSubmit,
}: AddIncomeModalProps) {
  const [amount, setAmount] = useState(String(defaultIncome));
  const [description, setDescription] = useState("Pago de quincena");
  const [date, setDate] = useState(todayISO());
  const [autoReserveFixed, setAutoReserveFixed] = useState(fixedPerQuincenaTotal > 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(amount);
    if (!numeric || numeric <= 0) return;
    onSubmit({
      amount: numeric,
      description: description.trim() || "Pago de quincena",
      date,
      autoReserveFixed,
    });
    onClose();
  };

  return (
    <ModalShell
      title="Cobrar quincena / ingreso"
      subtitle="FinBot puede apartar automáticamente tus gastos fijos al instante."
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-300">
            Monto recibido (USD)
          </label>
          <div className="relative">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-lg font-semibold text-slate-400">
              $
            </span>
            <input
              type="number"
              step="0.01"
              min="0.01"
              max="99999999.99"
              required
              autoFocus
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="tabular-nums w-full rounded-2xl border border-white/15 bg-slate-950/60 py-3 pl-8 pr-4 text-xl font-semibold text-white outline-none focus:border-emerald-400"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Descripción
            </label>
            <input
              type="text"
              maxLength={160}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-2xl border border-white/15 bg-slate-950/60 px-3.5 py-2.5 text-sm text-white outline-none focus:border-emerald-400"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Fecha
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-2xl border border-white/15 bg-slate-950/60 px-3.5 py-2.5 text-sm text-white outline-none focus:border-emerald-400"
            />
          </div>
        </div>

        {fixedPerQuincenaTotal > 0 && (
          <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-emerald-400/25 bg-emerald-500/10 p-3.5">
            <input
              type="checkbox"
              checked={autoReserveFixed}
              onChange={(e) => setAutoReserveFixed(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded accent-emerald-400"
            />
            <div className="text-xs leading-relaxed text-emerald-100">
              <p className="font-semibold">
                Apartar fijos automáticamente ({formatUSD(fixedPerQuincenaTotal)})
              </p>
              <p className="text-emerald-200/80">
                Separa tu alquiler y suscripciones en sus sobres para que no te golpee fin de mes.
              </p>
            </div>
          </label>
        )}

        <button
          type="submit"
          className="liquid-glass-prominent glass-interactive flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-sm font-semibold"
        >
          <ArrowUpRight className="h-4 w-4" />
          Registrar ingreso
        </button>
      </form>
    </ModalShell>
  );
}

interface CloseQuincenaModalProps {
  available: number;
  safetyCushion: number;
  goals: SavingsGoal[];
  onClose: () => void;
  onConfirm: (payload: {
    mode: "rollover" | "goal";
    goalId?: string;
    goalAmount?: number;
  }) => void;
}

export function CloseQuincenaModal({
  available,
  safetyCushion,
  goals,
  onClose,
  onConfirm,
}: CloseQuincenaModalProps) {
  const safeMaxToGoal = Math.max(0, available - safetyCushion);
  const [mode, setMode] = useState<"rollover" | "goal">(
    goals.length > 0 && safeMaxToGoal > 0 ? "goal" : "rollover"
  );
  const [selectedGoalId, setSelectedGoalId] = useState(goals[0]?.id || "");
  const [goalAmount, setGoalAmount] = useState(String(safeMaxToGoal));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === "goal") {
      const amt = Math.min(available, Math.max(0, Number(goalAmount) || 0));
      onConfirm({ mode: "goal", goalId: selectedGoalId, goalAmount: amt });
    } else {
      onConfirm({ mode: "rollover" });
    }
    onClose();
  };

  return (
    <ModalShell
      title="Cierre de quincena"
      subtitle="Elige qué hacer con lo que te sobró sin quedarte en cero."
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-2.5 rounded-2xl border border-white/10 bg-slate-950/60 p-3 text-xs">
          <div>
            <p className="text-slate-400">Te sobró</p>
            <p className="tabular-nums mt-0.5 text-lg font-semibold text-white">
              {formatUSD(Math.max(0, available))}
            </p>
          </div>
          <div>
            <p className="flex items-center gap-1 text-slate-400">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              Colchón mínimo
            </p>
            <p className="tabular-nums mt-0.5 text-lg font-semibold text-emerald-300">
              {formatUSD(safetyCushion)}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setMode("rollover")}
            className={`rounded-2xl border px-3 py-2.5 text-xs font-semibold transition ${
              mode === "rollover"
                ? "liquid-glass-prominent border-transparent text-white"
                : "border-white/15 bg-slate-900/60 text-slate-300"
            }`}
          >
            Acumular a la siguiente
          </button>
          <button
            type="button"
            disabled={goals.length === 0 || available <= 0}
            onClick={() => setMode("goal")}
            className={`rounded-2xl border px-3 py-2.5 text-xs font-semibold transition disabled:opacity-40 ${
              mode === "goal"
                ? "liquid-glass-prominent border-transparent text-white"
                : "border-white/15 bg-slate-900/60 text-slate-300"
            }`}
          >
            Enviar a una meta
          </button>
        </div>

        {mode === "goal" && goals.length > 0 && (
          <div className="space-y-3 rounded-2xl border border-indigo-400/25 bg-indigo-500/10 p-3.5">
            <div>
              <label className="mb-1 block text-xs font-medium text-indigo-100">
                Meta destino
              </label>
              <select
                value={selectedGoalId}
                onChange={(e) => setSelectedGoalId(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-slate-950/75 px-3 py-2 text-sm text-white outline-none"
              >
                {goals.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name} ({formatUSD(g.savedAmount)} / {formatUSD(g.targetAmount)})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <div className="mb-1 flex items-center justify-between text-xs">
                <label className="font-medium text-indigo-100">Monto a enviar</label>
                <span className="text-indigo-200/80">
                  Sugerido seguro: {formatUSD(safeMaxToGoal)}
                </span>
              </div>
              <input
                type="number"
                step="0.01"
                min="0"
                max={Math.max(0, available)}
                value={goalAmount}
                onChange={(e) => setGoalAmount(e.target.value)}
                className="tabular-nums w-full rounded-xl border border-white/15 bg-slate-950/75 px-3 py-2 text-base font-semibold text-white outline-none focus:border-indigo-400"
              />
              <p className="mt-1.5 text-[11px] text-indigo-200/80">
                Te quedarían{" "}
                <strong className="tabular-nums text-white">
                  {formatUSD(Math.max(0, available - (Number(goalAmount) || 0)))}
                </strong>{" "}
                acumulados para la próxima quincena.
              </p>
            </div>
          </div>
        )}

        <button
          type="submit"
          className="liquid-glass-prominent glass-interactive flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-sm font-semibold"
        >
          <Sparkles className="h-4 w-4" />
          Confirmar cierre
        </button>
      </form>
    </ModalShell>
  );
}
