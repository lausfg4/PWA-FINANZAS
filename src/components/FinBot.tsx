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
  { glow: string; spark: string; eyes: string; anim: string; target: string }
> = {
  idle: {
    glow: "rgba(56, 189, 248, 0.45)",
    spark: "#38bdf8",
    eyes: "#38bdf8",
    anim: "animate-bot-float",
    target: "kpi",
  },
  income: {
    glow: "rgba(52, 211, 153, 0.55)",
    spark: "#34d399",
    eyes: "#34d399",
    anim: "animate-bot-bounce",
    target: "kpi",
  },
  expense: {
    glow: "rgba(251, 191, 36, 0.48)",
    spark: "#fbbf24",
    eyes: "#fbbf24",
    anim: "animate-bot-wiggle",
    target: "chart",
  },
  saving: {
    glow: "rgba(96, 165, 250, 0.6)",
    spark: "#60a5fa",
    eyes: "#7dd3fc",
    anim: "animate-bot-bounce",
    target: "metas",
  },
  celebrate: {
    glow: "rgba(250, 204, 21, 0.58)",
    spark: "#fde047",
    eyes: "#fde047",
    anim: "animate-bot-bounce",
    target: "metas",
  },
  caution: {
    glow: "rgba(251, 113, 133, 0.52)",
    spark: "#fb7185",
    eyes: "#fb7185",
    anim: "animate-bot-wiggle",
    target: "kpi",
  },
};

const BOT_SIZE = 104;

function clamp(val: number, min: number, max: number) {
  return Math.max(min, Math.min(max, val));
}

function getSafeTargetPos(selector?: string): { x: number; y: number } {
  const vw = typeof window !== "undefined" ? window.innerWidth : 1024;
  const vh = typeof window !== "undefined" ? window.innerHeight : 768;
  const padX = 12;
  const minY = 64;
  const maxY = Math.max(minY, vh - BOT_SIZE - 102);

  if (selector && typeof document !== "undefined") {
    const el = document.querySelector(`[data-bot-target="${selector}"]`);
    if (el) {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const targetX = clamp(rect.right - BOT_SIZE - 8, padX, vw - BOT_SIZE - padX);
        const targetY = clamp(rect.top + 6, minY, maxY);
        return { x: targetX, y: targetY };
      }
    }
  }

  const spots = [
    { x: vw - BOT_SIZE - 20, y: Math.min(maxY, 112) },
    { x: vw - BOT_SIZE - 20, y: Math.max(minY, maxY - 120) },
    { x: Math.max(padX, vw * 0.66), y: Math.max(minY, maxY - 36) },
    { x: Math.max(padX, 20), y: Math.max(minY, maxY - 22) },
  ];
  return spots[Math.floor(Math.random() * spots.length)];
}

export function FinBot({ activity, botName = "FinBot", stats }: FinBotProps) {
  const [pos, setPos] = useState<{ x: number; y: number }>({ x: -140, y: 120 });
  const [viewport, setViewport] = useState<{ w: number; h: number }>({ w: 1024, h: 768 });
  const [ready, setReady] = useState(false);
  const [bubbleOpen, setBubbleOpen] = useState(false);
  const [bubbleText, setBubbleText] = useState(activity.message);
  const [tapPulse, setTapPulse] = useState(0);
  const [tipIndex, setTipIndex] = useState(0);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const meta = MOOD_META[activity.mood] || MOOD_META.idle;

  const scheduleHideBubble = useCallback((ms = 5200) => {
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
    }, 9500);
    return () => clearInterval(interval);
  }, [ready]);

  useEffect(() => {
    if (!ready) return;
    setPos((prev) => ({
      x: clamp(prev.x, 10, Math.max(10, viewport.w - BOT_SIZE - 10)),
      y: clamp(prev.y, 64, Math.max(64, viewport.h - BOT_SIZE - 102)),
    }));
  }, [viewport, ready]);

  const handleTapBot = () => {
    setTapPulse((n) => n + 1);
    const nextIdx = (tipIndex + 1) % 4;
    setTipIndex(nextIdx);

    if (stats) {
      const tips = [
        stats.safeToSave > 0
          ? `Según mis gráficos, puedes mandar hasta ${formatUSD(stats.safeToSave)} a ${stats.primaryGoalName || "tus metas"} sin tocar tu colchón.`
          : `Cuida tu bóveda: protege tu colchón de ${formatUSD(stats.safetyCushion)} antes de abonar a metas.`,
        `Faltan ${stats.daysLeft} días de quincena: aprox. ${formatUSD(
          stats.daysLeft > 0 ? Math.max(0, stats.available) / stats.daysLeft : Math.max(0, stats.available)
        )} por día.`,
        `Tus apartados fijos suman ${formatUSD(stats.fixedPerQuincena)} por quincena. ¡Estrategia Ravenclaw!`,
        `Aquí ando proyectando tus galeones en el holograma.`,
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

  const bubbleWidth = Math.min(244, viewport.w - 28);
  const placeBelow = pos.y < 140;
  const bubbleLeft = clamp(
    pos.x > viewport.w * 0.5 ? pos.x - bubbleWidth + BOT_SIZE : pos.x,
    14,
    Math.max(14, viewport.w - bubbleWidth - 14)
  );
  const bubbleTop = placeBelow
    ? Math.min(viewport.h - 170, pos.y + BOT_SIZE + 6)
    : Math.max(14, pos.y - 84);

  const showMagic =
    tapPulse > 0 ||
    activity.mood === "income" ||
    activity.mood === "saving" ||
    activity.mood === "expense" ||
    activity.mood === "celebrate";

  return (
    <>
      {/* Clamped floating Liquid Glass speech bubble */}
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
          <p className="mb-0.5 flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-sky-300">
            ✦ {botName}
          </p>
          <p className="text-slate-100">{bubbleText}</p>
        </div>
      )}

      {/* Free-roaming Ravenclaw Wizard FinBot */}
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
          {/* Soft ambient glow */}
          <div
            className="absolute inset-2 rounded-full blur-xl transition-colors duration-500"
            style={{ background: meta.glow }}
          />

          {showMagic && (
            <div
              key={`${activity.timestamp}-${tapPulse}`}
              className="animate-bot-coin pointer-events-none absolute -top-0.5 right-3 z-30 flex h-4.5 w-4.5 items-center justify-center rounded-full border border-white/70 bg-amber-300 text-[9px] font-bold text-slate-950 shadow-[0_0_12px_rgba(56,189,248,0.9)]"
            >
              ✦
            </div>
          )}

          <svg
            key={`${activity.mood}-${activity.timestamp}-${tapPulse}`}
            viewBox="0 0 180 180"
            className={`relative z-10 h-full w-full drop-shadow-[0_12px_22px_rgba(2,6,23,0.8)] ${
              tapPulse > 0 ? "animate-bot-bounce" : meta.anim
            }`}
            fill="none"
          >
            <defs>
              <linearGradient id="rc-head" x1="56" y1="54" x2="122" y2="112" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#f8fafc" />
                <stop offset="65%" stopColor="#dbe4f0" />
                <stop offset="100%" stopColor="#94a3b8" />
              </linearGradient>
              <linearGradient id="rc-robe" x1="48" y1="100" x2="132" y2="156" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#1e3a8a" />
                <stop offset="45%" stopColor="#0f1f4d" />
                <stop offset="100%" stopColor="#091029" />
              </linearGradient>
              <linearGradient id="rc-hat" x1="52" y1="14" x2="128" y2="66" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#1d4ed8" />
                <stop offset="48%" stopColor="#172554" />
                <stop offset="100%" stopColor="#0b132b" />
              </linearGradient>
              <linearGradient id="rc-bronze" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#fde68a" />
                <stop offset="55%" stopColor="#d97706" />
                <stop offset="100%" stopColor="#f59e0b" />
              </linearGradient>
              <linearGradient id="rc-holo" x1="126" y1="74" x2="170" y2="118" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.4" />
                <stop offset="100%" stopColor="#1d4ed8" stopOpacity="0.22" />
              </linearGradient>
              <radialGradient id="rc-hover-glow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor={meta.spark} stopOpacity="0.6" />
                <stop offset="100%" stopColor={meta.spark} stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* Magic hover ring underneath */}
            <ellipse cx="90" cy="162" rx="46" ry="9" fill="url(#rc-hover-glow)" />
            <ellipse cx="90" cy="162" rx="34" ry="6.5" stroke={meta.spark} strokeWidth="1.8" strokeOpacity="0.7" />
            <ellipse cx="90" cy="162" rx="22" ry="4" stroke="#e0f2fe" strokeWidth="1" strokeOpacity="0.55" />
            <path d="M90 144 L90 162" stroke={meta.spark} strokeWidth="2.4" strokeOpacity="0.6" />

            {/* Floating swirl magic behind wand */}
            <path
              d="M28 84 C12 72, 22 50, 34 60 C24 44, 40 34, 30 22"
              stroke={meta.spark}
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeOpacity="0.8"
            />
            <circle cx="28" cy="60" r="5" fill={meta.spark} fillOpacity="0.45" />
            <circle cx="28" cy="60" r="2.6" fill="#e0f2fe" />
            {/* Tiny stars */}
            <path d="M22 44 L24 48 L28 49 L24 50 L22 54 L20 50 L16 49 L20 48 Z" fill="#fef08a" />
            <path d="M142 36 L143.5 39 L147 40 L143.5 41 L142 44 L140.5 41 L137 40 L140.5 39 Z" fill="#fef08a" />

            {/* Lower floating bot body cone */}
            <ellipse cx="90" cy="142" rx="21" ry="12" fill="url(#rc-head)" />

            {/* Wizard robe / cloak */}
            <path
              d="M58 104 L42 132 C54 140 68 140 78 136 L74 148 C90 152 108 148 122 140 L118 124 L134 114 L120 100 Z"
              fill="url(#rc-robe)"
              stroke="#f59e0b"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            {/* Robe inner seam + Ravenclaw crest */}
            <path d="M88 112 L94 144" stroke="#f59e0b" strokeWidth="1.5" strokeOpacity="0.85" />
            <g transform="translate(100 120) scale(0.75)">
              <path d="M0 0 H14 V11 C14 16 7 20 7 20 C7 20 0 16 0 11 Z" fill="#1e3a8a" stroke="#facc15" strokeWidth="1.8" />
              <path d="M4 13 C6 9 9 8 11 5 C9 9 9 12 7 15 Z" fill="#e2e8f0" />
            </g>

            {/* Left wand hand + wooden wand */}
            <circle cx="43" cy="112" r="8.5" fill="url(#rc-head)" stroke="#94a3b8" strokeWidth="1" />
            <path d="M42 114 L27 65" stroke="#7c2d12" strokeWidth="4.2" strokeLinecap="round" />
            <path d="M42 114 L27 65" stroke="#d97706" strokeWidth="1" strokeLinecap="round" strokeOpacity="0.5" />
            <circle cx="27" cy="65" r="4" fill="#ffffff" />
            <circle cx="27" cy="65" r="8" fill={meta.spark} fillOpacity="0.45" />

            {/* Right hand holding holographic tablet */}
            <circle cx="132" cy="116" r="8.5" fill="url(#rc-head)" stroke="#94a3b8" strokeWidth="1" />

            {/* Holographic finance tablet (bars + coins + trend arrow) */}
            <g transform="rotate(-7 148 92)">
              <rect
                x="124"
                y="70"
                width="48"
                height="40"
                rx="7"
                fill="url(#rc-holo)"
                stroke="#38bdf8"
                strokeWidth="1.8"
              />
              {/* Bars */}
              <rect x="131" y="92" width="5" height="9" rx="1.5" fill="#7dd3fc" />
              <rect x="139" y="88" width="5" height="13" rx="1.5" fill="#38bdf8" />
              <rect x="147" y="84" width="5" height="17" rx="1.5" fill="#38bdf8" />
              {/* Upward arrow */}
              <path d="M131 87 L141 80 L149 82 L160 75" stroke="#bae6fd" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M156 75 H160 V79" stroke="#bae6fd" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              {/* Little gold coin stack */}
              <ellipse cx="161" cy="102" rx="4.5" ry="2.2" fill="#f59e0b" />
              <ellipse cx="161" cy="99" rx="4.5" ry="2.2" fill="#facc15" />
              <ellipse cx="161" cy="96" rx="4.5" ry="2.2" fill="#fef08a" />
              <ellipse cx="153" cy="103.5" rx="3.8" ry="1.8" fill="#facc15" />
            </g>

            {/* Bot ears (blue pods) */}
            <ellipse cx="52" cy="84" rx="8" ry="12" fill="url(#rc-head)" stroke="#1d4ed8" strokeWidth="2.5" />
            <ellipse cx="128" cy="84" rx="8" ry="12" fill="url(#rc-head)" stroke="#1d4ed8" strokeWidth="2.5" />

            {/* White glossy bot head */}
            <rect
              x="54"
              y="55"
              width="72"
              height="52"
              rx="23"
              fill="url(#rc-head)"
              stroke="#ffffff"
              strokeOpacity="0.85"
              strokeWidth="1.8"
            />

            {/* Dark visor screen */}
            <rect
              x="62"
              y="66"
              width="56"
              height="31"
              rx="14"
              fill="#0b132b"
              stroke="#1e3a8a"
              strokeWidth="1.5"
            />

            {/* Glowing arched eyes */}
            {activity.mood === "caution" ? (
              <>
                <circle cx="78" cy="81" r="4.6" fill={meta.eyes} />
                <circle cx="102" cy="81" r="4.6" fill={meta.eyes} />
              </>
            ) : activity.mood === "expense" ? (
              <g className="animate-bot-blink">
                <ellipse cx="78" cy="81" rx="4.5" ry="5" fill={meta.eyes} />
                <ellipse cx="102" cy="81" rx="4.5" ry="5" fill={meta.eyes} />
              </g>
            ) : (
              <>
                <path d="M71 84 C74 75, 82 75, 85 84" stroke={meta.eyes} strokeWidth="3.6" strokeLinecap="round" />
                <path d="M95 84 C98 75, 106 75, 109 84" stroke={meta.eyes} strokeWidth="3.6" strokeLinecap="round" />
              </>
            )}

            {/* Round thin bronze/gold glasses */}
            <circle cx="78" cy="81.5" r="11.2" stroke="url(#rc-bronze)" strokeWidth="2.2" fill="none" />
            <circle cx="102" cy="81.5" r="11.2" stroke="url(#rc-bronze)" strokeWidth="2.2" fill="none" />
            <path d="M89.2 81.5 H90.8" stroke="url(#rc-bronze)" strokeWidth="2.2" strokeLinecap="round" />

            {/* Ravenclaw blue & silver scarf */}
            <g>
              <path
                d="M54 102 Q90 115 126 102 L123 114 Q90 126 57 114 Z"
                fill="#1d4ed8"
                stroke="#0f1f4d"
                strokeWidth="1.2"
              />
              {/* Silver stripes */}
              <path d="M68 106 L66 117" stroke="#cbd5e1" strokeWidth="4" strokeLinecap="round" />
              <path d="M90 109 L90 121" stroke="#cbd5e1" strokeWidth="4" strokeLinecap="round" />
              <path d="M112 106 L114 117" stroke="#cbd5e1" strokeWidth="4" strokeLinecap="round" />
              {/* Hanging scarf tail with fringe */}
              <path d="M70 112 L58 144 L73 147 L84 114 Z" fill="#1d4ed8" stroke="#0f1f4d" strokeWidth="1" />
              <path d="M65 125 L79 128" stroke="#cbd5e1" strokeWidth="3.5" />
              <path d="M61 138 L75 141" stroke="#cbd5e1" strokeWidth="3" />
              <path d="M59 145 L57 151 M64 146 L62 152 M69 147 L67 153" stroke="#1e3a8a" strokeWidth="2" strokeLinecap="round" />
            </g>

            {/* Ravenclaw curved wizard hat */}
            <g>
              {/* Curved cone */}
              <path
                d="M46 58 Q74 12 88 18 Q98 22 102 14 Q112 30 132 58 Z"
                fill="url(#rc-hat)"
                stroke="#0f172a"
                strokeWidth="1.4"
                strokeLinejoin="round"
              />
              {/* Royal blue hat band */}
              <path d="M54 50 Q90 60 126 50 L129 58 Q90 68 51 58 Z" fill="#1d4ed8" />
              {/* Wide curved brim with gold rim */}
              <ellipse
                cx="90"
                cy="58"
                rx="54"
                ry="11"
                fill="url(#rc-hat)"
                stroke="url(#rc-bronze)"
                strokeWidth="2.4"
              />
              {/* Hat Ravenclaw crest shield */}
              <g transform="translate(80 28) scale(0.95)">
                <path
                  d="M0 0 H20 V13 C20 19 10 24 10 24 C10 24 0 19 0 13 Z"
                  fill="#1e3a8a"
                  stroke="#facc15"
                  strokeWidth="1.8"
                />
                {/* Stylized silver raven */}
                <path
                  d="M5 16 C7 11 10 9 15 6 C12 10 12 13 9 17 M7 11 L11 12"
                  stroke="#e2e8f0"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>
            </g>
          </svg>
        </button>
      </div>
    </>
  );
}
