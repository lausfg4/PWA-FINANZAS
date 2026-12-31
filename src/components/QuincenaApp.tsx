"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  Download,
  Laptop,
  LogOut,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  Wallet,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { GlassSurface } from "@/components/GlassSurface";
import { FinBot } from "@/components/FinBot";
import { CategoryChart, CategorySlice } from "@/components/CategoryChart";
import {
  AddExpenseModal,
  AddIncomeModal,
  CloseQuincenaModal,
} from "@/components/ActionModals";
import { AuthSheet } from "@/components/AuthSheet";
import {
  BotActivity,
  FinanceState,
  FinanceTransaction,
  FixedExpense,
  NavTab,
  SavingsGoal,
} from "@/types/finance";
import {
  CATEGORY_COLORS,
  EXPENSE_CATEGORIES,
  exportTransactionsToCSV,
  formatQuincenaKey,
  formatUSD,
  getQuincenaFromDate,
  todayISO,
} from "@/lib/quincena";
import { createStarterState } from "@/lib/defaultData";
import { loadCloudState, loadLocalState, saveLocalState } from "@/lib/storage";
import { getSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/client";

function makeId(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  // Fallback RFC-4122 UUID v4 válido para PostgreSQL
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function QuincenaApp() {
  const [hydrated, setHydrated] = useState(false);
  const [activeTab, setActiveTab] = useState<NavTab>("inicio");
  const [state, setState] = useState<FinanceState>(() => createStarterState());
  const [userId, setUserId] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);

  // Modals
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [showIncomeModal, setShowIncomeModal] = useState(false);
  const [showCloseModal, setShowCloseModal] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);

  // Filters
  const [txFilterQ, setTxFilterQ] = useState<string>("current");
  const [txSearch, setTxSearch] = useState("");

  // New Fixed Form
  const [newFixedName, setNewFixedName] = useState("");
  const [newFixedMonthly, setNewFixedMonthly] = useState("");
  const [newFixedDueDay, setNewFixedDueDay] = useState("30");
  const [newFixedCategory, setNewFixedCategory] = useState("Suscripciones");

  // New Goal Form
  const [newGoalName, setNewGoalName] = useState("");
  const [newGoalTarget, setNewGoalTarget] = useState("");
  const [goalInputs, setGoalInputs] = useState<Record<string, string>>({});

  // Bot Activity
  const [botActivity, setBotActivity] = useState<BotActivity>({
    mood: "idle",
    message: "¡Hola! Ya ordené tu quincena. Revisa cuánto te queda libre arriba.",
    badge: "Listo",
    timestamp: 0,
  });

  const currentQ = useMemo(() => getQuincenaFromDate(new Date()), []);

  // Register Service Worker for PWA installability / offline shell
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // silent fail in dev or unsupported contexts
      });
    }
  }, []);

  // Initial load: Supabase session if configured, otherwise localStorage
  useEffect(() => {
    let active = true;
    async function init() {
      if (isSupabaseConfigured()) {
        const supabase = getSupabaseBrowserClient();
        if (supabase) {
          const { data } = await supabase.auth.getSession();
          if (data.session?.user && active) {
            setUserId(data.session.user.id);
            setUserEmail(data.session.user.email || null);
            const { state: cloud, error: cloudErr } = await loadCloudState(data.session.user.id);
            if (active) {
              setState(cloud);
              if (cloudErr) {
                setBotActivity({
                  mood: "caution",
                  message: `Error al cargar la nube: ${cloudErr}`,
                  badge: "Error nube",
                  timestamp: Date.now(),
                });
              }
              setHydrated(true);
              return;
            }
          }
        }
      }
      if (active) {
        setState(loadLocalState());
        setHydrated(true);
      }
    }
    init();
    return () => {
      active = false;
    };
  }, []);

  // Persist local state whenever it changes
  useEffect(() => {
    if (!hydrated || userId) return;
    saveLocalState(state);
  }, [state, hydrated, userId]);

  // Derived calculations for current quincena
  const currentTxs = useMemo(
    () => state.transactions.filter((t) => t.quincenaKey === currentQ.key),
    [state.transactions, currentQ.key]
  );

  const summary = useMemo(() => {
    let income = 0;
    let variableExpenses = 0;
    let fixedReservedThisQ = 0;
    let goalContributions = 0;

    for (const tx of currentTxs) {
      if (tx.type === "income") income += tx.amount;
      else if (tx.type === "expense") variableExpenses += tx.amount;
      else if (tx.type === "fixed_reserve") fixedReservedThisQ += tx.amount;
      else if (tx.type === "goal_contribution") goalContributions += tx.amount;
    }

    const totalIncoming = income + state.settings.rolloverBalance;
    const totalOut = variableExpenses + fixedReservedThisQ + goalContributions;
    const available = totalIncoming - totalOut;
    const safeToSave = Math.max(0, available - state.settings.safetyCushion);
    const fixedPerQuincenaTotal = state.fixedExpenses.reduce(
      (sum, f) => sum + f.perQuincena,
      0
    );

    const byCat: Record<string, number> = {};
    for (const tx of currentTxs) {
      if (tx.type === "expense") {
        byCat[tx.category] = (byCat[tx.category] || 0) + tx.amount;
      }
    }
    const categorySlices: CategorySlice[] = Object.entries(byCat)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);

    return {
      income,
      variableExpenses,
      fixedReservedThisQ,
      goalContributions,
      totalIncoming,
      available,
      safeToSave,
      fixedPerQuincenaTotal,
      categorySlices,
    };
  }, [currentTxs, state.settings.rolloverBalance, state.settings.safetyCushion, state.fixedExpenses]);

  // Alert FinBot gently when available drops near/below safety cushion
  useEffect(() => {
    if (!hydrated) return;
    if (botActivity.timestamp === 0 && summary.available <= state.settings.safetyCushion && summary.totalIncoming > 0) {
      setBotActivity({
        mood: "caution",
        message: `Ojo: te quedan ${formatUSD(summary.available)}, muy cerca de tu colchón de ${formatUSD(state.settings.safetyCushion)}.`,
        badge: "Cuida el colchón",
        timestamp: Date.now(),
      });
    }
  }, [hydrated, summary.available, summary.totalIncoming, state.settings.safetyCushion, botActivity.timestamp]);

  // Distinct quincena keys for Movimientos filter
  const quincenaKeys = useMemo(() => {
    const keys = new Set<string>([currentQ.key]);
    state.transactions.forEach((t) => keys.add(t.quincenaKey));
    return Array.from(keys).sort().reverse();
  }, [state.transactions, currentQ.key]);

  const filteredTransactions = useMemo(() => {
    return state.transactions
      .filter((t) => {
        if (txFilterQ === "current") return t.quincenaKey === currentQ.key;
        if (txFilterQ === "all") return true;
        return t.quincenaKey === txFilterQ;
      })
      .filter((t) => {
        if (!txSearch.trim()) return true;
        const q = txSearch.toLowerCase();
        return (
          t.description.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  }, [state.transactions, txFilterQ, txSearch, currentQ.key]);

  const pushBot = (mood: BotActivity["mood"], message: string, badge: string) => {
    setBotActivity({ mood, message, badge, timestamp: Date.now() });
  };

  const handleCloudError = (err: { message?: string } | null | undefined, action: string) => {
    if (!err) return false;
    console.error(`Error guardando en Supabase (${action}):`, err);
    pushBot(
      "caution",
      `No se pudo guardar en la nube (${action}): ${err.message || "error desconocido"}.`,
      "Error nube"
    );
    return true;
  };

  // Actions
  const handleAddExpense = async (payload: {
    amount: number;
    category: string;
    description: string;
    date: string;
  }) => {
    const qKey = getQuincenaFromDate(new Date(`${payload.date}T12:00:00`)).key;
    const tx: FinanceTransaction = {
      id: makeId(),
      type: "expense",
      amount: payload.amount,
      category: payload.category,
      description: payload.description,
      date: payload.date,
      quincenaKey: qKey,
      createdAt: new Date().toISOString(),
    };

    setState((prev) => ({ ...prev, transactions: [tx, ...prev.transactions] }));

    const nextAvailable = summary.available - payload.amount;
    if (nextAvailable < state.settings.safetyCushion) {
      pushBot(
        "caution",
        `Moví ${formatUSD(payload.amount)} a ${payload.category}. ¡Ojo! Quedaste por debajo de tu colchón (${formatUSD(state.settings.safetyCushion)}).`,
        "Colchón bajo"
      );
    } else {
      pushBot(
        "expense",
        `Anotado: ${formatUSD(payload.amount)} en ${payload.category}. Te quedan ${formatUSD(nextAvailable)} libres.`,
        payload.category
      );
    }

    if (userId) {
      const supabase = getSupabaseBrowserClient();
      const res = await supabase?.from("transactions").insert({
        id: tx.id,
        user_id: userId,
        type: tx.type,
        amount: tx.amount,
        category: tx.category,
        description: tx.description,
        date: tx.date,
        quincena_key: tx.quincenaKey,
      });
      handleCloudError(res?.error, "gasto");
    }
  };

  const handleAddIncome = async (payload: {
    amount: number;
    description: string;
    date: string;
    autoReserveFixed: boolean;
  }) => {
    const qKey = getQuincenaFromDate(new Date(`${payload.date}T12:00:00`)).key;
    const newTxs: FinanceTransaction[] = [
      {
        id: makeId(),
        type: "income",
        amount: payload.amount,
        category: "Ingresos",
        description: payload.description,
        date: payload.date,
        quincenaKey: qKey,
        createdAt: new Date().toISOString(),
      },
    ];

    let updatedFixed = state.fixedExpenses;
    let totalReserved = 0;

    if (payload.autoReserveFixed && state.fixedExpenses.length > 0) {
      updatedFixed = state.fixedExpenses.map((f) => {
        totalReserved += f.perQuincena;
        newTxs.push({
          id: makeId(),
          type: "fixed_reserve",
          amount: f.perQuincena,
          category: f.category,
          description: `Apartado automático: ${f.name}`,
          date: payload.date,
          quincenaKey: qKey,
          fixedId: f.id,
          createdAt: new Date().toISOString(),
        });
        return { ...f, reserved: f.reserved + f.perQuincena };
      });
    }

    setState((prev) => ({
      ...prev,
      fixedExpenses: updatedFixed,
      transactions: [...newTxs, ...prev.transactions],
    }));

    pushBot(
      "income",
      totalReserved > 0
        ? `¡Llegaron ${formatUSD(payload.amount)}! Ya aparté ${formatUSD(totalReserved)} en tus sobres fijos.`
        : `¡Llegaron ${formatUSD(payload.amount)} a tu quincena!`,
      "Quincena recibida"
    );

    if (userId) {
      const supabase = getSupabaseBrowserClient();
      if (supabase) {
        const txRes = await supabase.from("transactions").insert(
          newTxs.map((t) => ({
            id: t.id,
            user_id: userId,
            type: t.type,
            amount: t.amount,
            category: t.category,
            description: t.description,
            date: t.date,
            quincena_key: t.quincenaKey,
            fixed_id: t.fixedId || null,
          }))
        );
        handleCloudError(txRes.error, "ingreso");
        for (const f of updatedFixed) {
          const fRes = await supabase
            .from("fixed_expenses")
            .update({ reserved: f.reserved })
            .eq("id", f.id)
            .eq("user_id", userId);
          handleCloudError(fRes.error, "apartado");
        }
      }
    }
  };

  const handleDeleteTx = async (tx: FinanceTransaction) => {
    setState((prev) => ({
      ...prev,
      transactions: prev.transactions.filter((t) => t.id !== tx.id),
    }));
    pushBot("idle", `Eliminé "${tx.description}" (${formatUSD(tx.amount)}).`, "Actualizado");
    if (userId) {
      const supabase = getSupabaseBrowserClient();
      const res = await supabase?.from("transactions").delete().eq("id", tx.id).eq("user_id", userId);
      handleCloudError(res?.error, "eliminar movimiento");
    }
  };

  const handleReserveSingleFixed = async (fixed: FixedExpense) => {
    const tx: FinanceTransaction = {
      id: makeId(),
      type: "fixed_reserve",
      amount: fixed.perQuincena,
      category: fixed.category,
      description: `Apartado: ${fixed.name}`,
      date: todayISO(),
      quincenaKey: currentQ.key,
      fixedId: fixed.id,
      createdAt: new Date().toISOString(),
    };
    const nextReserved = fixed.reserved + fixed.perQuincena;
    setState((prev) => ({
      ...prev,
      fixedExpenses: prev.fixedExpenses.map((f) =>
        f.id === fixed.id ? { ...f, reserved: nextReserved } : f
      ),
      transactions: [tx, ...prev.transactions],
    }));
    pushBot(
      "saving",
      `Guardé ${formatUSD(fixed.perQuincena)} en el sobre de "${fixed.name}".`,
      "Apartado"
    );

    if (userId) {
      const supabase = getSupabaseBrowserClient();
      const fRes = await supabase?.from("fixed_expenses").update({ reserved: nextReserved }).eq("id", fixed.id).eq("user_id", userId);
      handleCloudError(fRes?.error, "apartar fijo");
      const tRes = await supabase?.from("transactions").insert({
        id: tx.id,
        user_id: userId,
        type: tx.type,
        amount: tx.amount,
        category: tx.category,
        description: tx.description,
        date: tx.date,
        quincena_key: tx.quincenaKey,
        fixed_id: fixed.id,
      });
      handleCloudError(tRes?.error, "movimiento de apartado");
    }
  };

  const handleToggleFixedPaid = async (fixed: FixedExpense) => {
    const nextPaid = !fixed.isPaidThisMonth;
    const nextReserved = nextPaid ? Math.max(0, fixed.reserved - fixed.monthlyAmount) : fixed.reserved;
    setState((prev) => ({
      ...prev,
      fixedExpenses: prev.fixedExpenses.map((f) =>
        f.id === fixed.id
          ? { ...f, isPaidThisMonth: nextPaid, reserved: nextReserved }
          : f
      ),
    }));
    pushBot(
      nextPaid ? "celebrate" : "idle",
      nextPaid
        ? `¡Listo! "${fixed.name}" marcado como pagado este mes.`
        : `"${fixed.name}" vuelve a estar pendiente.`,
      nextPaid ? "Pagado" : "Pendiente"
    );
    if (userId) {
      const supabase = getSupabaseBrowserClient();
      await supabase
        ?.from("fixed_expenses")
        .update({ is_paid_this_month: nextPaid, reserved: nextReserved })
        .eq("id", fixed.id)
        .eq("user_id", userId);
    }
  };

  const handleCreateFixed = async (e: React.FormEvent) => {
    e.preventDefault();
    const monthly = Number(newFixedMonthly);
    if (!newFixedName.trim() || !monthly || monthly <= 0) return;
    const item: FixedExpense = {
      id: makeId(),
      name: newFixedName.trim(),
      monthlyAmount: monthly,
      perQuincena: Number((monthly / 2).toFixed(2)),
      reserved: 0,
      dueDay: Math.min(31, Math.max(1, Number(newFixedDueDay) || 30)),
      category: newFixedCategory,
      isPaidThisMonth: false,
    };
    setState((prev) => ({ ...prev, fixedExpenses: [...prev.fixedExpenses, item] }));
    setNewFixedName("");
    setNewFixedMonthly("");
    pushBot(
      "income",
      `Nuevo fijo agregado: "${item.name}". Te conviene apartar ${formatUSD(item.perQuincena)} cada quincena.`,
      "Nuevo sobre"
    );
    if (userId) {
      const supabase = getSupabaseBrowserClient();
      const res = await supabase?.from("fixed_expenses").insert({
        id: item.id,
        user_id: userId,
        name: item.name,
        monthly_amount: item.monthlyAmount,
        per_quincena: item.perQuincena,
        reserved: 0,
        due_day: item.dueDay,
        category: item.category,
        is_paid_this_month: false,
      });
      handleCloudError(res?.error, "gasto fijo");
    }
  };

  const handleDeleteFixed = async (id: string) => {
    setState((prev) => ({
      ...prev,
      fixedExpenses: prev.fixedExpenses.filter((f) => f.id !== id),
    }));
    if (userId) {
      const supabase = getSupabaseBrowserClient();
      await supabase?.from("fixed_expenses").delete().eq("id", id).eq("user_id", userId);
    }
  };

  const handleContributeGoal = async (goal: SavingsGoal, rawAmount: number) => {
    if (!rawAmount || rawAmount <= 0) return;
    const tx: FinanceTransaction = {
      id: makeId(),
      type: "goal_contribution",
      amount: rawAmount,
      category: "Metas",
      description: `Abono para ${goal.name}`,
      date: todayISO(),
      quincenaKey: currentQ.key,
      goalId: goal.id,
      createdAt: new Date().toISOString(),
    };
    const nextSaved = goal.savedAmount + rawAmount;
    const completed = nextSaved >= goal.targetAmount;
    setState((prev) => ({
      ...prev,
      goals: prev.goals.map((g) =>
        g.id === goal.id ? { ...g, savedAmount: nextSaved } : g
      ),
      transactions: [tx, ...prev.transactions],
    }));
    setGoalInputs((prev) => ({ ...prev, [goal.id]: "" }));

    pushBot(
      completed ? "celebrate" : "saving",
      completed
        ? `¡LO LOGRASTE! Completaste "${goal.name}" (${formatUSD(goal.targetAmount)}).`
        : `¡Súper! Guardé ${formatUSD(rawAmount)} en "${goal.name}".`,
      completed ? "¡Meta cumplida!" : "Ahorrando"
    );

    if (userId) {
      const supabase = getSupabaseBrowserClient();
      const gRes = await supabase?.from("goals").update({ saved_amount: nextSaved }).eq("id", goal.id).eq("user_id", userId);
      handleCloudError(gRes?.error, "abono a meta");
      const tRes = await supabase?.from("transactions").insert({
        id: tx.id,
        user_id: userId,
        type: tx.type,
        amount: tx.amount,
        category: tx.category,
        description: tx.description,
        date: tx.date,
        quincena_key: tx.quincenaKey,
        goal_id: goal.id,
      });
      handleCloudError(tRes?.error, "movimiento de meta");
    }
  };

  const handleCreateGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = Number(newGoalTarget);
    if (!newGoalName.trim() || !target || target <= 0) return;
    const palette = ["#0ea5e9", "#8b5cf6", "#10b981", "#ec4899", "#f59e0b"];
    const goal: SavingsGoal = {
      id: makeId(),
      name: newGoalName.trim(),
      targetAmount: target,
      savedAmount: 0,
      accent: palette[state.goals.length % palette.length],
      icon: "laptop",
    };
    setState((prev) => ({ ...prev, goals: [...prev.goals, goal] }));
    setNewGoalName("");
    setNewGoalTarget("");
    pushBot("saving", `¡Nueva meta creada: "${goal.name}" por ${formatUSD(goal.targetAmount)}!`, "Meta nueva");
    if (userId) {
      const supabase = getSupabaseBrowserClient();
      const res = await supabase?.from("goals").insert({
        id: goal.id,
        user_id: userId,
        name: goal.name,
        target_amount: goal.targetAmount,
        saved_amount: 0,
        accent: goal.accent,
        icon: goal.icon,
      });
      handleCloudError(res?.error, "nueva meta");
    }
  };

  const handleDeleteGoal = async (id: string) => {
    setState((prev) => ({ ...prev, goals: prev.goals.filter((g) => g.id !== id) }));
    if (userId) {
      const supabase = getSupabaseBrowserClient();
      const res = await supabase?.from("goals").delete().eq("id", id).eq("user_id", userId);
      handleCloudError(res?.error, "eliminar meta");
    }
  };

  const handleCloseQuincena = async (payload: {
    mode: "rollover" | "goal";
    goalId?: string;
    goalAmount?: number;
  }) => {
    if (payload.mode === "rollover") {
      const nextRollover = Math.max(0, summary.available);
      setState((prev) => ({
        ...prev,
        settings: { ...prev.settings, rolloverBalance: nextRollover },
      }));
      pushBot(
        "idle",
        `Cierre listo: ${formatUSD(nextRollover)} se acumulan para arrancar la próxima quincena.`,
        "Acumulado"
      );
      if (userId) {
        const supabase = getSupabaseBrowserClient();
        await supabase
          ?.from("user_settings")
          .update({ rollover_balance: nextRollover })
          .eq("user_id", userId);
      }
      return;
    }

    const goal = state.goals.find((g) => g.id === payload.goalId);
    const amt = payload.goalAmount || 0;
    if (goal && amt > 0) {
      await handleContributeGoal(goal, amt);
      const nextRollover = Math.max(0, summary.available - amt);
      setState((prev) => ({
        ...prev,
        settings: { ...prev.settings, rolloverBalance: nextRollover },
      }));
      if (userId) {
        const supabase = getSupabaseBrowserClient();
        await supabase
          ?.from("user_settings")
          .update({ rollover_balance: nextRollover })
          .eq("user_id", userId);
      }
    }
  };

  const handleSaveSettings = async (patch: Partial<FinanceState["settings"]>) => {
    const next = { ...state.settings, ...patch };
    setState((prev) => ({ ...prev, settings: next }));
    if (userId) {
      const supabase = getSupabaseBrowserClient();
      const res = await supabase?.from("user_settings").upsert({
        user_id: userId,
        default_income: next.defaultIncome,
        safety_cushion: next.safetyCushion,
        pay_days: next.payDays,
        currency: next.currency,
        rollover_balance: next.rolloverBalance,
        bot_name: next.botName,
      });
      handleCloudError(res?.error, "ajustes");
    }
  };

  const handleAuthenticated = async (email: string, uid: string) => {
    setUserEmail(email);
    setUserId(uid);
    const { state: cloud, error: cloudErr } = await loadCloudState(uid);
    setState(cloud);
    if (cloudErr) {
      pushBot("caution", `Error al conectar tus datos: ${cloudErr}`, "Error nube");
    } else {
      pushBot("celebrate", `¡Conectado a la nube como ${email}!`, "Sincronizado");
    }
  };

  const handleSignOut = async () => {
    const supabase = getSupabaseBrowserClient();
    await supabase?.auth.signOut();
    setUserId(null);
    setUserEmail(null);
    setState(loadLocalState());
    pushBot("idle", "Sesión cerrada. Ahora estás en modo local.", "Local");
  };

  if (!hydrated) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <div className="liquid-glass rounded-3xl px-6 py-4 text-sm text-amber-100">
          Abriendo tu bóveda Gringotts…
        </div>
      </div>
    );
  }

  return (
    <AppShell
      activeTab={activeTab}
      onTabChange={setActiveTab}
      onQuickExpense={() => setShowExpenseModal(true)}
      onOpenAuth={() => setShowAuthModal(true)}
      quincenaLabel={currentQ.label}
      userEmail={userEmail}
    >
      {/* ===================== INICIO ===================== */}
      {activeTab === "inicio" && (
        <div className="space-y-5">
          {/* Hero KPI: Disponible de la quincena */}
          <section
            data-bot-target="kpi"
            className="data-surface relative overflow-hidden rounded-3xl p-5 sm:p-6"
          >
            <div
              className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-sky-500/20 blur-3xl"
              aria-hidden="true"
            />
            <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-sky-300">
                  Te queda de esta quincena
                </p>
                <p
                  className={`tabular-nums mt-1 text-4xl font-bold tracking-tight sm:text-5xl ${
                    summary.available < state.settings.safetyCushion
                      ? "text-rose-300"
                      : "text-white"
                  }`}
                >
                  {formatUSD(summary.available)}
                </p>
                <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-slate-300">
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/8 px-2.5 py-1">
                    <Wallet className="h-3.5 w-3.5 text-emerald-400" />
                    Ingresos: <strong className="tabular-nums text-white">{formatUSD(summary.totalIncoming)}</strong>
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/8 px-2.5 py-1">
                    <ShieldCheck className="h-3.5 w-3.5 text-sky-400" />
                    Colchón: <strong className="tabular-nums text-white">{formatUSD(state.settings.safetyCushion)}</strong>
                  </span>
                  <span className="inline-flex items-center rounded-full bg-indigo-500/20 px-2.5 py-1 text-indigo-200">
                    {currentQ.daysLeft} días para el cierre
                  </span>
                </div>
              </div>

              {/* Liquid Glass Quick Action Bar */}
              <GlassSurface
                className="flex flex-wrap items-center gap-2 rounded-2xl p-2 sm:flex-col sm:items-stretch"
                highlight={false}
              >
                <button
                  onClick={() => setShowIncomeModal(true)}
                  className="glass-interactive flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-500/20 px-3.5 py-2 text-xs font-semibold text-emerald-100 hover:bg-emerald-500/30"
                >
                  <ArrowUpRight className="h-3.5 w-3.5" />
                  Cobrar quincena
                </button>
                <button
                  onClick={() => setShowExpenseModal(true)}
                  className="liquid-glass-prominent glass-interactive flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Nuevo gasto
                </button>
                <button
                  onClick={() => setShowCloseModal(true)}
                  className="glass-interactive flex w-full items-center justify-center gap-1.5 rounded-xl bg-white/10 px-3.5 py-2 text-xs font-medium text-slate-100 hover:bg-white/18"
                >
                  <Sparkles className="h-3.5 w-3.5 text-indigo-300" />
                  Cerrar quincena
                </button>
              </GlassSurface>
            </div>
          </section>

          {/* Compact KPI Row (Tremor style) */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="data-surface rounded-2xl p-4">
              <p className="text-[11px] font-medium text-slate-400">Gastos variables</p>
              <p className="tabular-nums mt-1 text-xl font-semibold text-white">
                {formatUSD(summary.variableExpenses)}
              </p>
              <p className="mt-0.5 text-[11px] text-amber-300">Comida, regalos, etc.</p>
            </div>
            <div className="data-surface rounded-2xl p-4">
              <p className="text-[11px] font-medium text-slate-400">Apartados fijos</p>
              <p className="tabular-nums mt-1 text-xl font-semibold text-white">
                {formatUSD(summary.fixedReservedThisQ)}
              </p>
              <p className="mt-0.5 text-[11px] text-sky-300">
                Alquiler y suscripciones
              </p>
            </div>
            <div className="data-surface rounded-2xl p-4">
              <p className="text-[11px] font-medium text-slate-400">Ahorrado en metas</p>
              <p className="tabular-nums mt-1 text-xl font-semibold text-white">
                {formatUSD(summary.goalContributions)}
              </p>
              <p className="mt-0.5 text-[11px] text-indigo-300">Esta quincena</p>
            </div>
            <div className="data-surface rounded-2xl p-4">
              <p className="text-[11px] font-medium text-slate-400">Seguro para metas</p>
              <p className="tabular-nums mt-1 text-xl font-semibold text-emerald-300">
                {formatUSD(summary.safeToSave)}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-400">Sin tocar tu colchón</p>
            </div>
          </div>

          {/* Chart + Fixed & Goals preview */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.2fr_1fr]">
            <section data-bot-target="chart" className="data-surface rounded-3xl p-5">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-white">¿En qué se divide tu gasto?</h2>
                  <p className="text-xs text-slate-400">Categorías de esta quincena</p>
                </div>
                <button
                  onClick={() => setActiveTab("movimientos")}
                  className="text-xs font-medium text-sky-300 hover:text-sky-200"
                >
                  Ver todo →
                </button>
              </div>
              <CategoryChart
                data={summary.categorySlices}
                total={summary.variableExpenses}
              />
            </section>

            <div className="space-y-5">
              {/* Apartados fijos preview */}
              <section data-bot-target="fijos" className="data-surface rounded-3xl p-5">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-white">Apartados fijos</h2>
                  <button
                    onClick={() => setActiveTab("fijos")}
                    className="text-xs font-medium text-sky-300 hover:text-sky-200"
                  >
                    Gestionar
                  </button>
                </div>
                <div className="space-y-3">
                  {state.fixedExpenses.length === 0 ? (
                    <p className="text-xs text-slate-400">
                      Agrega tu alquiler o suscripciones en la pestaña Fijos.
                    </p>
                  ) : (
                    state.fixedExpenses.slice(0, 3).map((f) => {
                      const pct = Math.min(100, Math.round((f.reserved / Math.max(1, f.monthlyAmount)) * 100));
                      return (
                        <div key={f.id} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="truncate font-medium text-slate-200">{f.name}</span>
                            <span className="tabular-nums text-slate-300">
                              {formatUSD(f.reserved)} / {formatUSD(f.monthlyAmount)}
                            </span>
                          </div>
                          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                            <div
                              className={`h-full rounded-full transition-all duration-500 ${
                                f.isPaidThisMonth || pct >= 100 ? "bg-emerald-400" : "bg-sky-400"
                              }`}
                              style={{ width: `${f.isPaidThisMonth ? 100 : pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </section>

              {/* Metas preview */}
              <section data-bot-target="metas" className="data-surface rounded-3xl p-5">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-white">Tus metas</h2>
                  <button
                    onClick={() => setActiveTab("metas")}
                    className="text-xs font-medium text-sky-300 hover:text-sky-200"
                  >
                    Abonar
                  </button>
                </div>
                <div className="space-y-3">
                  {state.goals.length === 0 ? (
                    <p className="text-xs text-slate-400">
                      Crea tu primera meta (ej. Armar mi PC) en la pestaña Metas.
                    </p>
                  ) : (
                    state.goals.slice(0, 2).map((g) => {
                      const pct = Math.min(100, Math.round((g.savedAmount / Math.max(1, g.targetAmount)) * 100));
                      return (
                        <div key={g.id} className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="flex items-center gap-1.5 font-medium text-slate-200">
                              <Laptop className="h-3.5 w-3.5" style={{ color: g.accent }} />
                              {g.name}
                            </span>
                            <span className="tabular-nums text-slate-300">
                              {pct}% · {formatUSD(g.savedAmount)}
                            </span>
                          </div>
                          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                            <div
                              className="h-full rounded-full transition-all duration-500"
                              style={{ width: `${pct}%`, backgroundColor: g.accent }}
                            />
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </section>
            </div>
          </div>
        </div>
      )}

      {/* ===================== MOVIMIENTOS + CSV ===================== */}
      {activeTab === "movimientos" && (
        <div className="space-y-4">
          <GlassSurface className="flex flex-wrap items-center justify-between gap-3 rounded-2xl p-3" highlight={false}>
            <div className="flex flex-1 flex-wrap items-center gap-2">
              <div className="relative min-w-[180px] flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={txSearch}
                  onChange={(e) => setTxSearch(e.target.value)}
                  placeholder="Buscar por nota o categoría…"
                  className="w-full rounded-xl border border-white/15 bg-slate-950/60 py-2 pl-9 pr-3 text-xs text-white outline-none focus:border-sky-400"
                />
              </div>
              <select
                value={txFilterQ}
                onChange={(e) => setTxFilterQ(e.target.value)}
                className="rounded-xl border border-white/15 bg-slate-950/75 px-3 py-2 text-xs text-white outline-none"
              >
                <option value="current">Quincena actual ({currentQ.shortLabel})</option>
                <option value="all">Todas las quincenas</option>
                {quincenaKeys.map((k) => (
                  <option key={k} value={k}>
                    {formatQuincenaKey(k)}
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={() =>
                exportTransactionsToCSV(
                  filteredTransactions,
                  `gringotts-${txFilterQ === "current" ? currentQ.key : txFilterQ}.csv`
                )
              }
              disabled={filteredTransactions.length === 0}
              className="liquid-glass-prominent glass-interactive flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold disabled:opacity-40"
            >
              <Download className="h-3.5 w-3.5" />
              Exportar CSV
            </button>
          </GlassSurface>

          <section className="data-surface overflow-hidden rounded-3xl">
            {filteredTransactions.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-400">
                No hay movimientos que coincidan con este filtro.
              </div>
            ) : (
              <div className="divide-y divide-white/8">
                {filteredTransactions.map((tx) => {
                  const isIncome = tx.type === "income";
                  const color = CATEGORY_COLORS[tx.category] || "#64748b";
                  return (
                    <div
                      key={tx.id}
                      className="flex items-center justify-between gap-3 px-4 py-3.5 transition hover:bg-white/[0.03]"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10"
                          style={{ backgroundColor: `${color}22`, color }}
                        >
                          {isIncome ? (
                            <ArrowUpRight className="h-4 w-4" />
                          ) : (
                            <ArrowDownRight className="h-4 w-4" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-slate-100">
                            {tx.description}
                          </p>
                          <p className="text-[11px] text-slate-400">
                            {tx.category} · {tx.date}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-3">
                        <span
                          className={`tabular-nums text-sm font-semibold ${
                            isIncome ? "text-emerald-300" : "text-slate-100"
                          }`}
                        >
                          {isIncome ? "+" : "-"}
                          {formatUSD(tx.amount)}
                        </span>
                        <button
                          onClick={() => handleDeleteTx(tx)}
                          aria-label="Eliminar movimiento"
                          className="rounded-lg p-1.5 text-slate-500 transition hover:bg-rose-500/15 hover:text-rose-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* ===================== APARTADOS Y FIJOS ===================== */}
      {activeTab === "fijos" && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {state.fixedExpenses.map((f) => {
              const pct = Math.min(100, Math.round((f.reserved / Math.max(1, f.monthlyAmount)) * 100));
              return (
                <section key={f.id} className="data-surface flex flex-col justify-between rounded-3xl p-5">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[11px] font-medium text-sky-300">{f.category}</span>
                        <h3 className="text-base font-semibold text-white">{f.name}</h3>
                      </div>
                      <button
                        onClick={() => handleDeleteFixed(f.id)}
                        aria-label="Eliminar gasto fijo"
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-500/15 hover:text-rose-300"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="mt-3 flex items-baseline justify-between text-xs text-slate-400">
                      <span>
                        Apartar <strong className="tabular-nums text-white">{formatUSD(f.perQuincena)}</strong> / quincena
                      </span>
                      <span className="tabular-nums">Vence día {f.dueDay}</span>
                    </div>

                    <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          f.isPaidThisMonth || pct >= 100 ? "bg-emerald-400" : "bg-sky-400"
                        }`}
                        style={{ width: `${f.isPaidThisMonth ? 100 : pct}%` }}
                      />
                    </div>
                    <p className="tabular-nums mt-1.5 text-xs text-slate-300">
                      {formatUSD(f.reserved)} apartados de {formatUSD(f.monthlyAmount)} al mes
                    </p>
                  </div>

                  <div className="mt-4 flex gap-2">
                    <button
                      onClick={() => handleReserveSingleFixed(f)}
                      className="liquid-glass glass-interactive flex-1 rounded-xl py-2 text-xs font-semibold text-sky-100"
                    >
                      + Apartar {formatUSD(f.perQuincena)}
                    </button>
                    <button
                      onClick={() => handleToggleFixedPaid(f)}
                      className={`glass-interactive flex items-center justify-center gap-1 rounded-xl px-3 py-2 text-xs font-semibold ${
                        f.isPaidThisMonth
                          ? "bg-emerald-500/25 text-emerald-200 border border-emerald-400/35"
                          : "border border-white/15 bg-slate-900/60 text-slate-200"
                      }`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {f.isPaidThisMonth ? "Pagado" : "Pagar"}
                    </button>
                  </div>
                </section>
              );
            })}
          </div>

          <section className="data-surface rounded-3xl p-5">
            <h2 className="mb-3 text-sm font-semibold text-white">Agregar gasto fijo / suscripción</h2>
            <form onSubmit={handleCreateFixed} className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <input
                type="text"
                required
                value={newFixedName}
                onChange={(e) => setNewFixedName(e.target.value)}
                placeholder="Ej: Netflix o Alquiler"
                className="rounded-xl border border-white/15 bg-slate-950/60 px-3 py-2.5 text-xs text-white outline-none focus:border-sky-400"
              />
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={newFixedMonthly}
                onChange={(e) => setNewFixedMonthly(e.target.value)}
                placeholder="Tu parte mensual (USD)"
                className="tabular-nums rounded-xl border border-white/15 bg-slate-950/60 px-3 py-2.5 text-xs text-white outline-none focus:border-sky-400"
              />
              <select
                value={newFixedCategory}
                onChange={(e) => setNewFixedCategory(e.target.value)}
                className="rounded-xl border border-white/15 bg-slate-950/75 px-3 py-2.5 text-xs text-white outline-none"
              >
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="liquid-glass-prominent glass-interactive rounded-xl px-4 py-2.5 text-xs font-semibold"
              >
                Agregar fijo
              </button>
            </form>
            <p className="mt-2 text-[11px] text-slate-400">
              Gringotts divide automáticamente tu monto mensual entre 2 para sugerirte cuánto guardar cada quincena.
            </p>
          </section>
        </div>
      )}

      {/* ===================== METAS ===================== */}
      {activeTab === "metas" && (
        <div className="space-y-5">
          <GlassSurface className="flex flex-wrap items-center justify-between gap-3 rounded-3xl p-4" highlight={false}>
            <div>
              <p className="text-xs text-slate-300">Disponible seguro para abonar (sin tocar tu colchón)</p>
              <p className="tabular-nums text-2xl font-bold text-emerald-300">
                {formatUSD(summary.safeToSave)}
              </p>
            </div>
            <button
              onClick={() => setShowCloseModal(true)}
              className="liquid-glass-prominent glass-interactive flex items-center gap-1.5 rounded-2xl px-4 py-2.5 text-xs font-semibold"
            >
              <Sparkles className="h-4 w-4" />
              Cerrar quincena
            </button>
          </GlassSurface>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {state.goals.map((g) => {
              const pct = Math.min(100, Math.round((g.savedAmount / Math.max(1, g.targetAmount)) * 100));
              const remaining = Math.max(0, g.targetAmount - g.savedAmount);
              return (
                <section key={g.id} className="data-surface rounded-3xl p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div
                        className="flex h-10 w-10 items-center justify-center rounded-2xl"
                        style={{ backgroundColor: `${g.accent}26`, color: g.accent }}
                      >
                        <Laptop className="h-5 w-5" />
                      </div>
                      <div>
                        <h3 className="text-base font-semibold text-white">{g.name}</h3>
                        <p className="tabular-nums text-xs text-slate-400">
                          Faltan {formatUSD(remaining)}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => handleDeleteGoal(g.id)}
                      aria-label="Eliminar meta"
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-500/15 hover:text-rose-300"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mt-4">
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="tabular-nums font-semibold text-white">
                        {formatUSD(g.savedAmount)} / {formatUSD(g.targetAmount)}
                      </span>
                      <span className="tabular-nums font-medium" style={{ color: g.accent }}>
                        {pct}%
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{ width: `${pct}%`, backgroundColor: g.accent }}
                      />
                    </div>
                  </div>

                  <div className="mt-4 flex gap-2">
                    <input
                      type="number"
                      step="0.01"
                      min="1"
                      value={goalInputs[g.id] || ""}
                      onChange={(e) =>
                        setGoalInputs((prev) => ({ ...prev, [g.id]: e.target.value }))
                      }
                      placeholder="Monto USD"
                      className="tabular-nums flex-1 rounded-xl border border-white/15 bg-slate-950/60 px-3 py-2 text-xs text-white outline-none focus:border-sky-400"
                    />
                    <button
                      onClick={() =>
                        handleContributeGoal(g, Number(goalInputs[g.id] || 0))
                      }
                      className="liquid-glass-prominent glass-interactive rounded-xl px-4 py-2 text-xs font-semibold"
                    >
                      Abonar
                    </button>
                  </div>
                </section>
              );
            })}
          </div>

          <section className="data-surface rounded-3xl p-5">
            <h2 className="mb-3 text-sm font-semibold text-white">Crear nueva meta</h2>
            <form onSubmit={handleCreateGoal} className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <input
                type="text"
                required
                value={newGoalName}
                onChange={(e) => setNewGoalName(e.target.value)}
                placeholder="Ej: Monitor o viaje"
                className="rounded-xl border border-white/15 bg-slate-950/60 px-3 py-2.5 text-xs text-white outline-none focus:border-sky-400"
              />
              <input
                type="number"
                step="0.01"
                min="1"
                required
                value={newGoalTarget}
                onChange={(e) => setNewGoalTarget(e.target.value)}
                placeholder="Meta objetivo (USD)"
                className="tabular-nums rounded-xl border border-white/15 bg-slate-950/60 px-3 py-2.5 text-xs text-white outline-none focus:border-sky-400"
              />
              <button
                type="submit"
                className="liquid-glass-prominent glass-interactive rounded-xl px-4 py-2.5 text-xs font-semibold"
              >
                Crear meta
              </button>
            </form>
          </section>
        </div>
      )}

      {/* ===================== AJUSTES ===================== */}
      {activeTab === "ajustes" && (
        <div className="space-y-5">
          <section className="data-surface rounded-3xl p-5 space-y-4">
            <h2 className="text-base font-semibold text-white">Configuración de quincena</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs text-slate-400">Ingreso habitual (USD)</label>
                <input
                  type="number"
                  step="1"
                  value={state.settings.defaultIncome}
                  onChange={(e) =>
                    handleSaveSettings({ defaultIncome: Number(e.target.value) || 0 })
                  }
                  className="tabular-nums w-full rounded-xl border border-white/15 bg-slate-950/60 px-3 py-2.5 text-sm font-semibold text-white outline-none focus:border-sky-400"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-400">Colchón mínimo (USD)</label>
                <input
                  type="number"
                  step="1"
                  value={state.settings.safetyCushion}
                  onChange={(e) =>
                    handleSaveSettings({ safetyCushion: Number(e.target.value) || 0 })
                  }
                  className="tabular-nums w-full rounded-xl border border-white/15 bg-slate-950/60 px-3 py-2.5 text-sm font-semibold text-white outline-none focus:border-sky-400"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-400">Nombre de tu botsito</label>
                <input
                  type="text"
                  value={state.settings.botName}
                  onChange={(e) => handleSaveSettings({ botName: e.target.value })}
                  className="w-full rounded-xl border border-white/15 bg-slate-950/60 px-3 py-2.5 text-sm text-white outline-none focus:border-sky-400"
                />
              </div>
            </div>
            <p className="text-xs text-slate-400">
              Ciclo configurado: pagos los días <strong className="text-slate-200">15 y 30</strong> de cada mes (último día en febrero) · Moneda <strong className="text-slate-200">USD ($)</strong>.
            </p>
          </section>

          <section className="data-surface flex flex-wrap items-center justify-between gap-3 rounded-3xl p-5">
            <div>
              <h3 className="text-sm font-semibold text-white">Cuenta y sincronización en la nube</h3>
              <p className="text-xs text-slate-400">
                {userEmail
                  ? `Conectado como ${userEmail}`
                  : "Ahora mismo usando almacenamiento local. Conecta tu correo y Supabase cuando quieras."}
              </p>
            </div>
            <div className="flex gap-2">
              {userEmail ? (
                <button
                  onClick={handleSignOut}
                  className="liquid-glass glass-interactive flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-rose-200"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Cerrar sesión
                </button>
              ) : (
                <button
                  onClick={() => setShowAuthModal(true)}
                  className="liquid-glass-prominent glass-interactive rounded-xl px-4 py-2 text-xs font-semibold"
                >
                  Iniciar sesión / Nube
                </button>
              )}
              {!userId && (
                <button
                  onClick={() => {
                    const fresh = createStarterState();
                    setState(fresh);
                    saveLocalState(fresh);
                    pushBot("idle", "Datos de ejemplo restaurados.", "Reiniciado");
                  }}
                  className="liquid-glass glass-interactive flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium text-slate-200"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Restaurar demo
                </button>
              )}
            </div>
          </section>
        </div>
      )}

      {/* Free-roaming FinBot across the entire screen */}
      <FinBot
        activity={botActivity}
        botName={state.settings.botName}
        stats={{
          available: summary.available,
          safetyCushion: state.settings.safetyCushion,
          safeToSave: summary.safeToSave,
          daysLeft: currentQ.daysLeft,
          fixedPerQuincena: summary.fixedPerQuincenaTotal,
          primaryGoalName: state.goals[0]?.name,
        }}
      />

      {/* Modals */}
      {showExpenseModal && (
        <AddExpenseModal
          onClose={() => setShowExpenseModal(false)}
          onSubmit={handleAddExpense}
        />
      )}
      {showIncomeModal && (
        <AddIncomeModal
          defaultIncome={state.settings.defaultIncome}
          fixedPerQuincenaTotal={summary.fixedPerQuincenaTotal}
          onClose={() => setShowIncomeModal(false)}
          onSubmit={handleAddIncome}
        />
      )}
      {showCloseModal && (
        <CloseQuincenaModal
          available={summary.available}
          safetyCushion={state.settings.safetyCushion}
          goals={state.goals}
          onClose={() => setShowCloseModal(false)}
          onConfirm={handleCloseQuincena}
        />
      )}
      {showAuthModal && (
        <AuthSheet
          userEmail={userEmail}
          onClose={() => setShowAuthModal(false)}
          onAuthenticated={handleAuthenticated}
          onSignOut={handleSignOut}
        />
      )}
    </AppShell>
  );
}
