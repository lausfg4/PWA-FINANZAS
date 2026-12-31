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
  { glow: string; anim: string; target: string }
> = {
  idle: {
    glow: "rgba(56, 189, 248, 0.42)",
    anim: "animate-bot-float",
    target: "kpi",
  },
  income: {
    glow: "rgba(52, 211, 153, 0.58)",
    anim: "animate-bot-bounce",
    target: "kpi",
  },
  expense: {
    glow: "rgba(251, 191, 36, 0.52)",
    anim: "animate-bot-wiggle",
    target: "chart",
  },
  saving: {
    glow: "rgba(96, 165, 250, 0.62)",
    anim: "animate-bot-bounce",
    target: "metas",
  },
  celebrate: {
    glow: "rgba(250, 204, 21, 0.62)",
    anim: "animate-bot-bounce",
    target: "metas",
  },
  caution: {
    glow: "rgba(251, 113, 133, 0.58)",
    anim: "animate-bot-wiggle",
    target: "kpi",
  },
};

const BOT_SIZE = 112;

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
    { x: vw - BOT_SIZE - 18, y: Math.min(maxY, 112) },
    { x: vw - BOT_SIZE - 18, y: Math.max(minY, maxY - 120) },
    { x: Math.max(padX, vw * 0.66), y: Math.max(minY, maxY - 36) },
    { x: Math.max(padX, 18), y: Math.max(minY, maxY - 22) },
  ];
  return spots[Math.floor(Math.random() * spots.length)];
}

export function FinBot({ activity, botName = "FinBot", stats }: FinBotProps) {
  const [pos, setPos] = useState<{ x: number; y: number }>({ x: -160, y: 120 });
  const [facingTilt, setFacingTilt] = useState(0);
  const prevXRef = useRef<number>(0);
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

  const moveTo = useCallback((next: { x: number; y: number }) => {
    const dx = next.x - prevXRef.current;
    prevXRef.current = next.x;
    if (Math.abs(dx) > 12) {
      setFacingTilt(dx > 0 ? 11 : -11);
      setTimeout(() => setFacingTilt(0), 1200);
    }
    setPos(next);
  }, []);

  useEffect(() => {
    const syncViewport = () =>
      setViewport({ w: window.innerWidth, h: window.innerHeight });
    syncViewport();
    const start = getSafeTargetPos("kpi");
    prevXRef.current = start.x;
    setPos(start);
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

    moveTo(getSafeTargetPos(target));
    setBubbleText(activity.message);
    setBubbleOpen(true);
    scheduleHideBubble(5200);
  }, [activity.timestamp, activity.message, activity.badge, meta.target, ready, scheduleHideBubble, moveTo]);

  useEffect(() => {
    if (!ready || bubbleOpen) return;
    const interval = setInterval(() => {
      moveTo(getSafeTargetPos());
    }, 6800);
    return () => clearInterval(interval);
  }, [ready, bubbleOpen, moveTo]);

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
    scheduleHideBubble(6000);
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

      {/* Free-roaming Ravenclaw FinBot (official transparent PNG artwork) */}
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
          className="pointer-events-auto relative h-full w-full cursor-pointer select-none focus:outline-none"
        >
          {/* Dynamic mood glow behind the bot */}
          <div
            className="animate-bot-ring absolute inset-3 rounded-full blur-2xl transition-colors duration-500"
            style={{ background: meta.glow }}
          />

          {/* Pulsing holographic hover ring underneath */}
          <div
            className="animate-bot-ring pointer-events-none absolute bottom-1 left-1/2 h-4 w-16 -translate-x-1/2 rounded-full border border-sky-300/65 bg-sky-400/20 blur-[1px]"
            aria-hidden="true"
          />

          {/* Orbiting magical particles */}
          <div
            className="animate-bot-orbit pointer-events-none absolute left-1/2 top-1/2 z-20 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-sky-300 shadow-[0_0_10px_#38bdf8]"
            aria-hidden="true"
          />
          <div
            className="animate-bot-orbit-slow pointer-events-none absolute left-1/2 top-1/2 z-20 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-amber-300 shadow-[0_0_10px_#fde047]"
            aria-hidden="true"
          />

          {/* Twinkling magic sparks near wand and chart */}
          <span
            className="animate-bot-twinkle pointer-events-none absolute left-1 top-6 z-20 text-[11px] text-sky-200 drop-shadow-[0_0_6px_#38bdf8]"
            aria-hidden="true"
          >
            ✦
          </span>
          <span
            className="animate-bot-twinkle pointer-events-none absolute right-2 top-3 z-20 text-[10px] text-amber-300 drop-shadow-[0_0_6px_#fde047]"
            style={{ animationDelay: "0.7s" }}
            aria-hidden="true"
          >
            ✦
          </span>

          {showMagic && (
            <div
              key={`${activity.timestamp}-${tapPulse}`}
              className="animate-bot-coin pointer-events-none absolute -top-1 right-2 z-30 flex h-5 w-5 items-center justify-center rounded-full border border-white/70 bg-amber-300 text-[10px] font-bold text-slate-950 shadow-[0_0_14px_rgba(56,189,248,0.9)]"
            >
              $
            </div>
          )}

          <div
            className="h-full w-full transition-transform duration-700 ease-out"
            style={{ transform: `rotate(${facingTilt}deg)` }}
          >
            <img
              src="/images/finbot.png?v=2"
              alt={botName}
              draggable={false}
              className={`relative z-10 h-full w-full object-contain drop-shadow-[0_12px_22px_rgba(2,6,23,0.72)] ${
                tapPulse > 0 ? "animate-bot-bounce" : meta.anim
              }`}
            />
          </div>
        </button>
      </div>
    </>
  );
}
