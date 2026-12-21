// GET /api/youtube/search?q=...&live=1
// Memanggil YouTube Data API v3 dari server, sehingga API key tidak pernah sampai ke browser.
// Butuh env: YOUTUBE_API_KEY  (Google Cloud Console → aktifkan "YouTube Data API v3" → buat API key)
// Kuota gratis 10.000 unit/hari; satu pencarian = 100 unit (±100 pencarian/hari). Hasil di-cache 10 menit.
import { NextResponse } from "next/server";

export const runtime = "nodejs";

interface Item { id: string; title: string; channel: string; thumb: string; live: boolean; duration: string }
const cache = new Map<string, { at: number; items: Item[] }>();
const TTL = 10 * 60 * 1000;

const decode = (s: string) =>
  s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") ?? "").trim().slice(0, 120);
  const live = searchParams.get("live") === "1";
  if (!q) return NextResponse.json({ items: [] });

  const key = process.env.YOUTUBE_API_KEY;
  if (!key) return NextResponse.json({ error: "YOUTUBE_API_KEY belum di-set di .env.local" }, { status: 500 });

  const ck = `${live ? "L" : "V"}:${q.toLowerCase()}`;
  const hit = cache.get(ck);
  if (hit && Date.now() - hit.at < TTL) return NextResponse.json({ items: hit.items, cached: true });

  const params = new URLSearchParams({
    part: "snippet", type: "video", maxResults: "12", q, videoEmbeddable: "true", safeSearch: "moderate", key,
  });
  if (live) params.set("eventType", "live");

  try {
    const r = await fetch(`https://www.googleapis.com/youtube/v3/search?${params}`, { cache: "no-store" });
    const j = await r.json();
    if (!r.ok) {
      const reason = j?.error?.errors?.[0]?.reason as string | undefined;
      const msg = reason === "quotaExceeded" ? "Kuota YouTube API hari ini habis. Coba lagi besok atau tempel link video langsung." : j?.error?.message ?? "Pencarian YouTube gagal";
      return NextResponse.json({ error: msg }, { status: r.status === 403 ? 429 : 502 });
    }
    const searchItems = (j.items ?? [])
      .filter((it: { id?: { videoId?: string } }) => it.id?.videoId);
    const ids = searchItems.map((it: { id: { videoId: string } }) => it.id.videoId);
    const durations = new Map<string, string>();
    if (ids.length) {
      try {
        const detailsUrl = new URL("https://www.googleapis.com/youtube/v3/videos");
        detailsUrl.searchParams.set("part", "contentDetails");
        detailsUrl.searchParams.set("id", ids.join(","));
        detailsUrl.searchParams.set("key", key);
        const detailsResponse = await fetch(detailsUrl, { cache: "no-store" });
        if (detailsResponse.ok) {
          const details = await detailsResponse.json();
          for (const item of details.items ?? []) {
            const iso = String(item.contentDetails?.duration ?? "");
            const match = iso.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/);
            if (match) {
              const total = Number(match[1] || 0) * 3600 + Number(match[2] || 0) * 60 + Number(match[3] || 0);
              const h = Math.floor(total / 3600), m = Math.floor((total % 3600) / 60), sec = total % 60;
              durations.set(item.id, h ? `${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}` : `${m}:${String(sec).padStart(2, "0")}`);
            }
          }
        }
      } catch { /* duration is optional; search results remain usable */ }
    }
    const items: Item[] = searchItems.map((it: { id: { videoId: string }; snippet: { title: string; channelTitle: string; liveBroadcastContent?: string; thumbnails?: Record<string, { url: string }> } }) => ({
      id: it.id.videoId,
      title: decode(it.snippet.title),
      channel: decode(it.snippet.channelTitle),
      thumb: it.snippet.thumbnails?.medium?.url ?? it.snippet.thumbnails?.default?.url ?? `https://i.ytimg.com/vi/${it.id.videoId}/mqdefault.jpg`,
      live: it.snippet.liveBroadcastContent === "live",
      duration: durations.get(it.id.videoId) ?? "",
    }));
    if (cache.size >= 100) {
      const oldest = cache.keys().next().value;
      if (oldest !== undefined) cache.delete(oldest);
    }
    cache.set(ck, { at: Date.now(), items });
    return NextResponse.json({ items });
  } catch {
    return NextResponse.json({ error: "Tidak bisa menghubungi YouTube" }, { status: 502 });
  }
}