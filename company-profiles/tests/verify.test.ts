import assert from "node:assert/strict";
import { test } from "node:test";
import { mentions, score } from "../lib/names";
import { problem, verify, type Page } from "../lib/verify";

const pages: Page[] = [{ id: 1, url: "https://news.example.com/a", title: "t", date: "1 Dec 2026",
  text: "Habesha Breweries said it employs 1,200 people in Debre Birhan. Call 0911 234 567. Habesha Cement opened a plant in Holeta. ሐበሻ ቢራ አዲስ ፋብሪካ ከፈተ።" }];
const names = ["Habesha Breweries", "ሐበሻ ቢራ"];
const good = { field: "staff", value: "1,200 people", quote: "it employs 1,200 people in Debre Birhan", page: 1, subject: "Habesha Breweries S.C." };

test("a real quote passes", () => assert.equal(problem(good, pages, names), null));
test("an invented quote is rejected", () => assert.match(problem({ ...good, quote: "it employs 1,200 staff across the country" }, pages, names)!, /not on the page/));
test("a changed number is rejected", () => assert.match(problem({ ...good, value: "2,100 people" }, pages, names)!, /number/));
test("a similar company is rejected", () => assert.match(problem({ field: "locations", value: "Plant in Holeta", quote: "Habesha Cement opened a plant in Holeta", page: 1, subject: "Habesha Cement" }, pages, names)!, /different company/));
test("a phone number is rejected", () => assert.match(problem({ ...good, field: "head_office", value: "0911 234 567", quote: "Call 0911 234 567." }, pages, names)!, /contact/));
test("a missing page is rejected", () => assert.match(problem({ ...good, page: 7 }, pages, names)!, /source page/));
test("nonsense from the AI does not crash", () => assert.equal(verify([{}, { field: 5, value: null }, { page: "x" }], pages, names, "today").rejected.length, 3));
test("missing facts are marked not found", () => {
  const { facts } = verify([good], pages, names, "today");
  assert.equal(facts.length, 20);
  assert.equal(facts.filter((f) => f.found).length, 1);
});
test("different answers are both kept", () => {
  const p = [...pages, { ...pages[0], id: 2, url: "https://b.example.com", text: "Habesha Breweries has 900 people today." }];
  const f = verify([good, { ...good, value: "900 people", quote: "Habesha Breweries has 900 people today", page: 2 }], p, names, "today").facts.find((x) => x.label === "Staff")!;
  assert.equal(f.values.length, 2);
  assert.match(f.comment, /different answers/);
});
test("Amharic spelling variants match", () => {
  assert.ok(mentions("የሀበሻ ቢራ ፋብሪካ", "ሐበሻ ቢራ"));
  assert.equal(score("ሀበሻ ቢራ", ["ሐበሻ ቢራ"]), 1);
});
test("search accepts a typing error but not another name", () => {
  assert.ok(score("Mesebo", ["Messebo Cement"]) > 0.5);
  assert.equal(score("Nyala Motors", ["Dangote Cement"]), 0);
});
test("brewery and breweries match, cement does not", () => {
  assert.ok(mentions("Habesha Brewery Share Company", "Habesha Breweries"));
  assert.ok(!mentions("Habesha Cement", "Habesha Breweries"));
});
test("a rejected phone number is never shown", () => {
  const { rejected } = verify([{ ...good, field: "head_office", value: "0911 234 567", quote: "Call 0911 234 567." }], pages, names, "today");
  assert.ok(!JSON.stringify(rejected).includes("0911"));
});
