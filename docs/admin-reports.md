# Statistik & Laporan admin

Kind: software — authenticated admin workspace, not a marketing landing page.

Design: existing Plus Jakarta Sans, Dark Slate, Lime, White and Light Gray from `design.md`. Five summary cards (one dark, two lime, two white), consistent edges, native keyboard controls and reduced-motion support. Marketing hero/effects/full-screen sections intentionally omitted to keep report data accessible.

Voice: factual academic Indonesian/English; concise labels, explicit empty/error states, no invented production statistics.

## Data rules

- `GET /api/admin/reports`: paginated report rows and filtered chart/ranking aggregates in one SQL snapshot.
- `GET /api/admin/reports/all`: all matching rows for XLSX export or browser print; admin authentication required on both routes.
- Filters: program, category, year, inclusive start/end dates. Combined filters intersect.
- Registered students and program counts follow the program filter. Achievement counts and ranking follow all filters. Category/program totals count represented, non-empty values; missing programs remain visible as “Belum diisi”.
- Ranking: top ten students with Verified achievements; count descending, then name and NIM for deterministic ties.
- Certificates and other document bytes are never included.
- ExcelJS is lazy-loaded for real `.xlsx` output. NIM stays text and user content is not converted to formulas.
- Print fetches all filtered rows and builds a separate document with text nodes, repeated table headers and landscape A4 styling. Browser print can save as PDF.

## Testing

`node --test backend/test/adminReports.test.js`

`node --test frontend/test/adminReports.test.js`

Isolated visual fixture: `frontend/test/admin-reports-review.html`, built with `frontend/test/admin-reports.vite.config.js` (`envDir: false`). Fixtures are synthetic and never loaded by the production app.

No environment file or database schema change is required by this feature. Live database and physical printer/browser PDF output need verification in the user's authenticated environment.

## Bento refinement

- Summary cards are isolated in `ReportSummary.jsx`: one Dark Slate, two Lime, two White, with a calculated verification share.
- `ReportRanking.jsx` presents student name, NIM, program, Verified count and rank. Only the existing API determines the ranking.
- `ReportRecap.jsx` switches between program and year aggregates without fetching partial/paginated table rows. Percentages use the complete filtered aggregate total.
- Category legends include percentages. Year bars share a zero-based numeric axis; maximum bars use Lime.
- Date-range errors appear beside the end-date field and move keyboard focus to that field.
- Responsive cards stack at phone widths; desktop charts use complementary 5:7 / 7:5 proportions.

Validation: frontend report tests (3) and backend report tests (4) pass; isolated preview and application build complete. Vite warns about large chunks, including the lazy-loaded ExcelJS dependency. Live database, generated Excel download, physical printing and interactive browser flows have not been verified in this round.

Visual review: headless screenshots generated at 1440 and 390. Skill gate reports `GATE: FAIL 36 (round 2 of 3)`; no waivers added. Open finding IDs: `hero-fill`, `flush`, `placeholder`, `overlap-text`, `cut-text`, `no-visual`, `card-family`, `heading-scale`, `section-tile`, `moment-none`, `hero-screen`, `one-section`, `one-heading`, `container-edges`, `row-lines`, `split-pair`, `container`. Most describe landing-page rules incompatible with this admin brief (full-screen hero/sections, decorative moments, uniform card fills, stats smaller than headings); other detections include synthetic fixture NIM, donut-center text, bar labels outside bars, and scrollable ranking content. These findings remain open, not a gate pass.

No photographs, external image stand-ins, invented production figures, contact forms or canonical domain are introduced. The existing review fixture remains synthetic and separate from production.
