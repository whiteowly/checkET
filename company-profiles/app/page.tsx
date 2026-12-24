import Link from "next/link";
import { Ticks } from "@/components/Facts";
import { Search } from "@/components/Search";
import { AWARD_COUNT, INDEX, mainFacts, PROFILES } from "@/lib/data";

export default function Home() {
  return (
    <main>
      <section className="hero">
        <div className="wrap">
          <h1>Check an Ethiopian company before you do business</h1>
          <p>Search in Amharic or English. Every fact links to its source, and gaps are shown as gaps.</p>
          <Search index={INDEX} />
        </div>
      </section>
      <div className="wrap">
        <h2>Researched profiles</h2>
        <p className="lead">Each bar has 20 main facts. A filled block is a fact with a source. An empty block was not found.</p>
        <ul className="list">
          {PROFILES.map((p) => {
            const f = mainFacts(p);
            return (
              <li key={p.slug}>
                <Link href={`/company/${p.slug}`}>
                  <span><b>{p.nameEn}</b><small>{p.nameAm} · {p.sector}</small></span>
                  <span><Ticks facts={f} /><small>{f.filter((x) => x.found).length} of {f.length} found</small></span>
                </Link>
              </li>
            );
          })}
        </ul>
        <h2>Any other company</h2>
        <p className="lead">Search also covers {AWARD_COUNT} companies on the Ministry of Revenues’ platinum and gold taxpayer award list for 2017 E.C. If a company has no profile yet, choose “Build profile” and we search public sources while you watch.</p>
      </div>
    </main>
  );
}
