// The same 20 main facts for every profile, researched or built live.
export const FIELDS = {
  name_en: "English name", name_am: "Amharic name", company_type: "Company type", founded: "Founded or opened",
  activity: "What it does", products: "Products or brands", owner: "Owner", group: "Group it belongs to",
  leader: "Top leader", board: "Board members", head_office: "Head office", locations: "Factories or branches",
  staff: "Staff", capacity: "Size or capacity", revenue: "Revenue", market_share: "Market share",
  news: "Latest news", hiring: "Latest hiring", tax_award: "Taxpayer award", risk: "Risk to know about",
} as const;
export type FieldId = keyof typeof FIELDS;
// Fields where two different values mean the sources may disagree.
export const SINGLE: FieldId[] = ["founded", "leader", "head_office", "staff", "revenue", "market_share", "company_type"];
