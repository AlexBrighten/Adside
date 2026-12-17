# Adside Prospect Dashboard & Growth Audit Agent (Next.js)

Full Next.js (App Router + TypeScript + Tailwind CSS) port of the **Adside Prospect Dashboard** and **Adside Growth Audit Agent**.

## What Was Ported

1. **Interactive Prospect Dashboard (`/`)**
   - **Overview**: Disclosed Compensation Pool (`Check First` vs `Lean ≤60`), Start Here Queue, Cohort Map, Pricing Sensitivity quick calculator, Verified Job Links progress, and Homepage Sample Outreach Proof.
   - **Pipeline**: Search, multi-criteria Filter Popover, Sort modes, Kanban Board & 5-column Table view, inline link verification, and review status persistence (`localStorage`).
   - **Drafts**: Split queue & multi-touch outreach workbench (`Email 1`, `Email 2`, `Email 3`, `LinkedIn / X DM`), subject/body copy, profile & job URL audit badges, and notes persistence.
   - **Pricing & Signals**: Interactive 10%-of-spend & AI Agency pricing modeler, Role Scope Covered spotlight (`25%`–`100%`), interactive SVG scatter plot (`Posted Max Salary vs. Team Size`) with hover/focus tooltips, clickable Tech Stack bars, and modeled salary offset bars.
   - **AI Audits**: Live Adside Audit selector grid, detailed Bento forensics cards, **in-browser Live Audit Runner** (`POST /api/audits/run`), JSON import/reset, Markdown export (`/api/audits/[slug]/markdown`), and deep links to the Prospect Detail Drawer.
   - **CSV Import/Export & Drag-and-Drop**: Drop any shortlist CSV anywhere on the page or export filtered rows with review statuses and notes.

2. **Standalone Printable Audit Pages (`/audits` & `/audits/[slug]`)**
   - Portfolio Showcase Hub (`/audits`) and printable 1-page Bento audits (`/audits/mastra`, `/audits/conductor`, `/audits/blaxel`, `/audits/didit`, `/audits/harper`, plus any custom audits).

3. **TypeScript Audit Agent Engine (`src/lib/audit-agent/` & `scripts/adside-audit.ts`)**
   - Stage 1: Live site & GTM container (`gtm.js`) pixel forensics (`collectSiteAndPixels`).
   - Stage 2: LinkedIn Ad Library SSR scraping & `/company/{id}` namesake disambiguation (`collectLinkedinAds`).
   - Stage 3: Meta Graph API / verified snapshot / pixel forensics (`collectMetaAds`) & Google Ads Transparency (`collectGoogleAds`).
   - Stage 4: Gemini API (`GEMINI_API_KEY`) / OpenAI (`OPENAI_API_KEY`) structured JSON synthesis with 6 YC-benchmark deterministic fallback rules (`diagnoseCompany`).
   - Stage 5: Markdown, Bento HTML, and JSON catalog output (`saveAuditOutputs`).

## Running Locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Running the CLI Audit Agent

Run a single prospect audit and sync it into `data/portfolio_audit_results.json`:

```bash
npm run audit -- --url https://pointone.com --company PointOne --sync-dashboard
```

Re-run all 5 Batch Ventures portfolio audits (writes Markdown + HTML files to `audits/` and updates `data/portfolio_audit_results.json`):

```bash
npm run audit -- --portfolio-batch
```

Run live audits for all 30 companies in `data/shortlist.json` and merge them into `data/portfolio_audit_results.json`:

```bash
npm run audit -- --shortlist-batch
```

Output structured JSON for automation/n8n:

```bash
npm run audit -- --url https://composio.dev --company Composio --json
```

## Environment Variables

Copy `.env.example` to `.env.local`:

- `GEMINI_API_KEY` (or `GOOGLE_API_KEY`) — enables Gemini synthesis (`gemini-4-hydrogen` by default).
- `GEMINI_MODEL` — optional Gemini model override.
- `OPENAI_API_KEY` / `OPENAI_MODEL` — optional OpenAI fallback.
- `META_ACCESS_TOKEN` — optional Meta Ad Library Graph API token.
- `SERPAPI_API_KEY` — optional SerpApi key for live Google Ads Transparency Center and Meta Ad Library creative counts.
