"use client";

import type { Auth } from "firebase/auth";

/**
 * Firebase Auth client. HARUS memakai project Firebase yang sama dengan Mystery Gacha,
 * karena server Mystery Gacha hanya bisa memverifikasi ID token dari project itu.
 * Next.js hanya meng-inline variabel NEXT_PUBLIC_* bila ditulis literal seperti di bawah.
 */
const cfg = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

export const authConfigured = Boolean(cfg.apiKey && cfg.authDomain && cfg.projectId && cfg.appId);

let authPromise: Promise<Auth> | null = null;
export function getAuthClient(): Promise<Auth> {
  if (!authConfigured) return Promise.reject(new Error("Login belum dikonfigurasi (NEXT_PUBLIC_FIREBASE_*)."));
  if (!authPromise) {
    authPromise = (async () => {
      const [{ getApps, initializeApp }, { getAuth }] = await Promise.all([import("firebase/app"), import("firebase/auth")]);
      const app = getApps()[0] ?? initializeApp(cfg as Record<string, string>);
      return getAuth(app);
    })();
  }
  return authPromise;
}
