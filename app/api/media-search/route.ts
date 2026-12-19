import { NextResponse } from "next/server";

export const runtime = "nodejs";

const CTX = { client: { clientName: "WEB", clientVersion: "2.20250925.01.00", hl: "id", gl: "ID" } };
const requestCounts = new Map<string, { resetAt: number; count: number }>();
const RATE_LIMIT = 40;

type SearchItem = {
  id: string;
  url?: string;
  title: string;
  channel?: string;
  dur?: string;
  views?: string;
  thumb?: string;
};

function textOf(value: any): string {
  if (!value) return "";
  return value.simpleText || (value.runs || []).map((run: any) => run.text || "").join("") || "";
}

function pickYouTube(data: any): { items: SearchItem[]; next: string } {
  const items: SearchItem[] = [];
  let next = "";
  const scan = (rows: any[]) => {
    for (const row of rows || []) {
      if (row.itemSectionRenderer) scan(row.itemSectionRenderer.contents || []);
      else if (row.videoRenderer?.videoId) {
        const video = row.videoRenderer;
        items.push({
          id: video.videoId,
          url: "https://www.youtube.com/watch?v=" + video.videoId,
          title: textOf(video.title) || "YouTube video",
          channel: textOf(video.ownerText || video.longBylineText),
          dur: textOf(video.lengthText),
          views: textOf(video.shortViewCountText || video.viewCountText),
          thumb: "https://i.ytimg.com/vi/" + video.videoId + "/mqdefault.jpg",
        });
      } else if (row.continuationItemRenderer) {
        next = row.continuationItemRenderer.continuationEndpoint?.continuationCommand?.token || next;
      }
    }
  };
  scan(data?.contents?.twoColumnSearchResultsRenderer?.primaryContents?.sectionListRenderer?.contents || []);
  for (const command of data?.onResponseReceivedCommands || []) {
    scan(command.appendContinuationItemsAction?.continuationItems || []);
  }
  return { items, next };
}

function safeText(value: unknown): string {
  return String(value || "").replace(/<[^>]*>/g, "").replace(/&amp;/g, "&").replace(/&quot;/g, '"').trim();
}

function rateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = requestCounts.get(ip);
  if (!entry || now > entry.resetAt) {
    requestCounts.set(ip, { resetAt: now + 60_000, count: 1 });
    return true;
  }
  entry.count += 1;
  return entry.count <= RATE_LIMIT;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const q = (url.searchParams.get("q") || "").trim().slice(0, 120);
  const provider = url.searchParams.get("p") === "bili" ? "bili" : "yt";
  const continuation = (url.searchParams.get("c") || "").slice(0, 4000);

  if (!q) return NextResponse.json({ ok: false, error: "Masukkan kata kunci pencarian." }, { status: 400 });

  const ip = (request.headers.get("x-forwarded-for") || request.headers.get("x-real-ip") || "unknown").split(",")[0].trim();
  if (!rateLimit(ip)) return NextResponse.json({ ok: false, error: "Terlalu banyak pencarian. Coba lagi sebentar." }, { status: 429 });

  try {
    if (provider === "bili") {
      const page = Math.min(20, Math.max(1, Number.parseInt(continuation || "1", 10) || 1));
      const target = new URL("https://api.bilibili.com/x/web-interface/search/type");
      target.searchParams.set("search_type", "video");
      target.searchParams.set("keyword", q);
      target.searchParams.set("page", String(page));
      target.searchParams.set("highlight", "0");
      const response = await fetch(target, {
        headers: { accept: "application/json", referer: "https://www.bilibili.com/", "user-agent": "Mozilla/5.0" },
        signal: AbortSignal.timeout(15_000),
      });
      if (!response.ok) throw new Error("Bilibili search HTTP " + response.status);
      const payload = await response.json() as any;
      const entries = payload?.data?.result || [];
      const items: SearchItem[] = entries.map((video: any) => {
        const bvid = String(video.bvid || "");
        let thumb = String(video.pic || "");
        if (thumb.startsWith("//")) thumb = "https:" + thumb;
        return {
          id: bvid || String(video.aid || video.arcurl || ""),
          url: bvid ? "https://www.bilibili.com/video/" + bvid : String(video.arcurl || ""),
          title: safeText(video.title) || "Bilibili video",
          channel: safeText(video.author),
          dur: String(video.duration || ""),
          views: Number.isFinite(Number(video.play)) ? new Intl.NumberFormat("id-ID").format(Number(video.play)) + " views" : "",
          thumb,
        };
      }).filter((item: SearchItem) => !!item.id);
      return NextResponse.json({ ok: true, q, items, next: entries.length ? String(page + 1) : "" }, {
        headers: { "cache-control": "public, s-maxage=300, stale-while-revalidate=60" },
      });
    }

    const body = continuation
      ? { context: CTX, continuation }
      : { context: CTX, query: q, params: "EgIQAQ==" };
    const response = await fetch("https://www.youtube.com/youtubei/v1/search?prettyPrint=false", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0 Safari/537.36",
        "accept-language": "id-ID,id;q=0.9,en;q=0.8",
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) throw new Error("YouTube search HTTP " + response.status);
    const result = pickYouTube(await response.json());
    return NextResponse.json({ ok: true, q, items: result.items, next: result.next }, {
      headers: { "cache-control": "public, s-maxage=300, stale-while-revalidate=60" },
    });
  } catch (error) {
    return NextResponse.json({ ok: false, error: error instanceof Error ? error.message : "Pencarian media gagal." }, { status: 502 });
  }
}
