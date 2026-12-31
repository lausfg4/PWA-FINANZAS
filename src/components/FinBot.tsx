"use client";

import React, { useEffect, useState } from "react";
import { ArrowUpRight, Layers, Target, ReceiptText, Sparkles } from "lucide-react";
import { BotActivity, BotMood } from "@/types/finance";
import { formatUSD } from "@/lib/quincena";

export interface FinBotStats {
  available: number;
  safetyCushion: number;
  safeToSave: number;
  daysLeft: number;
  fixedPerQuincena: number;
  primaryGoalName?: string;
}

interface FinBotProps {
  activity: BotActivity;
  botName?: string;
  stats?: FinBotStats;
  compact?: boolean;
}

type StationId = "cobro" | "fijos" | "metas" | "gasto";

const STATIONS: {
  id: StationId;
  label: string;
  posPct: number;
  icon: React.ComponentType<{ className?: string }>;
  accent: string;
}[] = [
  { id: "cobro", label: "Cobro", posPct: 12, icon: ArrowUpRight, accent: "#4ade80" },
  { id: "fijos", label: "Fijos", posPct: 37, icon: Layers, accent: "#38bdf8" },
  { id: "metas", label: "Metas", posPct: 63, icon: Target, accent: "#a5b4fc" },
  { id: "gasto", label: "Gastos", posPct: 88, icon: ReceiptText, accent: "#fbbf24" },
];

const MOOD_META: Record<
  BotMood,
  {
    glow: string;
    antenna: string;
    screen: string;
    anim: string;
    badgeBg: string;
    defaultStation: StationId;
  }
> = {
  idle: {
    glow: "rgba(56, 189, 248, 0.35)",
    antenna: "#38bdf8",
    screen: "#0c2238",
    anim: "animate-bot-float",
    badgeBg: "bg-sky-500/20 text-sky-200 border-sky-400/30",
    defaultStation: "fijos",
  },
  income: {
    glow: "rgba(34, 197, 94, 0.48)",
    antenna: "#4ade80",
    screen: "#0c2e20",
    anim: "animate-bot-bounce",
    badgeBg: "bg-emerald-500/20 text-emerald-200 border-emerald-400/30",
    defaultStation: "cobro",
  },
  expense: {
    glow: "rgba(245, 158, 11, 0.42)",
    antenna: "#fbbf24",
    screen: "#2b2110",
    anim: "animate-bot-wiggle",
    badgeBg: "bg-amber-500/20 text-amber-200 border-amber-400/30",
    defaultStation: "gasto",
  },
  saving: {
    glow: "rgba(129, 140, 248, 0.52)",
    antenna: "#a5b4fc",
    screen: "#1c1f42",
    anim: "animate-bot-bounce",
    badgeBg: "bg-indigo-500/25 text-indigo-100 border-indigo-400/35",
    defaultStation: "metas",
  },
  celebrate: {
    glow: "rgba(236, 72, 153, 0.48)",
    antenna: "#f472b6",
    screen: "#2b1635",
    anim: "animate-bot-bounce",
    badgeBg: "bg-pink-500/20 text-pink-100 border-pink-400/35",
    defaultStation: "metas",
  },
  caution: {
    glow: "rgba(244, 63, 94, 0.45)",
    antenna: "#fb7185",
    screen: "#331422",
    anim: "animate-bot-wiggle",
    badgeBg: "bg-rose-500/20 text-rose-200 border-rose-400/35",
    defaultStation: "gasto",
  },
};

function inferStation(activity: BotActivity): StationId {
  const badge = (activity.badge || "").toLowerCase();
  const msg = activity.message.toLowerCase();
  if (badge.includes("apartado") || badge.includes("sobre") || badge.includes("pagado") || msg.includes("sobre")) {
    return "fijos";
  }
  return (MOOD_META[activity.mood] || MOOD_META.idle).defaultStation;
}

export function FinBot({
  activity,
  botName = "FinBot",
  stats,
  compact = false,
}: FinBotProps) {
  const [station, setStation] = useState<StationId>(() => inferStation(activity));
  const [tipIndex, setTipIndex] = useState(0);
  const [tapPulse, setTapPulse] = useState(0);
  const [customMessage, setCustomMessage] = useState<string | null>(null);

  // Move FinBot smoothly whenever a new financial activity arrives
  useEffect(() => {
    setStation(inferStation(activity));
    setCustomMessage(null);
  }, [activity.timestamp, activity.mood, activity.badge, activity.message]);

  const meta = MOOD_META[activity.mood] || MOOD_META.idle;
  const activeStation = STATIONS.find((s) => s.id === station) || STATIONS[1];
  const showCoin =
    tapPulse > 0 ||
    activity.mood === "income" ||
    activity.mood === "saving" ||
    activity.mood === "expense" ||
    activity.mood === "celebrate";

  const handleTapBot = () => {
    setTapPulse((n) => n + 1);
    const nextIdx = (tipIndex + 1) % 4;
    setTipIndex(nextIdx);

    if (!stats) {
      setCustomMessage(`¡Hola! Tócame o usa las estaciones de abajo para moverme.`);
      return;
    }

    const tips = [
      stats.safeToSave > 0
        ? `Tip: puedes mandar hasta ${formatUSD(stats.safeToSave)} a ${stats.primaryGoalName || "tus metas"} sin tocar tu colchón.`
        : `Ojo: mejor no abones a metas hoy para proteger tu colchón de ${formatUSD(stats.safetyCushion)}.`,
      `Te quedan ${stats.daysLeft} días de quincena. Si divides tu disponible, son ${formatUSD(
        stats.daysLeft > 0 ? Math.max(0, stats.available) / stats.daysLeft : Math.max(0, stats.available)
      )} por día.`,
      `Tus apartados fijos suman ${formatUSD(stats.fixedPerQuincena)} por quincena (ya listos para que no duela fin de mes).`,
      `¿Hiciste un gasto pequeño hoy? Anótalo en Gastos y yo muevo la moneda por ti.`,
    ];
    setCustomMessage(tips[nextIdx]);
  };

  const handleSelectStation = (id: StationId, label: string) => {
    setStation(id);
    setTapPulse((n) => n + 1);
    const notes: Record<StationId, string> = {
      cobro: `En ${label}: aquí recibo tu quincena y reparto tus sobres.`,
      fijos: `En ${label}: aquí guardo lo del alquiler y tus suscripciones.`,
      metas: `En ${label}: aquí acumulo monedas para ${stats?.primaryGoalName || "tus metas"}.`,
      gasto: `En ${label}: aquí vigilo que no te pases del colchón mínimo.`,
    };
    setCustomMessage(notes[id]);
  };

  const displayMsg = customMessage || activity.message;

  const mascotSvg = (
    <svg
      key={`${activity.mood}-${activity.timestamp}-${tapPulse}`}
      viewBox="0 0 120 120"
      className={`relative z-10 h-full w-full drop-shadow-[0_10px_18px_rgba(2,6,23,0.6)] ${
        tapPulse > 0 ? "animate-bot-bounce" : meta.anim
      }`}
      fill="none"
    >
      <defs>
        <linearGradient id="botBody" x1="20" y1="24" x2="100" y2="104" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#e2e8f0" stopOpacity="0.95" />
          <stop offset="50%" stopColor="#94a3b8" stopOpacity="0.88" />
          <stop offset="100%" stopColor="#475569" stopOpacity="0.92" />
        </linearGradient>
        <linearGradient id="botShine" x1="30" y1="28" x2="72" y2="66" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.6" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Antenna */}
      <rect x="57" y="13" width="6" height="15" rx="3" fill="#cbd5e1" />
      <circle cx="60" cy="12" r="6.5" fill={activeStation.accent} />
      <circle cx="58" cy="10" r="2" fill="#ffffff" fillOpacity="0.7" />

      {/* Side hands */}
      <ellipse
        cx="15"
        cy={activity.mood === "saving" || activity.mood === "celebrate" || tapPulse > 0 ? "56" : "68"}
        rx="7"
        ry="11"
        fill="#cbd5e1"
        className="transition-all duration-300"
      />
      <ellipse
        cx="105"
        cy={activity.mood === "income" || activity.mood === "celebrate" || tapPulse > 0 ? "54" : "68"}
        rx="7"
        ry="11"
        fill="#cbd5e1"
        className="transition-all duration-300"
      />

      {/* Head/Body */}
      <rect
        x="22"
        y="26"
        width="76"
        height="68"
        rx="28"
        fill="url(#botBody)"
        stroke="#ffffff"
        strokeOpacity="0.65"
        strokeWidth="2.5"
      />
      <rect x="26" y="30" width="68" height="30" rx="18" fill="url(#botShine)" />

      {/* Visor */}
      <rect
        x="32"
        y="42"
        width="56"
        height="36"
        rx="14"
        fill={meta.screen}
        stroke={activeStation.accent}
        strokeOpacity="0.45"
        strokeWidth="1.5"
      />

      {/* Eyes */}
      {activity.mood === "celebrate" || activity.mood === "saving" || tapPulse % 2 === 1 ? (
        <>
          <path d="M43 60c2.5-5 7.5-5 10 0" stroke="#7dd3fc" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M67 60c2.5-5 7.5-5 10 0" stroke="#7dd3fc" strokeWidth="3.5" strokeLinecap="round" />
        </>
      ) : activity.mood === "caution" ? (
        <>
          <circle cx="48" cy="58" r="4.8" fill="#fda4af" />
          <circle cx="72" cy="58" r="4.8" fill="#fda4af" />
        </>
      ) : (
        <g className="animate-bot-blink">
          <ellipse cx="48" cy="58" rx="4.8" ry="5.6" fill="#7dd3fc" />
          <ellipse cx="72" cy="58" rx="4.8" ry="5.6" fill="#7dd3fc" />
          <circle cx="46.5" cy="56" r="1.8" fill="#ffffff" />
          <circle cx="70.5" cy="56" r="1.8" fill="#ffffff" />
        </g>
      )}

      {/* Mouth */}
      {activity.mood === "caution" ? (
        <path d="M53 70c4-3 10-3 14 0" stroke="#fda4af" strokeWidth="2.8" strokeLinecap="round" />
      ) : activity.mood === "expense" ? (
        <circle cx="60" cy="69" r="3.5" fill="#fcd34d" />
      ) : (
        <path
          d="M51 67c4.5 5 13.5 5 18 0"
          stroke={activity.mood === "income" ? "#4ade80" : "#bae6fd"}
          strokeWidth="2.8"
          strokeLinecap="round"
        />
      )}

      {/* Cheeks */}
      <ellipse cx="41" cy="66" rx="3.8" ry="2" fill="#f472b6" fillOpacity="0.35" />
      <ellipse cx="79" cy="66" rx="3.8" ry="2" fill="#f472b6" fillOpacity="0.35" />

      {/* Shadow */}
      <ellipse cx="60" cy="108" rx="22" ry="4.5" fill="#020617" fillOpacity="0.55" />
    </svg>
  );

  if (compact) {
    return (
      <div className="relative h-14 w-14 shrink-0">
        <div
          className="absolute inset-2 rounded-full blur-lg"
          style={{ background: meta.glow }}
        />
        {mascotSvg}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Speech header */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="mb-1 flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold tracking-wide text-slate-200">{botName}</span>
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium ${meta.badgeBg}`}
            >
              <Sparkles className="h-2.5 w-2.5" />
              {activity.badge || activeStation.label}
            </span>
          </div>
          <p className="text-sm leading-snug text-slate-100/95">{displayMsg}</p>
        </div>
        <button
          type="button"
          onClick={handleTapBot}
          className="liquid-glass glass-interactive shrink-0 rounded-full px-2.5 py-1 text-[10px] font-medium text-sky-200"
        >
          Pedir tip
        </button>
      </div>

      {/* Interactive moving track */}
      <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-slate-950/55 px-2 pb-2.5 pt-16">
        {/* Track rail line */}
        <div
          className="pointer-events-none absolute left-[10%] right-[10%] bottom-[38px] h-[2px] rounded-full bg-gradient-to-r from-emerald-400/35 via-sky-400/45 to-amber-400/35"
          aria-hidden="true"
        />

        {/* Gliding FinBot */}
        <button
          type="button"
          onClick={handleTapBot}
          aria-label={`Tocar a ${botName}`}
          className="absolute top-1.5 z-20 h-16 w-16 -translate-x-1/2 cursor-pointer transition-[left] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] focus:outline-none"
          style={{ left: `${activeStation.posPct}%` }}
        >
          <div className={activity.mood === "idle" && tapPulse === 0 ? "animate-bot-patrol h-full w-full" : "h-full w-full"}>
            <div
              className="absolute inset-1.5 rounded-full blur-xl transition-colors duration-500"
              style={{ background: meta.glow }}
            />
            {showCoin && (
              <div
                key={`${activity.timestamp}-${tapPulse}`}
                className="animate-bot-coin pointer-events-none absolute -top-1 right-0 z-30 flex h-5 w-5 items-center justify-center rounded-full border border-white/60 bg-amber-400 text-[10px] font-bold text-slate-950 shadow-lg"
              >
                $
              </div>
            )}
            {mascotSvg}
          </div>
        </button>

        {/* Stations */}
        <div className="relative z-10 grid grid-cols-4 gap-1">
          {STATIONS.map((s) => {
            const Icon = s.icon;
            const active = station === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => handleSelectStation(s.id, s.label)}
                className={`flex flex-col items-center gap-0.5 rounded-xl py-1.5 text-[10px] font-medium transition ${
                  active
                    ? "bg-white/12 text-white shadow-inner"
                    : "text-slate-400 hover:bg-white/5 hover:text-slate-200"
                }`}
              >
                <span
                  className="flex h-5 w-5 items-center justify-center rounded-full border border-white/10 transition-transform"
                  style={{
                    backgroundColor: active ? `${s.accent}33` : "rgba(15,23,42,0.7)",
                    color: active ? s.accent : "#94a3b8",
                    transform: active ? "scale(1.1)" : "scale(1)",
                  }}
                >
                  <Icon className="h-3 w-3" />
                </span>
                <span>{s.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
