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
  { glow: string; spark: string; screen: string; anim: string; target: string }
> = {
  idle: {
    glow: "rgba(250, 204, 21, 0.38)",
    spark: "#facc15",
    screen: "#1e1b2e",
    anim: "animate-bot-float",
    target: "kpi",
  },
  income: {
    glow: "rgba(34, 197, 94, 0.5)",
    spark: "#4ade80",
    screen: "#0c2e20",
    anim: "animate-bot-bounce",
    target: "kpi",
  },
  expense: {
    glow: "rgba(245, 158, 11, 0.48)",
    spark: "#fbbf24",
    screen: "#2b2110",
    anim: "animate-bot-wiggle",
    target: "chart",
  },
  saving: {
    glow: "rgba(168, 85, 247, 0.52)",
    spark: "#c084fc",
    screen: "#231438",
    anim: "animate-bot-bounce",
    target: "metas",
  },
  celebrate: {
    glow: "rgba(250, 204, 21, 0.6)",
    spark: "#fde047",
    screen: "#2b1c12",
    anim: "animate-bot-bounce",
    target: "metas",
  },
  caution: {
    glow: "rgba(244, 63, 94, 0.52)",
    spark: "#fb7185",
    screen: "#331422",
    anim: "animate-bot-wiggle",
    target: "kpi",
  },
};

const BOT_SIZE = 82;

function clamp(val: number, min: number, max: number) {
  return Math.max(min, Math.min(max, val));
}

function getSafeTargetPos(selector?: string): { x: number; y: number } {
  const vw = typeof window !== "undefined" ? window.innerWidth : 1024;
  const vh = typeof window !== "undefined" ? window.innerHeight : 768;
  const padX = 16;
  const minY = 72;
  const maxY = Math.max(minY, vh - BOT_SIZE - 108);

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

  const spots = [
    { x: vw - BOT_SIZE - 24, y: Math.min(maxY, 116) },
    { x: vw - BOT_SIZE - 24, y: Math.max(minY, maxY - 120) },
    { x: Math.max(padX, vw * 0.68), y: Math.max(minY, maxY - 40) },
    { x: Math.max(padX, 24), y: Math.max(minY, maxY - 24) },
  ];
  return spots[Math.floor(Math.random() * spots.length)];
}

export function FinBot({ activity, botName = "FinBot", stats }: FinBotProps) {
  const [pos, setPos] = useState<{ x: number; y: number }>({ x: -120, y: 120 });
  const [viewport, setViewport] = useState<{ w: number; h: number }>({ w: 1024, h: 768 });
  const [ready, setReady] = useState(false);
  const [bubbleOpen, setBubbleOpen] = useState(false);
  const [bubbleText, setBubbleText] = useState(activity.message);
  const [tapPulse, setTapPulse] = useState(0);
  const [tipIndex, setTipIndex] = useState(0);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const meta = MOOD_META[activity.mood] || MOOD_META.idle;

  const scheduleHideBubble = useCallback((ms = 5000) => {
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    hideTimerRef.current = setTimeout(() => setBubbleOpen(false), ms);
  }, []);

  useEffect(() => {
    const syncViewport = () =>
      setViewport({ w: window.innerWidth, h: window.innerHeight });
    syncViewport();
    setPos(getSafeTargetPos("kpi"));
    setReady(true);
    window.addEventListener("resize", syncViewport);
    return () => {
      window.removeEventListener("resize", syncViewport);
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    };
  }, []);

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
    scheduleHideBubble(5200);
  }, [activity.timestamp, activity.message, activity.badge, meta.target, ready, scheduleHideBubble]);

  useEffect(() => {
    if (!ready) return;
    const interval = setInterval(() => {
      setPos(getSafeTargetPos());
    }, 9000);
    return () => clearInterval(interval);
  }, [ready]);

  useEffect(() => {
    if (!ready) return;
    setPos((prev) => ({
      x: clamp(prev.x, 12, Math.max(12, viewport.w - BOT_SIZE - 12)),
      y: clamp(prev.y, 70, Math.max(70, viewport.h - BOT_SIZE - 108)),
    }));
  }, [viewport, ready]);

  const handleTapBot = () => {
    setTapPulse((n) => n + 1);
    const nextIdx = (tipIndex + 1) % 4;
    setTipIndex(nextIdx);

    if (stats) {
      const tips = [
        stats.safeToSave > 0
          ? `¡Lumos! Puedes mandar hasta ${formatUSD(stats.safeToSave)} a ${stats.primaryGoalName || "tus metas"} sin tocar tu colchón.`
          : `¡Protege tu bóveda! Mantén tu colchón de ${formatUSD(stats.safetyCushion)} antes de abonar a metas.`,
        `Faltan ${stats.daysLeft} días de quincena: aprox. ${formatUSD(
          stats.daysLeft > 0 ? Math.max(0, stats.available) / stats.daysLeft : Math.max(0, stats.available)
        )} por día.`,
        `Tus apartados fijos suman ${formatUSD(stats.fixedPerQuincena)} por quincena. ¡Travesura financiera controlada!`,
        `Aquí ando vigilando tu bóveda de Gringotts.`,
      ];
      setBubbleText(tips[nextIdx]);
    } else {
      setBubbleText(activity.message);
    }

    setBubbleOpen(true);
    scheduleHideBubble(5200);
    setTimeout(() => setPos(getSafeTargetPos()), 900);
  };

  if (!ready) return null;

  // Compute viewport-clamped speech bubble coordinates so it NEVER clips off-screen
  const bubbleWidth = Math.min(240, viewport.w - 28);
  const botCenterX = pos.x + BOT_SIZE / 2;
  const placeBelow = pos.y < 140;
  const bubbleLeft = clamp(
    pos.x > viewport.w * 0.5 ? pos.x - bubbleWidth + BOT_SIZE : pos.x,
    14,
    Math.max(14, viewport.w - bubbleWidth - 14)
  );
  const bubbleTop = placeBelow
    ? Math.min(viewport.h - 170, pos.y + BOT_SIZE + 8)
    : Math.max(14, pos.y - 82);

  const showMagic =
    tapPulse > 0 ||
    activity.mood === "income" ||
    activity.mood === "saving" ||
    activity.mood === "expense" ||
    activity.mood === "celebrate";

  return (
    <>
      {/* Clamped floating Liquid Glass speech bubble (never clips left/right!) */}
      {bubbleOpen && (
        <div
          className="liquid-glass pointer-events-auto fixed z-50 cursor-pointer rounded-2xl px-3.5 py-2.5 text-xs leading-snug text-white shadow-2xl transition-all duration-300"
          style={{
            left: bubbleLeft,
            top: bubbleTop,
            width: bubbleWidth,
          }}
          onClick={() => setBubbleOpen(false)}
          role="status"
        >
          <p className="mb-0.5 flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-amber-300">
            ⚡ {botName}
          </p>
          <p className="text-slate-100">{bubbleText}</p>
        </div>
      )}

      {/* Free-roaming Harry Potter FinBot */}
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

          {/* Golden Snitch / Coin sparkle */}
          {showMagic && (
            <div
              key={`${activity.timestamp}-${tapPulse}`}
              className="animate-bot-coin pointer-events-none absolute -top-1 right-0 z-30 flex h-5 w-5 items-center justify-center rounded-full border border-white/70 bg-amber-300 text-[10px] font-bold text-slate-950 shadow-[0_0_12px_rgba(250,204,21,0.9)]"
            >
              ⚡
            </div>
          )}

          <svg
            key={`${activity.mood}-${activity.timestamp}-${tapPulse}`}
            viewBox="0 0 128 132"
            className={`relative z-10 h-full w-full drop-shadow-[0_12px_20px_rgba(2,6,23,0.75)] ${
              tapPulse > 0 ? "animate-bot-bounce" : meta.anim
            }`}
            fill="none"
          >
            <defs>
              <linearGradient id="hpBody" x1="22" y1="34" x2="106" y2="112" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#f1f5f9" stopOpacity="0.96" />
                <stop offset="55%" stopColor="#94a3b8" stopOpacity="0.9" />
                <stop offset="100%" stopColor="#475569" stopOpacity="0.94" />
              </linearGradient>
              <linearGradient id="hpHat" x1="34" y1="4" x2="94" y2="42" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#312e81" />
                <stop offset="60%" stopColor="#1e1b4b" />
                <stop offset="100%" stopColor="#0f172a" />
              </linearGradient>
              <linearGradient id="hpShine" x1="32" y1="38" x2="78" y2="74" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.62" />
                <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
              </linearGradient>
            </defs>

            {/* Wizard wand on right side */}
            <g transform="rotate(-18 112 72)">
              <rect x="108" y="42" width="5" height="40" rx="2.5" fill="#78350f" stroke="#451a03" strokeWidth="1" />
              <circle cx="110.5" cy="40" r="4.5" fill={meta.spark} />
              <circle cx="110.5" cy="40" r="8" fill={meta.spark} fillOpacity="0.28" />
            </g>

            {/* Little floating hands */}
            <ellipse
              cx="18"
              cy={activity.mood === "saving" || activity.mood === "celebrate" || tapPulse > 0 ? "68" : "78"}
              rx="7"
              ry="10.5"
              fill="#cbd5e1"
            />
            <ellipse
              cx="109"
              cy={activity.mood === "income" || activity.mood === "celebrate" || tapPulse > 0 ? "64" : "74"}
              rx="7"
              ry="10.5"
              fill="#cbd5e1"
            />

            {/* Main head/body */}
            <rect
              x="26"
              y="36"
              width="76"
              height="68"
              rx="28"
              fill="url(#hpBody)"
              stroke="#ffffff"
              strokeOpacity="0.7"
              strokeWidth="2.4"
            />
            <rect x="30" y="40" width="68" height="28" rx="16" fill="url(#hpShine)" />

            {/* Wizard Hat */}
            <path
              d="M28 42 L64 4 L98 42 Z"
              fill="url(#hpHat)"
              stroke="#facc15"
              strokeOpacity="0.55"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            {/* Hat band */}
            <path d="M36 37 Q64 42 91 37" stroke="#facc15" strokeWidth="4" strokeLinecap="round" />
            {/* Hat brim */}
            <ellipse cx="64" cy="41" rx="44" ry="8.5" fill="#1e1b4b" stroke="#facc15" strokeOpacity="0.55" strokeWidth="1.5" />
            {/* Tiny star tip */}
            <circle cx="64" cy="5" r="3.5" fill="#fde047" />

            {/* Visor screen */}
            <rect
              x="36"
              y="52"
              width="56"
              height="36"
              rx="14"
              fill={meta.screen}
              stroke="#facc15"
              strokeOpacity="0.35"
              strokeWidth="1.4"
            />

            {/* Harry Potter lightning scar */}
            <path
              d="M65 44 L61 50 L65 50 L61 56"
              stroke="#fde047"
              strokeWidth="2.3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Eyes */}
            {activity.mood === "celebrate" || activity.mood === "saving" || tapPulse % 2 === 1 ? (
              <>
                <path d="M46 70c2.5-5 7.5-5 10 0" stroke="#fde047" strokeWidth="3.2" strokeLinecap="round" />
                <path d="M72 70c2.5-5 7.5-5 10 0" stroke="#fde047" strokeWidth="3.2" strokeLinecap="round" />
              </>
            ) : activity.mood === "caution" ? (
              <>
                <circle cx="51" cy="69" r="4.6" fill="#fda4af" />
                <circle cx="77" cy="69" r="4.6" fill="#fda4af" />
              </>
            ) : (
              <g className="animate-bot-blink">
                <ellipse cx="51" cy="69" rx="4.4" ry="5.2" fill="#7dd3fc" />
                <ellipse cx="77" cy="69" rx="4.4" ry="5.2" fill="#7dd3fc" />
                <circle cx="49.5" cy="67.2" r="1.6" fill="#ffffff" />
                <circle cx="75.5" cy="67.2" r="1.6" fill="#ffffff" />
              </g>
            )}

            {/* Round Harry Potter glasses */}
            <circle cx="51" cy="69" r="10.2" stroke="#facc15" strokeWidth="2.4" fill="none" />
            <circle cx="77" cy="69" r="10.2" stroke="#facc15" strokeWidth="2.4" fill="none" />
            <path d="M61.2 69 H66.8" stroke="#facc15" strokeWidth="2.4" strokeLinecap="round" />

            {/* Mouth */}
            {activity.mood === "caution" ? (
              <path d="M57 82c4-3 10-3 14 0" stroke="#fda4af" strokeWidth="2.6" strokeLinecap="round" />
            ) : activity.mood === "expense" ? (
              <circle cx="64" cy="81" r="3" fill="#fcd34d" />
            ) : (
              <path
                d="M56 79.5c4 4.2 12 4.2 16 0"
                stroke={activity.mood === "income" ? "#4ade80" : "#fde68a"}
                strokeWidth="2.6"
                strokeLinecap="round"
              />
            )}

            {/* Gryffindor scarf (crimson & gold stripes) */}
            <g>
              <path
                d="M31 94 Q64 106 97 94 L94 105 Q64 116 34 105 Z"
                fill="#b91c1c"
                stroke="#7f1d1d"
                strokeWidth="1.2"
              />
              {/* Gold stripes */}
              <path d="M44 97 L42 107" stroke="#facc15" strokeWidth="3.5" strokeLinecap="round" />
              <path d="M64 100 L64 111" stroke="#facc15" strokeWidth="3.5" strokeLinecap="round" />
              <path d="M84 97 L86 107" stroke="#facc15" strokeWidth="3.5" strokeLinecap="round" />
              {/* Hanging scarf tail */}
              <path d="M74 103 L79 121 L88 119 L84 101 Z" fill="#b91c1c" stroke="#7f1d1d" strokeWidth="1" />
              <path d="M76 111 L85 109" stroke="#facc15" strokeWidth="3" />
              <path d="M78 117 L87 115" stroke="#facc15" strokeWidth="2.5" />
            </g>

            {/* Hover shadow */}
            <ellipse cx="64" cy="126" rx="22" ry="4" fill="#020617" fillOpacity="0.52" />
          </svg>
        </button>
      </div>
    </>
  );
}
