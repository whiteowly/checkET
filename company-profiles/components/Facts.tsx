import type { Fact, Value } from "@/lib/types";

const CAN_GO_STALE = ["Owner", "Group it belongs to", "Top leader", "Staff", "Size or capacity", "Revenue", "Head office"];
/** Year the fact describes: from its note if it has one, otherwise from its newest dated source. */
function yearOf(v: Value) {
  const years = (s: string) => (s.match(/\b(?:19|20)\d\d\b/g) ?? []).map(Number);
  const note = years(v.note);
  if (note.length) return Math.max(...note);
  const dated = v.sources.filter((s) => !/undated/.test(s.date)).flatMap((s) => years(s.date));
  return dated.length && dated.length === v.sources.length ? Math.max(...dated) : null;
}
export function Val({ v, label }: { v: Value; label: string }) {
  const y = CAN_GO_STALE.includes(label) ? yearOf(v) : null;
  const quotes = v.sources.filter((s) => s.quote);
  return (
    <div className="val">
      <b>{v.value}</b>{y && y <= new Date().getFullYear() - 3 ? <span className="old">Old: {y}</span> : null}
      {v.note && <div className="note">{v.note}</div>}
      <div className="src">
        {v.sources.map((s, i) => <span key={i}><a href={s.url} target="_blank" rel="noreferrer">{s.name}</a>, {s.date}</span>)}
      </div>
      {quotes.length > 0 && (
        <details>
          <summary>See the proof</summary>
          {quotes.map((s, i) => <blockquote key={i}>“{s.quote}”</blockquote>)}
        </details>
      )}
    </div>
  );
}
export function Facts({ facts }: { facts: Fact[] }) {
  return (
    <dl className="facts">
      {facts.map((f, i) => (
        <div key={i}>
          <dt>{f.label}</dt>
          <dd>
            {f.found ? f.values.map((v, j) => <Val key={j} v={v} label={f.label} />) : <span className="none">Not found</span>}
            {f.comment && <div className="say">{f.comment}</div>}
          </dd>
        </div>
      ))}
    </dl>
  );
}
export function Ticks({ facts }: { facts: Fact[] }) {
  return <span className="ticks" aria-hidden="true">{facts.map((f, i) => <i key={i} className={f.found ? "" : "no"} />)}</span>;
}
export const Count = ({ facts }: { facts: Fact[] }) => (
  <div className="count"><Ticks facts={facts} /><span>{facts.filter((f) => f.found).length} of {facts.length} main facts found</span></div>
);
