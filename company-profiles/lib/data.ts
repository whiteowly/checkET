import awards from "@/data/awards.json";
import profiles from "@/data/profiles.json";
import type { Profile } from "./types";

export const PROFILES = profiles as Profile[];
export const getProfile = (slug: string) => PROFILES.find((p) => p.slug === slug);
export const mainFacts = (p: Pick<Profile, "facts">) => p.facts.filter((f) => f.section === "Main facts");

/** The newspaper cuts long names short, so drop the legal ending before searching for them. */
function tidy(n: string) {
  const s = n.replace(/\s*\b(PRIVATE\b.*|ONE MEMBER.*|P[./ ]?\s?L[./ ]?(\s?C?\.?)?|SHARE(\s+COM\w*)?|S[./]?\s?C\.?|\(ETH.*|COMPANY)$/i, "").trim() || n;
  return s.toLowerCase().replace(/(^|[\s\-/&(.])(\p{L})/gu, (_, a, b) => a + b.toUpperCase());
}
export type IndexItem = { name: string; am?: string; names: string[]; slug?: string; tag: string };
export const INDEX: IndexItem[] = [
  ...PROFILES.map((p) => ({ name: p.nameEn, am: p.nameAm, names: [p.nameEn, p.nameAm, ...p.aliases], slug: p.slug, tag: p.sector })),
  ...awards.filter((a) => !("slug" in a && a.slug)).map((a) => ({ name: tidy(a.name), names: [a.name], tag: `${a.award} taxpayer` })),
];
export const AWARD_COUNT = awards.length;
