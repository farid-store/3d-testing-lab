import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Item = { id: string; title: string; channel: string; thumb: string; live: false; duration: string };
const cache = new Map<string, { at: number; items: Item[] }>();
const TTL = 10 * 60 * 1000;

function cleanText(value: unknown): string {
  return String(value ?? "")
    .replace(/<[^>]*>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)))
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 240);
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") ?? "").trim().slice(0, 100);
  if (!q) return NextResponse.json({ items: [] });
  const key = q.toLowerCase();
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL) return NextResponse.json({ items: hit.items, cached: true });

  try {
    const url = new URL("https://api.bilibili.com/x/web-interface/search/type");
    url.searchParams.set("search_type", "video");
    url.searchParams.set("keyword", q);
    url.searchParams.set("page", "1");
    url.searchParams.set("page_size", "12");
    const response = await fetch(url, {
      cache: "no-store",
      signal: AbortSignal.timeout(9000),
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36",
        Referer: "https://www.bilibili.com/",
        Accept: "application/json",
      },
    });
    if (!response.ok) return NextResponse.json({ error: `Bilibili membalas HTTP ${response.status}` }, { status: 502 });
    const payload = await response.json() as { code?: number; message?: string; data?: { result?: Array<Record<string, unknown>> } };
    if (payload.code !== 0) return NextResponse.json({ error: cleanText(payload.message) || "Pencarian Bilibili gagal." }, { status: 502 });

    const items: Item[] = (payload.data?.result ?? [])
      .filter((row) => typeof row.bvid === "string" && /^BV[\w]{10}$/.test(row.bvid))
      .map((row) => {
        const rawThumb = String(row.pic ?? "");
        const thumb = rawThumb.startsWith("//") ? `https:${rawThumb}` : rawThumb;
        return {
          id: String(row.bvid),
          title: cleanText(row.title),
          channel: cleanText(row.author),
          thumb: /^https:\/\//.test(thumb) ? thumb : "",
          live: false as const,
          duration: cleanText(row.duration),
        };
      })
      .filter((row) => row.thumb);
    if (cache.size >= 100) cache.delete(cache.keys().next().value!);
    cache.set(key, { at: Date.now(), items });
    return NextResponse.json({ items });
  } catch {
    return NextResponse.json({ error: "Tidak dapat menghubungi pencarian Bilibili." }, { status: 502 });
  }
}
