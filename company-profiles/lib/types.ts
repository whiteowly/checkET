export type Source = { name: string; url: string; date: string; quote?: string };
export type Value = { value: string; note: string; sources: Source[] };
export type Fact = { section: string; label: string; found: boolean; values: Value[]; comment: string };
export type Conflict = { label: string; versions: Value[]; comment: string };
export type Profile = {
  slug: string; nameEn: string; nameAm: string; sector: string; aliases: string[];
  facts: Fact[]; conflicts: Conflict[]; alsoNotFound: string[]; rejected: string[]; checkedOn: string;
};
export type Rejected = { label: string; value: string; reason: string; url: string };
export type LiveProfile = {
  name: string; builtAt: string; seconds: number; facts: Fact[]; rejected: Rejected[]; pagesRead: { url: string; title: string }[];
};
export type StepId = "names" | "search" | "read" | "extract" | "verify";
export type BuildEvent =
  | { type: "step"; id: StepId; state: "running" | "done"; text: string }
  | { type: "done"; profile: LiveProfile }
  | { type: "error"; message: string };
