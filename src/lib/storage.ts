import { FinanceState, FixedExpense, FinanceTransaction, SavingsGoal, UserSettings } from "@/types/finance";
import { createStarterState } from "@/lib/defaultData";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

const LOCAL_STORAGE_KEY = "quincenaflow_state_v1";

export function loadLocalState(): FinanceState {
  if (typeof window === "undefined") return createStarterState();
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) {
      const starter = createStarterState();
      window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(starter));
      return starter;
    }
    return JSON.parse(raw) as FinanceState;
  } catch {
    return createStarterState();
  }
}

export function saveLocalState(state: FinanceState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

export async function loadCloudState(
  userId: string
): Promise<{ state: FinanceState; error?: string }> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return { state: loadLocalState() };

  const [settingsRes, fixedRes, goalsRes, txRes] = await Promise.all([
    supabase.from("user_settings").select("*").eq("user_id", userId).maybeSingle(),
    supabase.from("fixed_expenses").select("*").eq("user_id", userId).order("created_at", { ascending: true }),
    supabase.from("goals").select("*").eq("user_id", userId).order("created_at", { ascending: true }),
    supabase.from("transactions").select("*").eq("user_id", userId).order("created_at", { ascending: false }),
  ]);

  const firstErr = settingsRes.error || fixedRes.error || goalsRes.error || txRes.error;
  if (firstErr) {
    console.error("Error leyendo Supabase:", firstErr);
  }

  const starter = createStarterState();

  // If user is brand new in Supabase, seed their initial configuration cleanly
  if (!settingsRes.data && (!fixedRes.data || fixedRes.data.length === 0) && (!txRes.data || txRes.data.length === 0)) {
    const s = starter.settings;
    const upsertRes = await supabase.from("user_settings").upsert(
      {
        user_id: userId,
        default_income: s.defaultIncome,
        safety_cushion: s.safetyCushion,
        pay_days: s.payDays,
        currency: s.currency,
        rollover_balance: s.rolloverBalance,
        bot_name: s.botName,
      },
      { onConflict: "user_id" }
    );
    if (upsertRes.error) {
      console.error("Error creando user_settings en Supabase:", upsertRes.error);
    }
    return {
      state: {
        settings: s,
        fixedExpenses: [],
        goals: [],
        transactions: [],
      },
      error: (upsertRes.error || firstErr)?.message,
    };
  }

  const settings: UserSettings = settingsRes.data
    ? {
        defaultIncome: Number(settingsRes.data.default_income),
        safetyCushion: Number(settingsRes.data.safety_cushion),
        payDays: (settingsRes.data.pay_days as [number, number]) || [15, 30],
        currency: settingsRes.data.currency || "USD",
        rolloverBalance: Number(settingsRes.data.rollover_balance || 0),
        botName: settingsRes.data.bot_name || "FinBot",
      }
    : starter.settings;

  const fixedExpenses: FixedExpense[] = (fixedRes.data || []).map((row) => ({
    id: row.id,
    name: row.name,
    monthlyAmount: Number(row.monthly_amount),
    perQuincena: Number(row.per_quincena),
    reserved: Number(row.reserved),
    dueDay: Number(row.due_day),
    category: row.category,
    isPaidThisMonth: Boolean(row.is_paid_this_month),
  }));

  const goals: SavingsGoal[] = (goalsRes.data || []).map((row) => ({
    id: row.id,
    name: row.name,
    targetAmount: Number(row.target_amount),
    savedAmount: Number(row.saved_amount),
    accent: row.accent,
    icon: (row.icon as SavingsGoal["icon"]) || "laptop",
  }));

  const transactions: FinanceTransaction[] = (txRes.data || []).map((row) => ({
    id: row.id,
    type: row.type,
    amount: Number(row.amount),
    category: row.category,
    description: row.description,
    date: row.date,
    quincenaKey: row.quincena_key,
    goalId: row.goal_id || undefined,
    fixedId: row.fixed_id || undefined,
    createdAt: row.created_at,
  }));

  return { state: { settings, fixedExpenses, goals, transactions }, error: firstErr?.message };
}
