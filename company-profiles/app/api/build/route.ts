import { build, cacheKey } from "@/lib/pipeline";
import { missingKeys } from "@/lib/services";
import type { BuildEvent } from "@/lib/types";

export const maxDuration = 120;
const recent = new Map<string, number[]>();
const LIMIT = 30; // builds per hour from one address, to protect the free credits

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const name = typeof body?.name === "string" ? body.name.replace(/\s+/g, " ").trim() : "";
  const say = (message: string, status: number) => Response.json({ message }, { status });
  if (cacheKey(name).length < 2 || name.length > 100) return say("Type a company name, up to 100 characters.", 400);
  const missing = missingKeys();
  if (missing.length) return say(`Live building isn't set up yet. Missing key: ${missing.join(" and ")}.`, 503);
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ?? "local";
  const times = (recent.get(ip) ?? []).filter((t) => t > Date.now() - 3600_000);
  if (times.length >= LIMIT) return say("Too many builds in the last hour. Please try again later.", 429);
  recent.set(ip, [...times, Date.now()]);

  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(c) {
      const send = (e: BuildEvent) => { try { c.enqueue(enc.encode(JSON.stringify(e) + "\n")); } catch { /* visitor left */ } };
      try {
        const profile = await build(name, send);
        if (profile) send({ type: "done", profile });
      } catch (e) {
        console.error(e);
        send({ type: "error", message: "Something went wrong while building this profile. Please try again." });
      }
      try { c.close(); } catch { /* already closed */ }
    },
  });
  return new Response(stream, { headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store", "x-accel-buffering": "no" } });
}
