export type TransactionType =
  | "income"
  | "expense"
  | "fixed_reserve"
  | "goal_contribution";

export type NavTab = "inicio" | "movimientos" | "fijos" | "metas" | "ajustes";

export type BotMood = "idle" | "income" | "expense" | "saving" | "caution" | "celebrate";

export interface UserSettings {
  defaultIncome: number;
  safetyCushion: number;
  payDays: [number, number];
  currency: string;
  rolloverBalance: number;
  botName: string;
}

export interface FixedExpense {
  id: string;
  name: string;
  monthlyAmount: number;
  perQuincena: number;
  reserved: number;
  dueDay: number;
  category: string;
  isPaidThisMonth: boolean;
}

export interface SavingsGoal {
  id: string;
  name: string;
  targetAmount: number;
  savedAmount: number;
  accent: string;
  icon: "laptop" | "shield" | "plane" | "sparkles" | "gamepad";
}

export interface FinanceTransaction {
  id: string;
  type: TransactionType;
  amount: number;
  category: string;
  description: string;
  date: string; // YYYY-MM-DD
  quincenaKey: string; // YYYY-MM-Q1 | YYYY-MM-Q2
  goalId?: string;
  fixedId?: string;
  createdAt: string;
}

export interface FinanceState {
  settings: UserSettings;
  fixedExpenses: FixedExpense[];
  goals: SavingsGoal[];
  transactions: FinanceTransaction[];
}

export interface BotActivity {
  mood: BotMood;
  message: string;
  badge?: string;
  timestamp: number;
}
