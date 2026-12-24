import { notFound } from "next/navigation";
import { Count, Facts, Val } from "@/components/Facts";
import { getProfile, mainFacts, PROFILES } from "@/lib/data";

export const dynamicParams = false;
export const generateStaticParams = () => PROFILES.map(({ slug }) => ({ slug }));
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props) {
  return { title: getProfile((await params).slug)?.nameEn ?? "Company" };
}
export default async function Company({ params }: Props) {
  const p = getProfile((await params).slug);
  if (!p) notFound();
  const main = mainFacts(p), more = p.facts.filter((f) => f.section !== "Main facts");
  return (
    <main className="wrap">
      <div className="head">
        <h1>{p.nameEn}</h1>
        <p className="am" lang="am">{p.nameAm}</p>
        <p className="meta">{p.sector}. Researched by our team, {p.checkedOn}.</p>
        <Count facts={main} />
      </div>
      {p.conflicts.length > 0 && <>
        <h2>Where sources disagree</h2>
        <p className="lead">We show every version and do not pick one.</p>
        <Facts facts={p.conflicts.map((c) => ({ section: "", label: c.label, found: true, values: c.versions, comment: c.comment }))} />
      </>}
      <h2>Main facts</h2>
      <Facts facts={main} />
      {more.length > 0 && <><h2>More details</h2><Facts facts={more} /></>}
      <h2>Also not found</h2>
      <ul className="plain">{p.alsoNotFound.map((x) => <li key={x}>{x}</li>)}</ul>
      {p.rejected.length > 0 && <><h2>Checked and rejected</h2><ul className="plain">{p.rejected.map((x) => <li key={x}>{x}</li>)}</ul></>}
    </main>
  );
}
