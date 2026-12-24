# Ethiopian company profiles

DevFest Addis 2026 Hackathon, Challenge 03. Search a company in Amharic or English and get a profile where every fact links to its source. If there is no profile yet, the site builds one live from public pages.

## Run it

You need Node.js 20.9 or newer.

1. Open a terminal in this folder and run `npm install`
2. Copy `.env.example` to `.env.local`
3. Put two free keys in `.env.local`:
   - Web search: https://app.tavily.com
   - AI: https://aistudio.google.com
4. Run `npm run dev` and open http://localhost:3000

Search and the 10 researched profiles work without keys. "Build profile" needs both.

`npm test` runs the checks on the fact verifier.

## Put it online

1. Push this folder to a public GitHub repository. `.env.local` is already ignored, so your keys stay out.
2. On https://vercel.com, import the repository.
3. Under Environment Variables, add `TAVILY_API_KEY` and `GEMINI_API_KEY`, then deploy.

## How a live build works

1. **Spellings** (`lib/pipeline.ts`): AI suggests English and Amharic spellings. They only widen the search and are never shown as facts.
2. **Search**: four searches run at the same time. Social sites that need a login are skipped.
3. **Read**: pages that never name the company are dropped.
4. **Extract**: AI returns facts, each with an exact quote and page number.
5. **Verify** (`lib/verify.ts`): plain code, no AI. A fact is rejected if:
   - its quote is not on the page
   - a number in it is not in the quote
   - it is about a different company
   - it contains a phone number or email address

**Design choice:** AI proposes, code decides. We did not use a second AI call as the checker, because it can make the same kind of mistake and we could not explain its decisions.

**What the check cannot do:** it proves the sentence exists on the page. It does not prove the AI understood it. Live profiles are labelled "Not yet checked by a person".

**When something fails:** one failed search or group of pages does not stop the build. If a whole service is down, the visitor sees a plain message and a "Try again" button.

## Data

- `data/profiles.json`: 10 companies researched by our team, 24 December 2026
- `data/awards.json`: 243 companies from the Ministry of Revenues newspaper, issue 190. It is an award list, not a ranking.

## Known limits

- Live profiles are saved only in the visitor's own browser. A shared database is the next step.
- Researched facts link to their page but do not have the exact quote yet.
- PDF files are read only when the search service returns their text.

## AI tools used

The first version of this code was written with Claude on 24 December 2026, during the hackathon, from our brief and our own research. Add here what your team changed, checked and corrected.
