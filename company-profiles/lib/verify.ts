import { FIELDS, SINGLE, type FieldId } from "./fields";
import { fold, mentions } from "./names";
import type { Fact, Rejected, Value } from "./types";

export type Page = { id: number; url: string; title: string; text: string; date: string };
export type RawFact = { field?: unknown; value?: unknown; quote?: unknown; page?: unknown; subject?: unknown; as_of?: unknown };

export const flat = (s: string) =>
  s.normalize("NFKC").replace(/[\u2018\u2019\u02bc]/g, "'").replace(/[\u201c\u201d]/g, '"')
    .replace(/[\u2010-\u2015]/g, "-").replace(/\s+/g, " ").trim().toLowerCase();
const numbers = (s: string) =>
  (s.replace(/(\d)[, ](?=\d{3}\b)/g, "$1").match(/\d+(?:\.\d+)?/g) ?? []).map((n) => String(Number(n)));
const PHONE = /(?:\+?251[\s-]?\d|\b0[79]\d)[\d\s-]{6,}/;
const EMAIL = /[^\s@]+@[^\s@]+\.[a-z]{2,}/i;
const CONTACT = "Contains contact details";
const amharic = (s: string) => /[\u1200-\u137f]/.test(s);

/** Plain code, no AI: returns the reason a fact must be rejected, or null if it passes. */
export function problem(f: RawFact, pages: Page[], names: string[]): string | null {
  const value = String(f.value ?? "").trim();
  const quote = String(f.quote ?? "").trim();
  if (!Object.hasOwn(FIELDS, String(f.field))) return "Unknown type of fact";
  if (!value || value.length > 320 || /^(not found|unknown|n\/?a|none)$/i.test(value)) return "No usable value";
  if (PHONE.test(value) || EMAIL.test(value) || PHONE.test(quote) || EMAIL.test(quote)) return CONTACT;
  const page = pages.find((p) => p.id === Number(f.page));
  if (!page) return "No source page";
  if (quote.length < (amharic(quote) ? 6 : 12)) return "Quote is too short to prove anything";
  if (!flat(page.text).includes(flat(quote))) return "Quote is not on the page";
  if (!names.some((n) => mentions(String(f.subject ?? ""), n))) return "About a different company";
  const inQuote = numbers(quote);
  if (numbers(value).some((n) => !inQuote.includes(n))) return "A number is not in the quote";
  if (amharic(value) === amharic(quote)) {
    const words = fold(value).split(" ").filter((w) => w.length > 3);
    const q = fold(quote);
    if (words.length && !words.some((w) => q.includes(w.slice(0, 5)))) return "Quote does not support the value";
  }
  return null;
}
const host = (u: string) => new URL(u).hostname.replace(/^www\./, "");

export function verify(raw: RawFact[], pages: Page[], names: string[], today: string) {
  const rejected: Rejected[] = [];
  const kept = new Map<FieldId, Value[]>();
  for (const f of raw) {
    const why = problem(f, pages, names);
    const page = pages.find((p) => p.id === Number(f.page));
    const id = String(f.field) as FieldId;
    if (why || !page) {
      rejected.push({ label: Object.hasOwn(FIELDS, id) ? FIELDS[id] : "Other", value: why === CONTACT ? "hidden" : String(f.value ?? "").slice(0, 200), reason: why ?? "No source page", url: page?.url ?? "" });
      continue;
    }
    const value = String(f.value).trim();
    const source = { name: host(page.url), url: page.url, date: page.date || `undated page, read ${today}`, quote: String(f.quote).trim() };
    const list = kept.get(id) ?? [];
    const same = list.find((v) => fold(v.value) === fold(value));
    if (same) { if (!same.sources.some((s) => s.url === source.url)) same.sources.push(source); }
    else list.push({ value, note: f.as_of ? `As of ${String(f.as_of).slice(0, 40)}` : "", sources: [source] });
    kept.set(id, list);
  }
  const facts: Fact[] = (Object.keys(FIELDS) as FieldId[]).map((id) => {
    const values = (kept.get(id) ?? []).sort((a, b) => b.sources.length - a.sources.length).slice(0, 4);
    return {
      section: "Main facts", label: FIELDS[id], found: values.length > 0, values,
      comment: values.length > 1 && SINGLE.includes(id) ? "Sources give different answers. All are shown." : "",
    };
  });
  return { facts, rejected };
}
