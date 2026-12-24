"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { fold } from "@/lib/names";
import type { BuildEvent, LiveProfile, StepId } from "@/lib/types";
import { Count, Facts } from "./Facts";

const START: Record<StepId, string> = {
  names: "Find other spellings", search: "Search public pages", read: "Read the pages",
  extract: "Take out the facts", verify: "Check every quote against its page",
};
const IDS = Object.keys(START) as StepId[];
type Step = { state: "waiting" | "running" | "done"; text: string };
const fresh = () => Object.fromEntries(IDS.map((id) => [id, { state: "waiting", text: START[id] }])) as Record<StepId, Step>;

export function Builder({ name }: { name: string }) {
  const [steps, setSteps] = useState(fresh);
  const [profile, setProfile] = useState<LiveProfile | null>(null);
  const [error, setError] = useState("");
  const [secs, setSecs] = useState(0);
  const [busy, setBusy] = useState(false);
  const started = useRef(false);
  const key = `profile:${fold(name)}`;

  const run = useCallback(async () => {
    setSteps(fresh()); setProfile(null); setError(""); setSecs(0); setBusy(true);
    const t0 = Date.now(), timer = setInterval(() => setSecs(Math.round((Date.now() - t0) / 1000)), 500);
    let ended = false;
    const take = (e: BuildEvent) => {
      if (e.type === "step") setSteps((s) => ({ ...s, [e.id]: { state: e.state, text: e.text } }));
      else ended = true;
      if (e.type === "error") setError(e.message);
      if (e.type === "done") {
        setProfile(e.profile);
        try { localStorage.setItem(key, JSON.stringify(e.profile)); } catch { /* storage is optional */ }
      }
    };
    try {
      const r = await fetch("/api/build", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name }) });
      if (!r.ok || !r.body) throw new Error((await r.json().catch(() => null))?.message ?? "The server isn't answering. Please try again.");
      const reader = r.body.pipeThrough(new TextDecoderStream()).getReader();
      let buf = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += value;
        const lines = buf.split("\n");
        buf = lines.pop()!;
        for (const l of lines) if (l) take(JSON.parse(l));
      }
      if (!ended) setError("The connection stopped before the profile was finished. Please try again.");
    } catch (e) {
      setError(e instanceof TypeError ? "The connection was lost. Check your internet and try again." : (e as Error).message);
    }
    clearInterval(timer); setBusy(false);
  }, [name, key]);

  useEffect(() => {
    if (started.current || !name) return;
    started.current = true;
    try {
      const saved = localStorage.getItem(key);
      if (saved) { setProfile(JSON.parse(saved)); return; }
    } catch { /* build it again */ }
    void run();
  }, [name, key, run]);

  if (!name) return <div className="head"><h1>Which company?</h1><p className="lead">Go back and type a company name first.</p><Link className="btn" href="/">Search</Link></div>;
  return <>
    <div className="head">
      <h1>{name}</h1>
      <p className="meta" aria-live="polite">
        {profile ? `Built automatically from ${profile.pagesRead.length} public pages in ${profile.seconds} seconds, ${profile.builtAt}. Not yet checked by a person.`
          : busy ? `Building now, ${secs} seconds. This can take a minute or so.` : ""}
      </p>
      {profile && <Count facts={profile.facts} />}
    </div>
    {!profile && <ol className="steps">{IDS.map((id) => <li key={id} className={error && steps[id].state === "running" ? "waiting" : steps[id].state}>{steps[id].text}</li>)}</ol>}
    {error && <div className="err" role="alert"><p>{error}</p><div className="row"><button onClick={run}>Try again</button><Link className="btn" href="/">Search another name</Link></div></div>}
    {profile && <>
      <h2>Main facts</h2>
      <Facts facts={profile.facts} />
      <h2>What the check rejected</h2>
      <p className="lead">{profile.rejected.length ? "The AI suggested these, but they failed our checks, so they are not in the profile." : "Every fact the AI suggested passed our checks."}</p>
      {profile.rejected.length > 0 && <details><summary>Show {profile.rejected.length} rejected</summary>
        <ul className="plain">{profile.rejected.map((r, i) => <li key={i}><b>{r.reason}.</b> {r.label}: {r.value || "empty"}{r.url && <> (<a href={r.url} target="_blank" rel="noreferrer">page</a>)</>}</li>)}</ul></details>}
      <h2>Pages we read</h2>
      <ul className="plain">{profile.pagesRead.map((p) => <li key={p.url}><a href={p.url} target="_blank" rel="noreferrer">{p.title || p.url}</a></li>)}</ul>
      <p><button onClick={run}>Build again</button></p>
    </>}
  </>;
}
