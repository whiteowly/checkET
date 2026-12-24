import * as cheerio from "cheerio";

const TAVILY = process.env.TAVILY_BASE_URL ?? "https://api.tavily.com";
const GEMINI = process.env.GEMINI_BASE_URL ?? "https://generativelanguage.googleapis.com";

export class ServiceError extends Error {}
export function missingKeys() {
  const m: string[] = [];
  if (!process.env.TAVILY_API_KEY) m.push("web search");
  if (!process.env.GEMINI_API_KEY && !process.env.AI_API_KEY) m.push("AI");
  return m;
}
export type Hit = { url: string; title: string; content: string; raw_content?: string | null; published_date?: string | null };

export async function webSearch(query: string): Promise<Hit[]> {
  const r = await fetch(`${TAVILY}/search`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${process.env.TAVILY_API_KEY}` },
    body: JSON.stringify({ query, max_results: 7, search_depth: "basic", include_raw_content: "text", include_published_date: true }),
    signal: AbortSignal.timeout(20000),
  });
  if (!r.ok) throw new ServiceError(`Search service answered ${r.status}`);
  return (await r.json()).results ?? [];
}

function publicUrl(u: string) {
  try {
    const { protocol, hostname } = new URL(u);
    return /^https?:$/.test(protocol) && hostname.includes(".") && !/^[\d.]+$|^\[|\.(local|internal)$/.test(hostname);
  } catch { return false; }
}
/** Only used when the search service did not return the page's text. */
export async function readPage(url: string): Promise<string> {
  if (!publicUrl(url)) return "";
  const r = await fetch(url, { signal: AbortSignal.timeout(10000), headers: { "user-agent": "Mozilla/5.0 (company-profile research)" } });
  if (!r.ok || !/html|text/.test(r.headers.get("content-type") ?? "")) return "";
  const $ = cheerio.load((await r.text()).slice(0, 1_500_000));
  $("script,style,noscript,nav,footer,svg").remove();
  $("p,div,li,h1,h2,h3,h4,td,th,br").after(" ");
  return $("body").text().replace(/\s+/g, " ").trim();
}

async function once(prompt: string): Promise<Response> {
  const signal = AbortSignal.timeout(45000);
  if (process.env.AI_API_KEY)
    return fetch(`${process.env.AI_BASE_URL ?? "https://api.openai.com/v1"}/chat/completions`, {
      method: "POST", signal,
      headers: { "content-type": "application/json", authorization: `Bearer ${process.env.AI_API_KEY}` },
      body: JSON.stringify({ model: process.env.AI_MODEL, response_format: { type: "json_object" }, messages: [{ role: "user", content: prompt }] }),
    });
  const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  return fetch(`${GEMINI}/v1beta/models/${model}:generateContent`, {
    method: "POST", signal,
    headers: { "content-type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY! },
    body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: prompt }] }], generationConfig: { responseMimeType: "application/json" } }),
  });
}
/** Asks for JSON. Tries once more if the service is busy or the JSON is broken. */
export async function askJson(prompt: string): Promise<any> {
  let last = "";
  for (let i = 0; i < 2; i++) {
    try {
      const r = await once(prompt);
      if (!r.ok) {
        last = `AI service answered ${r.status}`;
        if (r.status !== 429 && r.status < 500) break;
        await new Promise((s) => setTimeout(s, 3000));
        continue;
      }
      const j = await r.json();
      const text: string = process.env.AI_API_KEY
        ? j.choices?.[0]?.message?.content ?? ""
        : (j.candidates?.[0]?.content?.parts ?? []).filter((p: any) => !p.thought).map((p: any) => p.text ?? "").join("");
      return JSON.parse(text.replace(/^\s*```(?:json)?|```\s*$/g, ""));
    } catch (e) { last = e instanceof SyntaxError ? "AI returned broken JSON" : "AI service did not answer"; }
  }
  throw new ServiceError(last);
}
