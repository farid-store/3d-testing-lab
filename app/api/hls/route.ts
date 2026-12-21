import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { request as httpsRequest } from "node:https";
import { Readable } from "node:stream";
import type { IncomingMessage } from "node:http";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_REDIRECTS = 4;
const MAX_PLAYLIST_BYTES = 2 * 1024 * 1024;
const MAX_SEGMENT_BYTES = 32 * 1024 * 1024;
const TIMEOUT_MS = 12_000;
const rate = new Map<string, { count: number; reset: number }>();

function isPublicIp(address: string): boolean {
  const v = address.toLowerCase().split("%")[0];
  if (isIP(v) === 4) {
    const [a, b, c] = v.split(".").map(Number);
    if (a === 0 || a === 10 || a === 127 || a >= 224) return false;
    if (a === 100 && b >= 64 && b <= 127) return false;
    if (a === 169 && b === 254) return false;
    if (a === 172 && b >= 16 && b <= 31) return false;
    if (a === 192 && (b === 168 || (b === 0 && c === 0) || (b === 0 && c === 2))) return false;
    if (a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) return false;
    if (a === 203 && b === 0 && c === 113) return false;
    return true;
  }
  if (isIP(v) === 6) {
    if (v === "::" || v === "::1" || v.startsWith("fc") || v.startsWith("fd") || v.startsWith("fe8") || v.startsWith("fe9") || v.startsWith("fea") || v.startsWith("feb") || v.startsWith("ff")) return false;
    const mapped = v.match(/::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    return mapped ? isPublicIp(mapped[1]) : true;
  }
  return false;
}

async function resolvePublicHost(hostname: string): Promise<{ address: string; family: 4 | 6 }> {
  const host = hostname.replace(/^\[|\]$/g, "").toLowerCase();
  if (!host || host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal")) {
    throw new Error("Host lokal tidak diizinkan.");
  }
  const literal = isIP(host);
  const records = literal
    ? [{ address: host, family: literal as 4 | 6 }]
    : await lookup(host, { all: true, verbatim: true });
  if (!records.length || records.some((r) => !isPublicIp(r.address))) throw new Error("Host mengarah ke IP privat atau tidak valid.");
  return records[0] as { address: string; family: 4 | 6 };
}

function requestPinned(url: URL, range: string | null, pinned: { address: string; family: 4 | 6 }): Promise<IncomingMessage> {
  return new Promise((resolve, reject) => {
    const req = httpsRequest({
      hostname: url.hostname,
      servername: url.hostname,
      port: 443,
      path: `${url.pathname}${url.search}`,
      method: "GET",
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36",
        Accept: "*/*",
        ...(range ? { Range: range } : {}),
      },
      lookup: (_hostname, _options, callback) => callback(null, pinned.address, pinned.family),
    }, resolve);
    req.setTimeout(TIMEOUT_MS, () => req.destroy(new Error("Stream timeout.")));
    req.on("error", reject);
    req.end();
  });
}

async function fetchPinned(start: URL, range: string | null) {
  let current = start;
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    if (current.protocol !== "https:" || current.username || current.password || (current.port && current.port !== "443")) {
      throw new Error("Hanya URL HTTPS publik pada port standar yang diizinkan.");
    }
    const pinned = await resolvePublicHost(current.hostname);
    const response = await requestPinned(current, range, pinned);
    if ([301, 302, 303, 307, 308].includes(response.statusCode || 0)) {
      const location = response.headers.location;
      response.destroy();
      if (!location) throw new Error("Redirect stream tidak memiliki tujuan.");
      current = new URL(location, current);
      continue;
    }
    return { response, finalUrl: current };
  }
  throw new Error("Batas redirect stream terlampaui.");
}

async function readLimited(response: IncomingMessage, limit: number): Promise<string> {
  const chunks: Buffer[] = [];
  let total = 0;
  for await (const chunk of response) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    total += buffer.length;
    if (total > limit) {
      response.destroy();
      throw new Error("Playlist terlalu besar.");
    }
    chunks.push(buffer);
  }
  return Buffer.concat(chunks).toString("utf8");
}

function rewritePlaylist(text: string, base: URL, proxyBase: string): string {
  const proxy = (raw: string) => {
    try {
      const value = raw.trim();
      if (!value || value.startsWith("data:") || value.startsWith("skd:")) return raw;
      const target = new URL(value, base);
      if (target.protocol !== "https:") return raw;
      if (target.origin === base.origin && !target.search && base.search) target.search = base.search;
      return `${proxyBase}?url=${encodeURIComponent(target.toString())}`;
    } catch {
      return raw;
    }
  };
  return text.replace(/^\uFEFF/, "").split(/\r?\n/).map((line) => {
    const trimmed = line.trim();
    if (!trimmed) return line;
    if (trimmed.startsWith("#")) return line.replace(/URI="([^"]+)"/g, (_match, uri: string) => `URI="${proxy(uri)}"`);
    return proxy(trimmed);
  }).join("\n");
}

function tooMany(ip: string): boolean {
  const now = Date.now();
  const current = rate.get(ip);
  if (!current || current.reset < now) {
    rate.set(ip, { count: 1, reset: now + 60_000 });
    return false;
  }
  current.count += 1;
  if (rate.size > 3000) for (const [key, value] of rate) if (value.reset < now) rate.delete(key);
  return current.count > 180;
}

export async function GET(req: Request) {
  const requestUrl = new URL(req.url);
  const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "unknown";
  const headers = {
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Expose-Headers": "Content-Length, Content-Range, Accept-Ranges",
  };
  if (tooMany(ip)) return NextResponse.json({ error: "Terlalu banyak permintaan stream." }, { status: 429, headers });
  const raw = requestUrl.searchParams.get("url");
  if (!raw || raw.length > 4096) return NextResponse.json({ error: "URL M3U8 tidak valid." }, { status: 400, headers });

  try {
    const target = new URL(raw);
    if (target.protocol !== "https:") return NextResponse.json({ error: "Stream harus menggunakan HTTPS." }, { status: 400, headers });
    const { response, finalUrl } = await fetchPinned(target, req.headers.get("range"));
    const status = response.statusCode || 502;
    if (status < 200 || status >= 300) {
      response.destroy();
      return NextResponse.json({ error: `Sumber stream membalas HTTP ${status}.` }, { status: 502, headers });
    }

    const contentType = String(response.headers["content-type"] || "application/octet-stream").split(";")[0].toLowerCase();
    const isPlaylist = /mpegurl|vnd\.apple\.mpegurl/.test(contentType) || /\.m3u8$/i.test(finalUrl.pathname);
    if (isPlaylist) {
      const text = await readLimited(response, MAX_PLAYLIST_BYTES);
      if (!/^\s*#EXTM3U\b/m.test(text)) return NextResponse.json({ error: "Respons bukan playlist HLS yang valid." }, { status: 415, headers });
      const proxyBase = new URL("/api/hls", requestUrl.origin).toString();
      const rewritten = rewritePlaylist(text, finalUrl, proxyBase);
      return new Response(rewritten, {
        status: 200,
        headers: { ...headers, "Content-Type": "application/vnd.apple.mpegurl; charset=utf-8" },
      });
    }

    const allowedMediaTypes = new Set([
      "application/octet-stream", "video/mp2t", "video/mp4", "video/iso.segment",
      "audio/aac", "audio/mp4", "audio/mpeg", "audio/iso.segment",
    ]);
    if (!allowedMediaTypes.has(contentType)) {
      response.destroy();
      return NextResponse.json({ error: "Jenis konten stream tidak didukung." }, { status: 415, headers });
    }
    const declaredLength = Number(response.headers["content-length"] || 0);
    if (declaredLength > MAX_SEGMENT_BYTES) {
      response.destroy();
      return NextResponse.json({ error: "Segmen stream melebihi batas ukuran." }, { status: 413, headers });
    }
    const passHeaders: Record<string, string> = { ...headers, "Content-Type": contentType };
    for (const name of ["content-length", "content-range", "accept-ranges"]) {
      const value = response.headers[name];
      if (value) passHeaders[name === "content-length" ? "Content-Length" : name === "content-range" ? "Content-Range" : "Accept-Ranges"] = String(value);
    }
    const source = Readable.toWeb(response) as ReadableStream<Uint8Array>;
    const reader = source.getReader();
    let transferred = 0;
    const limited = new ReadableStream<Uint8Array>({
      async pull(controller) {
        try {
          const part = await reader.read();
          if (part.done) { controller.close(); return; }
          transferred += part.value.byteLength;
          if (transferred > MAX_SEGMENT_BYTES) {
            await reader.cancel("Segment exceeds size limit");
            controller.error(new Error("Segmen stream melebihi batas ukuran."));
            return;
          }
          controller.enqueue(part.value);
        } catch (error) { controller.error(error); }
      },
      cancel(reason) { return reader.cancel(reason); },
    });
    return new Response(limited, { status, headers: passHeaders });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Stream tidak dapat diproses.";
    return NextResponse.json({ error: message }, { status: 502, headers });
  }
}
