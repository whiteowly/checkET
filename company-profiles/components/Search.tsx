"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import type { IndexItem } from "@/lib/data";
import { score } from "@/lib/names";

const buildUrl = (n: string) => `/build?name=${encodeURIComponent(n)}`;
export function Search({ index }: { index: IndexItem[] }) {
  const [q, setQ] = useState("");
  const router = useRouter();
  const typed = q.trim();
  const hits = useMemo(() => typed.length < 2 ? [] : index
    .map((x) => ({ x, s: score(typed, x.names) + (x.slug ? 0.01 : 0) }))
    .filter((h) => h.s > 0.5).sort((a, b) => b.s - a.s).slice(0, 6).map((h) => h.x), [typed, index]);
  const url = (h: IndexItem) => (h.slug ? `/company/${h.slug}` : buildUrl(h.name));
  return (
    <form className="search" role="search" onSubmit={(e) => { e.preventDefault(); if (typed.length > 1) router.push(hits[0] ? url(hits[0]) : buildUrl(typed)); }}>
      <input id="company" type="search" value={q} onChange={(e) => setQ(e.target.value)} maxLength={100} autoComplete="off"
        aria-label="Company name, in Amharic or English" placeholder="Company name, ወይም በአማርኛ" enterKeyHint="search" />
      {typed.length > 1 && (
        <ul className="hits">
          {hits.map((h) => (
            <li key={h.slug ?? h.names[0]}>
              <Link href={url(h)}>
                <span><b>{h.name}</b><small>{[h.am, h.tag].filter(Boolean).join(" · ")}</small></span>
                <span className={h.slug ? "go" : "go build"}>{h.slug ? "Open" : "Build profile"}</span>
              </Link>
            </li>
          ))}
          <li>
            <Link href={buildUrl(typed)}>
              <span><b>“{typed}”</b><small>{hits.length ? "Not the company you meant?" : "Not in our list yet. We can search public sources now."}</small></span>
              <span className="go build">Build profile</span>
            </Link>
          </li>
        </ul>
      )}
    </form>
  );
}
