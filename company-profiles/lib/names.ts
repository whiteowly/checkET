// Amharic has letters that sound the same and are swapped freely in spelling
// (ሐበሻ / ሀበሻ). Map each family to one form so both spellings match.
const FAMILIES: [string, string][] = [["ሐ", "ሀ"], ["ኀ", "ሀ"], ["ሠ", "ሰ"], ["ዐ", "አ"], ["ፀ", "ጸ"]];
function foldAmharic(s: string) {
  let out = "";
  for (const ch of s) {
    const c = ch.codePointAt(0)!;
    let mapped = ch;
    for (const [from, to] of FAMILIES) {
      const base = from.codePointAt(0)!;
      if (c >= base && c < base + 7) mapped = String.fromCodePoint(to.codePointAt(0)! + (c - base));
    }
    // ሃ and ኣ are common spellings of ሀ and አ
    out += mapped === "ሃ" ? "ሀ" : mapped === "ኣ" ? "አ" : mapped;
  }
  return out;
}
export function fold(s: string) {
  return foldAmharic(s.normalize("NFKC").toLowerCase())
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}
const LEGAL = new Set(("plc sc s c p l share company private limited co ltd the of and ethiopia ethiopian eth " +
  "አማ አ ማ ኃ የተ የግ ማህበር ማኅበር አክሲዮን").split(" ").map(fold));
export function coreTokens(name: string) {
  const all = fold(name).split(" ").filter(Boolean);
  const core = all.filter((t) => !LEGAL.has(t));
  return core.length ? core : all;
}
// "brewery" should match "breweries", so long words compare on their first letters.
const stem = (t: string) => (/^[a-z]+$/.test(t) && t.length > 6 ? t.slice(0, 5) : t);

/** True when every meaningful word of the name appears as a word in the text. */
export function mentions(text: string, name: string) {
  const words = fold(text).split(" ");
  return coreTokens(name).every((t) => {
    const s = stem(t);
    // Amharic adds letters to the front of words (የዳሽን), so allow a match inside the word.
    if (/[\u1200-\u137f]/.test(s)) return words.some((w) => w.includes(s));
    return words.some((w) => (s === t && s.length < 5 ? w === s : w.startsWith(s)));
  });
}
function distance(a: string, b: string) {
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++)
      row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = row;
  }
  return prev[b.length];
}
/** 0 = no match, 1 = exact. Accepts partial words and small typing errors. */
export function score(query: string, names: string[]) {
  const q = fold(query).split(" ").filter(Boolean);
  if (!q.length) return 0;
  let best = 0;
  for (const n of names) {
    const f = fold(n);
    if (f === q.join(" ")) return 1;
    const words = f.split(" ");
    let sum = 0;
    for (const t of q) {
      let s = 0;
      for (const w of words) {
        if (w === t) s = Math.max(s, 1);
        else if (w.startsWith(t)) s = Math.max(s, 0.9);
        else if (t.length > 3) {
          const d = distance(t, w);
          if (d <= (t.length > 6 ? 2 : 1)) s = Math.max(s, 0.75);
        }
      }
      if (!s) { sum = 0; break; }
      sum += s;
    }
    best = Math.max(best, (sum / q.length) * 0.98);
  }
  return best;
}
