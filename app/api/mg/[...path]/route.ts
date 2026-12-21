import { NextResponse } from "next/server";

/**
 * Proxy server-ke-server ke API Mystery Gacha / Golden Break Member Hub.
 * - Mystery Gacha tidak mengaktifkan CORS, jadi browser tidak bisa memanggilnya langsung.
 * - Hanya path pada allowlist yang diteruskan; host tujuan tetap (tidak bisa dibelokkan oleh klien).
 * - Hanya header Authorization (Firebase ID token milik pengguna) yang diteruskan; cookie tidak.
 * - Logika ekonomi/gacha/level tetap di Mystery Gacha (satu sumber kebenaran).
 */
export const dynamic = "force-dynamic";

const DEFAULT_BASE = "https://golden-break-capital.vercel.app";
function resolveBase(): string {
  const raw = process.env.MG_BASE_URL?.trim();
  if (!raw) return DEFAULT_BASE;
  try { const u = new URL(raw); return u.protocol === "https:" ? u.origin : DEFAULT_BASE; } catch { return DEFAULT_BASE; }
}

const PUBLIC_GET = [/^events$/, /^public\/partner-banner$/, /^member\/partners$/, /^gacha\/packages$/];
const AUTH_GET = [/^challenges$/, /^gacha\/me$/, /^member\/me$/, /^credits\/daily$/, /^notifications$/, /^member\/realtime-signals$/];
const POST_ALLOW = [/^credits\/daily$/, /^gacha\/pull$/, /^gacha\/open$/, /^notifications$/];

const PUBLIC_TTL_MS = 30_000;
const publicCache = new Map<string, { at: number; status: number; type: string; body: string }>();
const hits = new Map<string, number[]>();

function limited(ip: string, max = 40, windowMs = 60_000): boolean {
  const now = Date.now();
  const list = (hits.get(ip) ?? []).filter((t) => now - t < windowMs);
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 2000) hits.clear();
  return list.length > max;
}

function clientIp(req: Request) {
  return (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "anon";
}

async function forward(req: Request, method: "GET" | "POST", path: string[]) {
  const sub = path.join("/");
  if (path.some((p) => !/^[A-Za-z0-9_-]+$/.test(p))) return NextResponse.json({ error: "Path tidak valid." }, { status: 400 });
  const allowed = method === "GET" ? [...PUBLIC_GET, ...AUTH_GET] : POST_ALLOW;
  if (!allowed.some((re) => re.test(sub))) return NextResponse.json({ error: "Endpoint tidak diizinkan." }, { status: 404 });

  const auth = req.headers.get("authorization") || "";
  const hasToken = /^Bearer\s+\S{20,4000}$/.test(auth);
  if (method === "POST" && limited(clientIp(req))) return NextResponse.json({ error: "Terlalu banyak permintaan." }, { status: 429 });
  if (!hasToken && AUTH_GET.some((re) => re.test(sub)) && !/^challenges$/.test(sub)) {
    return NextResponse.json({ error: "Login diperlukan." }, { status: 401 });
  }
  if (!hasToken && method === "POST") return NextResponse.json({ error: "Login diperlukan." }, { status: 401 });

  const cacheable = method === "GET" && !hasToken && (PUBLIC_GET.some((re) => re.test(sub)) || /^challenges$/.test(sub));
  const cacheKey = sub;
  if (cacheable) {
    const hit = publicCache.get(cacheKey);
    if (hit && Date.now() - hit.at < PUBLIC_TTL_MS) {
      return new NextResponse(hit.body, { status: hit.status, headers: { "content-type": hit.type, "Cache-Control": "no-store", "x-hub-cache": "hit" } });
    }
  }

  let body: string | undefined;
  if (method === "POST") {
    body = await req.text();
    if (body.length > 4096) return NextResponse.json({ error: "Body terlalu besar." }, { status: 413 });
  }

  try {
    const upstream = await fetch(`${resolveBase()}/api/${sub}`, {
      method,
      cache: "no-store",
      signal: AbortSignal.timeout(9000),
      headers: {
        ...(hasToken ? { Authorization: auth } : {}),
        ...(method === "POST" ? { "Content-Type": "application/json" } : {}),
        Accept: "application/json, text/plain",
      },
      body,
    });
    const text = (await upstream.text()).slice(0, 1_000_000);
    const type = upstream.headers.get("content-type")?.split(";")[0] === "application/json" ? "application/json" : "text/plain; charset=utf-8";
    if (cacheable && upstream.ok) {
      publicCache.set(cacheKey, { at: Date.now(), status: upstream.status, type, body: text });
      if (publicCache.size > 50) publicCache.clear();
    } else if (cacheable) {
      const stale = publicCache.get(cacheKey);
      if (stale && Date.now() - stale.at < 300_000) return new NextResponse(stale.body, { status: stale.status, headers: { "content-type": stale.type, "Cache-Control": "no-store", "x-hub-cache": "stale" } });
    }
    return new NextResponse(text, { status: upstream.status, headers: { "content-type": type, "Cache-Control": "no-store" } });
  } catch (error) {
    const stale = cacheable ? publicCache.get(cacheKey) : undefined;
    if (stale && Date.now() - stale.at < 300_000) return new NextResponse(stale.body, { status: stale.status, headers: { "content-type": stale.type, "Cache-Control": "no-store", "x-hub-cache": "stale" } });
    return NextResponse.json({ error: error instanceof Error ? error.message : "Mystery Gacha tidak dapat dihubungi." }, { status: 502 });
  }
}

export async function GET(req: Request, ctx: { params: Promise<{ path: string[] }> }) {
  return forward(req, "GET", (await ctx.params).path);
}
export async function POST(req: Request, ctx: { params: Promise<{ path: string[] }> }) {
  return forward(req, "POST", (await ctx.params).path);
}
