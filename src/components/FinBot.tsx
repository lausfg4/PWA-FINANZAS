"use client";

import React from "react";
import { BotActivity, BotMood } from "@/types/finance";

interface FinBotProps {
  activity: BotActivity;
  botName?: string;
  compact?: boolean;
}

const MOOD_META: Record<
  BotMood,
  {
    glow: string;
    antenna: string;
    screen: string;
    anim: string;
    badgeBg: string;
  }
> = {
  idle: {
    glow: "rgba(56, 189, 248, 0.35)",
    antenna: "#38bdf8",
    screen: "#0c2238",
    anim: "animate-bot-float",
    badgeBg: "bg-sky-500/20 text-sky-200 border-sky-400/30",
  },
  income: {
    glow: "rgba(34, 197, 94, 0.45)",
    antenna: "#4ade80",
    screen: "#0c2e20",
    anim: "animate-bot-bounce",
    badgeBg: "bg-emerald-500/20 text-emerald-200 border-emerald-400/30",
  },
  expense: {
    glow: "rgba(245, 158, 11, 0.4)",
    antenna: "#fbbf24",
    screen: "#2b2110",
    anim: "animate-bot-wiggle",
    badgeBg: "bg-amber-500/20 text-amber-200 border-amber-400/30",
  },
  saving: {
    glow: "rgba(129, 140, 248, 0.5)",
    antenna: "#a5b4fc",
    screen: "#1c1f42",
    anim: "animate-bot-bounce",
    badgeBg: "bg-indigo-500/25 text-indigo-100 border-indigo-400/35",
  },
  celebrate: {
    glow: "rgba(236, 72, 153, 0.48)",
    antenna: "#f472b6",
    screen: "#2b1635",
    anim: "animate-bot-bounce",
    badgeBg: "bg-pink-500/20 text-pink-100 border-pink-400/35",
  },
  caution: {
    glow: "rgba(244, 63, 94, 0.42)",
    antenna: "#fb7185",
    screen: "#331422",
    anim: "animate-bot-wiggle",
    badgeBg: "bg-rose-500/20 text-rose-200 border-rose-400/35",
  },
};

export function FinBot({ activity, botName = "FinBot", compact = false }: FinBotProps) {
  const meta = MOOD_META[activity.mood] || MOOD_META.idle;
  const showCoin =
    activity.mood === "income" ||
    activity.mood === "saving" ||
    activity.mood === "expense" ||
    activity.mood === "celebrate";

  return (
    <div className="flex items-center gap-3.5">
      <div
        className={`relative shrink-0 ${compact ? "h-16 w-16" : "h-20 w-20 sm:h-24 sm:w-24"}`}
        aria-label={`${botName} está en modo ${activity.mood}`}
      >
        {/* Ambient halo */}
        <div
          className="absolute inset-2 rounded-full blur-xl transition-colors duration-500"
          style={{ background: meta.glow }}
        />

        {/* Animated floating coin / envelope badge when user moves money */}
        {showCoin && (
          <div
            key={activity.timestamp}
            className="animate-bot-coin pointer-events-none absolute -top-1 right-0 z-20 flex h-6 w-6 items-center justify-center rounded-full border border-white/50 bg-amber-400 text-[11px] font-bold text-slate-950 shadow-lg"
          >
            $
          </div>
        )}

        {/* SVG Mascot */}
        <svg
          key={`${activity.mood}-${activity.timestamp}`}
          viewBox="0 0 120 120"
          className={`relative z-10 h-full w-full drop-shadow-[0_10px_18px_rgba(2,6,23,0.6)] ${meta.anim}`}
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
          <circle cx="60" cy="12" r="6.5" fill={meta.antenna} />
          <circle cx="58" cy="10" r="2" fill="#ffffff" fillOpacity="0.7" />

          {/* Little floating side hands */}
          <ellipse
            cx="15"
            cy={activity.mood === "saving" || activity.mood === "celebrate" ? "58" : "68"}
            rx="7"
            ry="11"
            fill="#cbd5e1"
            className="transition-all duration-300"
          />
          <ellipse
            cx="105"
            cy={activity.mood === "income" || activity.mood === "celebrate" ? "56" : "68"}
            rx="7"
            ry="11"
            fill="#cbd5e1"
            className="transition-all duration-300"
          />

          {/* Main head/body */}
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

          {/* Face visor screen */}
          <rect
            x="32"
            y="42"
            width="56"
            height="36"
            rx="14"
            fill={meta.screen}
            stroke="#38bdf8"
            strokeOpacity="0.35"
            strokeWidth="1.5"
          />

          {/* Eyes */}
          {activity.mood === "celebrate" || activity.mood === "saving" ? (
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

          {/* Subtle blush cheeks */}
          <ellipse cx="41" cy="66" rx="3.8" ry="2" fill="#f472b6" fillOpacity="0.35" />
          <ellipse cx="79" cy="66" rx="3.8" ry="2" fill="#f472b6" fillOpacity="0.35" />

          {/* Hover shadow base */}
          <ellipse cx="60" cy="108" rx="22" ry="4.5" fill="#020617" fillOpacity="0.55" />
        </svg>
      </div>

      {/* Speech bubble */}
      {!compact && (
        <div className="min-w-0 flex-1">
          <div className="mb-1 flex items-center gap-2">
            <span className="text-xs font-semibold tracking-wide text-slate-300">{botName}</span>
            {activity.badge && (
              <span
                className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-medium ${meta.badgeBg}`}
              >
                {activity.badge}
              </span>
            )}
          </div>
          <p className="text-sm leading-snug text-slate-100/95">{activity.message}</p>
        </div>
      )}
    </div>
  );
}
