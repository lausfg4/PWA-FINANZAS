"use client";

import React, { useState } from "react";
import { Mail, Lock, Cloud, Loader2, CheckCircle2, LogOut } from "lucide-react";
import { ModalShell } from "@/components/ActionModals";
import { getSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/client";

interface AuthSheetProps {
  userEmail?: string | null;
  onClose: () => void;
  onAuthenticated: (email: string, userId: string) => void;
  onSignOut?: () => void;
}

export function AuthSheet({
  userEmail,
  onClose,
  onAuthenticated,
  onSignOut,
}: AuthSheetProps) {
  const configured = isSupabaseConfigured();
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    setLoading(true);
    setError(null);
    setMessage(null);

    try {
      if (isSignUp) {
        const { data, error: signUpErr } = await supabase.auth.signUp({ email, password });
        if (signUpErr) throw signUpErr;
        if (data.user && data.session) {
          onAuthenticated(data.user.email || email, data.user.id);
          onClose();
        } else {
          setMessage("¡Cuenta creada! Revisa tu correo para confirmar e iniciar sesión.");
        }
      } else {
        const { data, error: signInErr } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (signInErr) throw signInErr;
        if (data.user) {
          onAuthenticated(data.user.email || email, data.user.id);
          onClose();
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo iniciar sesión.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <ModalShell
      title={
        userEmail
          ? "Sesión activa en la nube"
          : isSignUp
            ? "Crear cuenta en la nube"
            : "Iniciar sesión"
      }
      subtitle={
        userEmail
          ? "Tus quincenas se sincronizan automáticamente entre celular y PC."
          : "Sincroniza tus quincenas, apartados y metas entre celular y PC."
      }
      onClose={onClose}
    >
      {userEmail ? (
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-4">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
            <div className="min-w-0 text-xs">
              <p className="font-semibold text-emerald-200">Conectado a Supabase</p>
              <p className="mt-1 truncate text-sm font-medium text-white">{userEmail}</p>
              <p className="mt-1 text-emerald-100/75">
                Todos tus movimientos, fijos y metas se guardan en tu cuenta.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              onSignOut?.();
              onClose();
            }}
            className="liquid-glass glass-interactive flex w-full items-center justify-center gap-2 rounded-2xl border border-rose-400/30 py-3 text-sm font-semibold text-rose-200 hover:bg-rose-500/15"
          >
            <LogOut className="h-4 w-4" />
            Cerrar sesión
          </button>
        </div>
      ) : !configured ? (
        <div className="space-y-3 rounded-2xl border border-sky-400/25 bg-sky-500/10 p-4 text-xs leading-relaxed text-sky-100">
          <div className="flex items-center gap-2 font-semibold text-sky-200">
            <Cloud className="h-4 w-4" />
            Modo local activo (listo para conectar Supabase)
          </div>
          <p className="text-sky-100/85">
            Ahora mismo tus datos se guardan en este dispositivo para que pruebes todo sin esperar.
            Cuando quieras activar la nube con correo y contraseña:
          </p>
          <ol className="list-decimal space-y-1 pl-4 text-sky-100/80">
            <li>Crea un proyecto gratis en Supabase.</li>
            <li>Ejecuta <code className="rounded bg-slate-950/60 px-1 py-0.5">supabase/schema.sql</code> en el SQL Editor.</li>
            <li>Copia tu URL y Anon Key en <code className="rounded bg-slate-950/60 px-1 py-0.5">.env.local</code>.</li>
          </ol>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">Correo</label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="tu@correo.com"
                className="w-full rounded-2xl border border-white/15 bg-slate-950/60 py-2.5 pl-9 pr-3 text-sm text-white outline-none focus:border-sky-400"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">Contraseña</label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Mínimo 6 caracteres"
                className="w-full rounded-2xl border border-white/15 bg-slate-950/60 py-2.5 pl-9 pr-3 text-sm text-white outline-none focus:border-sky-400"
              />
            </div>
          </div>

          {error && (
            <p className="rounded-xl border border-rose-400/30 bg-rose-500/15 px-3 py-2 text-xs text-rose-200">
              {error}
            </p>
          )}
          {message && (
            <p className="rounded-xl border border-emerald-400/30 bg-emerald-500/15 px-3 py-2 text-xs text-emerald-200">
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="liquid-glass-prominent glass-interactive flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-sm font-semibold disabled:opacity-60"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {isSignUp ? "Crear cuenta" : "Entrar"}
          </button>

          <button
            type="button"
            onClick={() => {
              setIsSignUp((v) => !v);
              setError(null);
              setMessage(null);
            }}
            className="w-full text-center text-xs text-slate-300 transition hover:text-white"
          >
            {isSignUp
              ? "¿Ya tienes cuenta? Inicia sesión"
              : "¿No tienes cuenta? Regístrate gratis"}
          </button>
        </form>
      )}
    </ModalShell>
  );
}
