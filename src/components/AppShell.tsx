"use client";

import React from "react";
import {
  Home,
  ReceiptText,
  Layers,
  Target,
  Settings,
  Plus,
  Cloud,
  HardDrive,
} from "lucide-react";
import { GlassSurface } from "@/components/GlassSurface";
import { NavTab } from "@/types/finance";

interface AppShellProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  onQuickExpense: () => void;
  onOpenAuth: () => void;
  quincenaLabel: string;
  userEmail: string | null;
  children: React.ReactNode;
}

const NAV_ITEMS: { id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "inicio", label: "Inicio", icon: Home },
  { id: "movimientos", label: "Movimientos", icon: ReceiptText },
  { id: "fijos", label: "Fijos", icon: Layers },
  { id: "metas", label: "Metas", icon: Target },
  { id: "ajustes", label: "Ajustes", icon: Settings },
];

export function AppShell({
  activeTab,
  onTabChange,
  onQuickExpense,
  onOpenAuth,
  quincenaLabel,
  userEmail,
  children,
}: AppShellProps) {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-6xl flex-col lg:flex-row lg:gap-6 lg:px-6 lg:py-6">
      {/* Desktop Sidebar (shadcn-admin structure + Liquid Glass controls) */}
      <aside className="hidden lg:sticky lg:top-6 lg:flex lg:h-[calc(100dvh-3rem)] lg:w-64 lg:shrink-0 lg:flex-col lg:justify-between">
        <div className="space-y-6">
          <div className="px-2">
            <div className="flex items-center gap-2.5">
              <div className="liquid-glass-prominent flex h-10 w-10 items-center justify-center rounded-2xl text-sm font-bold">
                QF
              </div>
              <div>
                <p className="text-base font-semibold tracking-tight text-white">QuincenaFlow</p>
                <p className="text-[11px] text-slate-400">Ciclo 15 y 30 · USD</p>
              </div>
            </div>
          </div>

          <GlassSurface className="flex flex-col gap-1 rounded-3xl p-2" highlight={false}>
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => onTabChange(item.id)}
                  className={`glass-interactive flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-medium transition ${
                    active
                      ? "liquid-glass-prominent text-white"
                      : "text-slate-300 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </GlassSurface>

          <button
            onClick={onQuickExpense}
            className="liquid-glass-prominent glass-interactive flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-sm font-semibold"
          >
            <Plus className="h-4 w-4" />
            Agregar gasto
          </button>
        </div>

        <button
          onClick={onOpenAuth}
          className="liquid-glass glass-interactive flex items-center gap-2.5 rounded-2xl px-3.5 py-3 text-left text-xs text-slate-200"
        >
          {userEmail ? (
            <Cloud className="h-4 w-4 shrink-0 text-emerald-400" />
          ) : (
            <HardDrive className="h-4 w-4 shrink-0 text-sky-400" />
          )}
          <div className="min-w-0">
            <p className="truncate font-semibold text-white">
              {userEmail ? "Nube sincronizada" : "Modo local"}
            </p>
            <p className="truncate text-[11px] text-slate-400">
              {userEmail || "Conectar correo y nube"}
            </p>
          </div>
        </button>
      </aside>

      {/* Main Content */}
      <div className="flex-1 px-4 pb-28 pt-4 sm:px-6 lg:px-0 lg:pb-10 lg:pt-0">
        {/* Top Liquid Glass Toolbar */}
        <header className="mb-5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 lg:hidden">
            <div className="liquid-glass-prominent flex h-9 w-9 items-center justify-center rounded-xl text-xs font-bold">
              QF
            </div>
            <div>
              <p className="text-sm font-semibold text-white">QuincenaFlow</p>
              <p className="text-[11px] text-slate-400">{quincenaLabel}</p>
            </div>
          </div>

          <div className="hidden lg:block">
            <h1 className="text-xl font-semibold tracking-tight text-white">
              {NAV_ITEMS.find((i) => i.id === activeTab)?.label}
            </h1>
            <p className="text-xs text-slate-400">Quincena actual: {quincenaLabel}</p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onOpenAuth}
              className="liquid-glass glass-interactive flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-slate-100"
            >
              {userEmail ? (
                <>
                  <Cloud className="h-3.5 w-3.5 text-emerald-400" />
                  <span className="hidden sm:inline">Nube</span>
                </>
              ) : (
                <>
                  <HardDrive className="h-3.5 w-3.5 text-sky-400" />
                  <span className="hidden sm:inline">Local</span>
                </>
              )}
            </button>
          </div>
        </header>

        {children}
      </div>

      {/* Floating Mobile Quick Expense FAB */}
      <button
        onClick={onQuickExpense}
        aria-label="Agregar gasto rápido"
        className="liquid-glass-prominent glass-interactive fixed bottom-24 right-4 z-30 flex h-13 w-13 items-center justify-center rounded-full shadow-xl lg:hidden"
      >
        <Plus className="h-6 w-6" />
      </button>

      {/* Floating Mobile Liquid Glass Tab Bar (mirrors Apple iOS 26 TabView) */}
      <nav
        aria-label="Navegación principal"
        className="fixed inset-x-0 bottom-3 z-30 flex justify-center px-3 lg:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
      >
        <GlassSurface
          className="glass-container w-full max-w-md justify-between"
          highlight={false}
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onTabChange(item.id)}
                className={`flex flex-1 flex-col items-center gap-0.5 rounded-full py-2 text-[10px] font-medium transition ${
                  active
                    ? "bg-white/18 text-white shadow-inner"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                <Icon className={`h-4 w-4 ${active ? "text-sky-300" : ""}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </GlassSurface>
      </nav>
    </div>
  );
}
