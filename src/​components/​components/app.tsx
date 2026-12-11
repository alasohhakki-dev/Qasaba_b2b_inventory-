"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useTransition, type ReactNode } from "react";
import type { AppState } from "@/lib/data";
import { LOCK_MESSAGE, type Currency, type Fail, type Ok, type Result, type Role, type Theme } from "@/lib/format";

type ToastItem = { id: number; text: string; kind: "ok" | "error" };

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

type Ctx = {
  app: AppState;
  role: Role;
  isAdmin: boolean;
  setRole: (r: Role) => void;
  roleOpen: boolean;
  setRoleOpen: (v: boolean) => void;
  pinHints: { admin: boolean; master: boolean };
  currency: Currency;
  setCurrency: (c: Currency) => void;
  theme: Theme;
  toggleTheme: () => void;
  locked: boolean;
  /** Returns false (and explains why) when the subscription write-lock is active. */
  canWrite: () => boolean;
  toast: (text: string, kind?: "ok" | "error") => void;
  canInstall: boolean;
  installed: boolean;
  promptInstall: () => Promise<void>;
};

const AppContext = createContext<Ctx | null>(null);

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside <AppProvider>");
  return ctx;
}

function persist(name: string, value: string) {
  try {
    const secure = window.location.protocol === "https:";
    document.cookie = `${name}=${value}; path=/; max-age=31536000; ${secure ? "SameSite=None; Secure" : "SameSite=Lax"}`;
  } catch {
    /* storage unavailable — the choice still applies for this session */
  }
}

export function AppProvider({
  app,
  initialRole,
  initialCurrency,
  initialTheme,
  pinHints,
  children,
}: {
  app: AppState;
  initialRole: Role;
  initialCurrency: Currency;
  initialTheme: Theme;
  pinHints: { admin: boolean; master: boolean };
  children: ReactNode;
}) {
  // Role lives in client state for instant, reload-free switching, and is
  // mirrored in an httpOnly cookie by the server. If the two ever disagree
  // (another tab, or cookies blocked inside an embedded frame) the more
  // restrictive one wins, so staff mode can never silently become admin.
  const [clientRole, setRole] = useState<Role>(initialRole);
  const role: Role = clientRole === "STAFF" || initialRole === "STAFF" ? "STAFF" : "ADMIN";

  const [roleOpen, setRoleOpen] = useState(false);
  const [currency, setCurrencyState] = useState<Currency>(initialCurrency);
  const [theme, setTheme] = useState<Theme>(initialTheme);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextId = useRef(1);

  const toast = useCallback((text: string, kind: "ok" | "error" = "ok") => {
    const id = nextId.current++;
    setToasts((t) => [...t.slice(-2), { id, text, kind }]);
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), kind === "error" ? 6000 : 3200);
  }, []);

  const setCurrency = useCallback((c: Currency) => {
    setCurrencyState(c);
    persist("qasaba_cur", c);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next: Theme = prev === "dark" ? "light" : "dark";
      document.documentElement.classList.toggle("dark", next === "dark");
      document.querySelector('meta[name="theme-color"]')?.setAttribute("content", next === "dark" ? "#0a0f13" : "#f2f5f4");
      persist("qasaba_theme", next);
      return next;
    });
  }, []);

  const locked = app.sub.status === "locked";
  const canWrite = useCallback(() => {
    if (locked) toast(LOCK_MESSAGE, "error");
    return !locked;
  }, [locked, toast]);

  // PWA: service worker + install prompt.
  const [installEvt, setInstallEvt] = useState<InstallEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
    if (standalone) setInstalled(true);
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setInstallEvt(e as InstallEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setInstallEvt(null);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const promptInstall = useCallback(async () => {
    if (!installEvt) return;
    await installEvt.prompt();
    await installEvt.userChoice.catch(() => null);
    setInstallEvt(null);
  }, [installEvt]);

  const value = useMemo<Ctx>(
    () => ({
      app,
      role,
      isAdmin: role === "ADMIN",
      setRole,
      roleOpen,
      setRoleOpen,
      pinHints,
      currency,
      setCurrency,
      theme,
      toggleTheme,
      locked,
      canWrite,
      toast,
      canInstall: !!installEvt,
      installed,
      promptInstall,
    }),
    [app, role, roleOpen, pinHints, currency, setCurrency, theme, toggleTheme, locked, canWrite, toast, installEvt, installed, promptInstall],
  );

  return (
    <AppContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] z-50 flex flex-col items-center gap-2 px-4 lg:bottom-6"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            role={t.kind === "error" ? "alert" : "status"}
            className={`toast pointer-events-auto max-w-md rounded-2xl border px-4 py-3 text-sm font-medium shadow-lg ${
              t.kind === "error" ? "border-danger/40 bg-surface text-danger" : "border-accent/40 bg-surface text-ink"
            }`}
          >
            {t.text}
          </div>
        ))}
      </div>
    </AppContext.Provider>
  );
}

/**
 * Runs a server action inside a transition: pending flag, success toast and
 * an inline-friendly error string. Network failures never throw to the UI.
 */
export function useAct() {
  const { toast } = useApp();
  const [pending, start] = useTransition();
  const [error, setError] = useState("");

  const act = useCallback(
    <T,>(fn: () => Promise<Result<T>>, opts: { onOk?: (r: Ok<T>) => void; onFail?: (r: Fail) => boolean | void; inline?: boolean } = {}) => {
      setError("");
      start(async () => {
        let r: Result<T>;
        try {
          r = await fn();
        } catch {
          r = { ok: false, error: "تعذّر الاتصال بالخادم. تحقق من الشبكة وحاول مجدداً." };
        }
        if (r.ok) {
          if (r.message) toast(r.message);
          opts.onOk?.(r);
        } else if (!opts.onFail?.(r)) {
          if (opts.inline) setError(r.error);
          else toast(r.error, "error");
        }
      });
    },
    [toast],
