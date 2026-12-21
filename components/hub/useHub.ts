"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { authConfigured, getAuthClient } from "@/lib/firebaseClient";
import type { Checkin, Member, MgBanner, MgChallenge, MgEvent, MgNotification, MgPackage, MgPartner, MgSession, MgSignals } from "./types";

interface MgResult<T> { ok: boolean; status: number; data: T | null; error: string | null }

async function mg<T>(path: string, opts: { method?: "GET" | "POST"; body?: unknown; token?: string | null } = {}): Promise<MgResult<T>> {
  try {
    const res = await fetch(`/api/mg/${path}`, {
      method: opts.method ?? "GET",
      cache: "no-store",
      headers: { ...(opts.token ? { Authorization: `Bearer ${opts.token}` } : {}), ...(opts.body ? { "Content-Type": "application/json" } : {}) },
      body: opts.body ? JSON.stringify(opts.body) : undefined,
    });
    const text = await res.text();
    let data: T | null = null;
    let msg: string | null = null;
    try { const parsed = JSON.parse(text); if (res.ok) data = parsed as T; else msg = typeof parsed?.error === "string" ? parsed.error : null; } catch { if (!res.ok) msg = text.slice(0, 200) || null; }
    return { ok: res.ok, status: res.status, data, error: res.ok ? null : msg || `HTTP ${res.status}` };
  } catch (e) {
    return { ok: false, status: 0, data: null, error: e instanceof Error ? e.message : "Koneksi gagal." };
  }
}

const requestId = () => `r${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
const PUBLIC_INTERVAL_MS = 120_000;

export interface ActionResult { ok: boolean; message: string }

export function useHub() {
  const [events, setEvents] = useState<MgEvent[]>([]);
  const [partners, setPartners] = useState<MgPartner[]>([]);
  const [banner, setBanner] = useState<MgBanner | null>(null);
  const [challenges, setChallenges] = useState<MgChallenge[]>([]);
  const [packages, setPackages] = useState<MgPackage[]>([]);
  const [publicLoaded, setPublicLoaded] = useState(false);
  const [publicError, setPublicError] = useState<string | null>(null);

  const [authReady, setAuthReady] = useState(!authConfigured);
  const [member, setMember] = useState<Member | null>(null);
  const [checkin, setCheckin] = useState<Checkin | null>(null);
  const [pity, setPity] = useState<Record<string, number>>({});
  const [session, setSession] = useState<MgSession | null>(null);
  const [signals, setSignals] = useState<MgSignals | null>(null);
  const [signalsError, setSignalsError] = useState<{ status: number; message: string } | null>(null);
  const [notifs, setNotifs] = useState<{ items: MgNotification[]; unread: number } | null>(null);
  const [busy, setBusy] = useState(false);

  const authRef = useRef<Awaited<ReturnType<typeof getAuthClient>> | null>(null);
  const alive = useRef(true);

  const getToken = useCallback(async (): Promise<string | null> => {
    try { return (await authRef.current?.currentUser?.getIdToken()) ?? null; } catch { return null; }
  }, []);

  /* ───── data publik (tanpa login) ───── */
  const loadPublic = useCallback(async () => {
    const token = await getToken();
    const [e, p, b, c, k] = await Promise.all([
      mg<{ items: MgEvent[] }>("events"),
      mg<{ items: MgPartner[] }>("member/partners"),
      mg<{ settings: MgBanner }>("public/partner-banner"),
      mg<{ items: MgChallenge[] }>("challenges", { token }),
      mg<{ items: MgPackage[] }>("gacha/packages"),
    ]);
    if (!alive.current) return;
    if (e.data) setEvents(e.data.items ?? []);
    if (p.data) setPartners(p.data.items ?? []);
    if (b.data) setBanner(b.data.settings ?? null);
    if (c.data) setChallenges(c.data.items ?? []);
    if (k.data) setPackages(k.data.items ?? []);
    const failed = [e, p, b, c, k].filter((r) => !r.ok);
    setPublicError(failed.length === 5 ? failed[0].error : failed.length ? "Sebagian data Mystery Gacha belum termuat." : null);
    setPublicLoaded(true);
  }, [getToken]);

  useEffect(() => {
    alive.current = true;
    void loadPublic();
    const t = window.setInterval(() => { if (!document.hidden) void loadPublic(); }, PUBLIC_INTERVAL_MS);
    return () => { alive.current = false; window.clearInterval(t); };
  }, [loadPublic]);

  /* ───── data member (login) ───── */
  const refreshMember = useCallback(async () => {
    const token = await getToken();
    if (!token) { setMember(null); setCheckin(null); return; }
    const [me, ck, gm] = await Promise.all([
      mg<Member>("member/me", { token }),
      mg<Checkin>("credits/daily", { token }),
      mg<{ credits: number; pending: MgSession | null; pity: Record<string, number> }>("gacha/me", { token }),
    ]);
    if (!alive.current) return;
    if (me.data) setMember(me.data);
    if (ck.data) setCheckin(ck.data);
    if (gm.data) { setPity(gm.data.pity ?? {}); setSession(gm.data.pending ?? null); }
  }, [getToken]);

  useEffect(() => {
    if (!authConfigured) return;
    let unsub: (() => void) | null = null;
    let cancelled = false;
    (async () => {
      try {
        const auth = await getAuthClient();
        const { onIdTokenChanged } = await import("firebase/auth");
        authRef.current = auth;
        unsub = onIdTokenChanged(auth, (user) => {
          if (cancelled) return;
          setAuthReady(true);
          if (user) { void refreshMember(); void loadPublic(); }
          else { setMember(null); setCheckin(null); setSignals(null); setNotifs(null); setSession(null); }
        });
      } catch { setAuthReady(true); }
    })();
    return () => { cancelled = true; unsub?.(); };
  }, [refreshMember, loadPublic]);

  const signIn = useCallback(async (): Promise<ActionResult> => {
    try {
      const auth = await getAuthClient();
      authRef.current = auth;
      const { GoogleAuthProvider, signInWithPopup } = await import("firebase/auth");
      await signInWithPopup(auth, new GoogleAuthProvider());
      return { ok: true, message: "Berhasil masuk." };
    } catch (e) {
      const code = (e as { code?: string })?.code;
      if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") return { ok: false, message: "Login dibatalkan." };
      return { ok: false, message: e instanceof Error ? e.message : "Login gagal." };
    }
  }, []);

  const signOut = useCallback(async () => {
    try { const auth = await getAuthClient(); const { signOut: so } = await import("firebase/auth"); await so(auth); } catch { /* abaikan */ }
  }, []);

  /* ───── aksi ───── */
  const claimCheckin = useCallback(async (): Promise<ActionResult> => {
    const token = await getToken();
    if (!token) return { ok: false, message: "Login dulu untuk check-in." };
    setBusy(true);
    const r = await mg<{ reward: number; streak: number; balance: number }>("credits/daily", { method: "POST", token, body: {} });
    setBusy(false);
    if (r.data) { void refreshMember(); return { ok: true, message: `+${r.data.reward} kredit · streak ${r.data.streak} hari` }; }
    return { ok: false, message: r.error || "Check-in gagal." };
  }, [getToken, refreshMember]);

  const pull = useCallback(async (packageId: string, count: 1 | 10): Promise<ActionResult> => {
    const token = await getToken();
    if (!token) return { ok: false, message: "Login dulu untuk mengundi." };
    setBusy(true);
    const r = await mg<{ session: MgSession; resumed: boolean }>("gacha/pull", { method: "POST", token, body: { packageId, requestId: requestId(), count } });
    setBusy(false);
    if (r.data?.session) { setSession(r.data.session); void refreshMember(); return { ok: true, message: r.data.resumed ? "Melanjutkan paket yang belum dibuka." : "Undian berhasil!" }; }
    return { ok: false, message: r.error || "Undian gagal." };
  }, [getToken, refreshMember]);

  const finishSession = useCallback(async (sessionId: string): Promise<ActionResult> => {
    const token = await getToken();
    if (!token) return { ok: false, message: "Sesi login berakhir. Masuk kembali sebelum mengambil hadiah." };
    setBusy(true);
    try {
      const r = await mg("gacha/open", { method: "POST", token, body: { sessionId } });
      if (!r.ok) return { ok: false, message: r.error || "Hadiah belum berhasil dikonfirmasi. Coba lagi." };
      setSession(null);
      await refreshMember();
      return { ok: true, message: "Hadiah berhasil dikonfirmasi." };
    } finally {
      setBusy(false);
    }
  }, [getToken, refreshMember]);

  const loadSignals = useCallback(async () => {
    const token = await getToken();
    if (!token) { setSignals(null); setSignalsError({ status: 401, message: "Login diperlukan." }); return; }
    const r = await mg<MgSignals>("member/realtime-signals", { token });
    if (r.data) { setSignals(r.data); setSignalsError(null); }
    else setSignalsError({ status: r.status, message: r.error || "Gagal memuat signals." });
  }, [getToken]);

  const loadNotifs = useCallback(async () => {
    const token = await getToken();
    if (!token) { setNotifs(null); return; }
    const r = await mg<{ items: MgNotification[]; unread: number }>("notifications", { token });
    if (r.data) setNotifs(r.data);
  }, [getToken]);

  const markAllRead = useCallback(async () => {
    const token = await getToken();
    const ids = notifs?.items.filter((n) => !n.read).map((n) => n.id).slice(0, 100) ?? [];
    if (!token || !ids.length) return;
    await mg("notifications", { method: "POST", token, body: { ids } });
    void loadNotifs();
  }, [getToken, notifs, loadNotifs]);

  return useMemo(() => ({
    events, partners, banner, challenges, packages, publicLoaded, publicError, reloadPublic: loadPublic,
    authConfigured, authReady, member, checkin, pity, session, signals, signalsError, notifs, busy,
    signIn, signOut, claimCheckin, pull, finishSession, loadSignals, loadNotifs, markAllRead, refreshMember,
  }), [events, partners, banner, challenges, packages, publicLoaded, publicError, loadPublic, authReady, member, checkin, pity, session, signals, signalsError, notifs, busy, signIn, signOut, claimCheckin, pull, finishSession, loadSignals, loadNotifs, markAllRead, refreshMember]);
}

export type Hub = ReturnType<typeof useHub>;
