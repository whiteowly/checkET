import type { Metadata } from "next";
import { Builder } from "@/components/Builder";

export const metadata: Metadata = { title: "Build a profile" };
export default async function BuildPage({ searchParams }: { searchParams: Promise<{ name?: string | string[] }> }) {
  const n = (await searchParams).name;
  const name = (Array.isArray(n) ? n[0] : n ?? "").trim().slice(0, 100);
  return <main className="wrap"><Builder key={name} name={name} /></main>;
}
