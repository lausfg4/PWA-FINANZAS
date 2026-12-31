"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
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
}

const MOOD_META: Record<
  BotMood,
  { glow: string; antenna: string; screen: string; anim: string; target: string }
> = {
  idle: {
    glow: "rgba(56, 189, 248, 0.42)",
    antenna: "#38bdf8",
    screen: "#0c2238",
    anim: "animate-bot-float",
    target: "kpi",
  },
  income: {
    glow: "rgba(34, 197, 94, 0.55)",
    antenna: "#4ade80",
    screen: "#0c2e20",
    anim: "animate-bot-bounce",
    target: "kpi",
  },
  expense: {
    glow: "rgba(245, 158, 11, 0.5)",
    antenna: "#fbbf24",
    screen: "#2b2110",
    anim: "animate-bot-wiggle",
    target: "chart",
  },
  saving: {
    glow: "rgba(129, 140, 248, 0.55)",
    antenna: "#a5b4fc",
    screen: "#1c1f42",
    anim: "animate-bot-bounce",
    target: "metas",
  },
  celebrate: {
    glow: "rgba(236, 72, 153, 0.52)",
    antenna: "#f472b6",
    screen: "#2b1635",
    anim: "animate-bot-bounce",
    target: "metas",
  },
  caution: {
    glow: "rgba(244, 63, 94, 0.5)",
    antenna: "#fb7185",
    screen: "#331422",
    anim: "animate-bot-wiggle",
    target: "kpi",
  },
};

const BOT_SIZE = 74;

function clamp(val: number, min: number, max: number) {
  return Math.max(min, Math.min(max, val));
}

function getSafeTargetPos(selector?: string): { x: number; y: number } {
  const vw = typeof window !== "undefined" ? window.innerWidth : 1024;
  const vh = typeof window !== "undefined" ? window.innerHeight : 768;
  const padX = 16;
  const minY = 72;
  const maxY = Math.max(minY, vh - BOT_SIZE - 104); // stay clear of bottom mobile tab bar

  if (selector && typeof document !== "undefined") {
    const el = document.querySelector(`[data-bot-target="${selector}"]`);
    if (el) {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const targetX = clamp(rect.right - BOT_SIZE - 12, padX, vw - BOT_SIZE - padX);
        const targetY = clamp(rect.top + 8, minY, maxY);
        return { x: targetX, y: targetY };
      }
    }
  }

  // Random gentle roam spot around the viewport edges/corners
  const spots = [
    { x: vw - BOT_SIZE - 24, y: Math.min(maxY, 110) },
    { x: vw - BOT_SIZE - 24, y: Math.max(minY, maxY - 120) },
    { x: Math.max(padX, vw * 0.72), y: Math.max(minY, maxY - 40) },
    { x: Math.max(padX, 24), y: Math.max(minY, maxY - 24) },
  ];
  return spots[Math.floor(Math.random() * spots.length)];
}

export function FinBot({ activity, botName = "FinBot", stats }: FinBotProps) {
  const [pos, setPos] = useState<{ x: number; y: number }>({ x: -120, y: 120 });
  const [ready, setReady] = useState(false);
  const [bubbleOpen, setBubbleOpen] = useState(false);
  const [bubbleText, setBubbleText] = useState(activity.message);
  const [tapPulse, setTapPulse] = useState(0);
  const [tipIndex, setTipIndex] = useState(0);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const meta = MOOD_META[activity.mood] || MOOD_META.idle;

  const scheduleHideBubble = useCallback((ms = 4500) => {
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    hideTimerRef.current = setTimeout(() => setBubbleOpen(false), ms);
  }, []);

  // Place FinBot smoothly on mount
  useEffect(() => {
    const start = getSafeTargetPos("kpi");
    setPos(start);
    setReady(true);
    return () => {
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    };
  }, []);

  // Fly FinBot to the real card on screen whenever an activity happens
  useEffect(() => {
    if (!ready || activity.timestamp === 0) return;

    const badge = (activity.badge || "").toLowerCase();
    const target =
      badge.includes("apartado") || badge.includes("sobre") || badge.includes("pagado")
        ? "fijos"
        : meta.target;

    setPos(getSafeTargetPos(target));
    setBubbleText(activity.message);
    setBubbleOpen(true);
    scheduleHideBubble(5000);
  }, [activity.timestamp, activity.message, activity.badge, meta.target, ready, scheduleHideBubble]);

  // Free-roaming gentle drift across the whole screen when idle
  useEffect(() => {
    if (!ready) return;
    const interval = setInterval(() => {
      setPos(getSafeTargetPos());
    }, 9000);
    return () => clearInterval(interval);
  }, [ready]);

  // Keep inside viewport on resize
  useEffect(() => {
    const onResize = () => {
      setPos((prev) => ({
        x: clamp(prev.x, 12, Math.max(12, window.innerWidth - BOT_SIZE - 12)),
        y: clamp(prev.y, 70, Math.max(70, window.innerHeight - BOT_SIZE - 104)),
      }));
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const handleTapBot = () => {
    setTapPulse((n) => n + 1);
    const nextIdx = (tipIndex + 1) % 4;
    setTipIndex(nextIdx);

    if (stats) {
      const tips = [
        stats.safeToSave > 0
          ? `Puedes mandar hasta ${formatUSD(stats.safeToSave)} a ${stats.primaryGoalName || "tus metas"} sin tocar tu colchón.`
          : `Cuida tu colchón de ${formatUSD(stats.safetyCushion)} antes de abonar a metas.`,
        `Faltan ${stats.daysLeft} días de quincena: aprox. ${formatUSD(
          stats.daysLeft > 0 ? Math.max(0, stats.available) / stats.daysLeft : Math.max(0, stats.available)
        )} por día.`,
        `Tus fijos suman ${formatUSD(stats.fixedPerQuincena)} por quincena.`,
        `¡Aquí ando vigilando tu quincena!`,
      ];
      setBubbleText(tips[nextIdx]);
    } else {
      setBubbleText(activity.message);
    }

    setBubbleOpen(true);
    scheduleHideBubble(5000);
    // Hop to another fun spot after a tiny moment
    setTimeout(() => setPos(getSafeTargetPos()), 900);
  };

  if (!ready) return null;

  const vw = typeof window !== "undefined" ? window.innerWidth : 1024;
  const bubbleOnLeft = pos.x > vw * 0.45;
  const showCoin =
    tapPulse > 0 ||
    activity.mood === "income" ||
    activity.mood === "saving" ||
    activity.mood === "expense" ||
    activity.mood === "celebrate";

  return (
    <div
      className="pointer-events-none fixed z-40 transition-transform duration-[1400ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
      style={{
        left: 0,
        top: 0,
        transform: `translate3d(${pos.x}px, ${pos.y}px, 0)`,
        width: BOT_SIZE,
        height: BOT_SIZE,
      }}
    >
      {/* Floating Liquid Glass Speech Bubble (only visible briefly when talking or tapped) */}
      {bubbleOpen && (
        <div
          className={`liquid-glass pointer-events-auto absolute top-1/2 w-56 -translate-y-1/2 rounded-2xl px-3.5 py-2.5 text-xs leading-snug text-white shadow-2xl transition-all duration-300 ${
            bubbleOnLeft ? "right-[calc(100%+10px)]" : "left-[calc(100%+10px)]"
          }`}
          onClick={() => setBubbleOpen(false)}
          role="status"
        >
          <p className="mb-0.5 text-[10px] font-semibold uppercase tracking-wide text-sky-300">
            {botName}
          </p>
          <p className="text-slate-100">{bubbleText}</p>
        </div>
      )}

      {/* Roaming FinBot */}
      <button
        type="button"
        onClick={handleTapBot}
        aria-label={`Tocar a ${botName}`}
        className="pointer-events-auto relative h-full w-full cursor-pointer focus:outline-none"
      >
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

        <svg
          key={`${activity.mood}-${activity.timestamp}-${tapPulse}`}
          viewBox="0 0 120 120"
          className={`relative z-10 h-full w-full drop-shadow-[0_12px_20px_rgba(2,6,23,0.72)] ${
            tapPulse > 0 ? "animate-bot-bounce" : meta.anim
          }`}
          fill="none"
        >
          <defs>
            <linearGradient id="botBodyFree" x1="20" y1="24" x2="100" y2="104" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#e2e8f0" stopOpacity="0.96" />
              <stop offset="50%" stopColor="#94a3b8" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#475569" stopOpacity="0.94" />
            </linearGradient>
            <linearGradient id="botShineFree" x1="30" y1="28" x2="72" y2="66" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
            </linearGradient>
          </defs>

          <rect x="57" y="13" width="6" height="15" rx="3" fill="#cbd5e1" />
          <circle cx="60" cy="12" r="6.5" fill={meta.antenna} />
          <circle cx="58" cy="10" r="2" fill="#ffffff" fillOpacity="0.7" />

          <ellipse
            cx="15"
            cy={activity.mood === "saving" || activity.mood === "celebrate" || tapPulse > 0 ? "56" : "68"}
            rx="7"
            ry="11"
            fill="#cbd5e1"
          />
          <ellipse
            cx="105"
            cy={activity.mood === "income" || activity.mood === "celebrate" || tapPulse > 0 ? "54" : "68"}
            rx="7"
            ry="11"
            fill="#cbd5e1"
          />

          <rect
            x="22"
            y="26"
            width="76"
            height="68"
            rx="28"
            fill="url(#botBodyFree)"
            stroke="#ffffff"
            strokeOpacity="0.7"
            strokeWidth="2.5"
          />
          <rect x="26" y="30" width="68" height="30" rx="18" fill="url(#botShineFree)" />

          <rect
            x="32"
            y="42"
            width="56"
            height="36"
            rx="14"
            fill={meta.screen}
            stroke={meta.antenna}
            strokeOpacity="0.45"
            strokeWidth="1.5"
          />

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

          <ellipse cx="41" cy="66" rx="3.8" ry="2" fill="#f472b6" fillOpacity="0.35" />
          <ellipse cx="79" cy="66" rx="3.8" ry="2" fill="#f472b6" fillOpacity="0.35" />
          <ellipse cx="60" cy="108" rx="22" ry="4.5" fill="#020617" fillOpacity="0.55" />
        </svg>
      </button>
    </div>
  );
}
