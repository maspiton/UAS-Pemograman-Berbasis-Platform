# Portofolio Favorit admin

Kind: software — authenticated admin workspace, not a marketing landing page.

Design: Plus Jakarta Sans; Dark Slate `#1F2937`, Lime `#A3E635`, White and Light Gray `#F3F4F6`, matching `design.md`. Bento summary, search/program filter and varied-width horizontal portfolio cards. No marketing hero, decorative shaders, external stock portraits or invented production data.

Voice: factual academic Indonesian/English; short action labels and explicit loading, error, empty and filtered-empty states.

## Data and scope

- `GET /api/admin/favorites?search=&studyProgram=` lists the current administrator's favorites, total saved count, available programs and at most three latest Verified achievements per student.
- `DELETE /api/admin/favorites/:id` removes only the authenticated administrator's favorite association, not student records.
- Existing `student_portfolio_favorites.student_id` is a foreign key to `users`, without a student-role constraint; the administrator ID is used as the collection owner. No migration required. Student favorite endpoints and UI are unchanged.
- Both endpoints enforce admin authentication, bind SQL parameters, validate filters/IDs and omit certificate bytes.
- The existing `/portfolio/:nim` screen is opened in a new tab. Existing public/private rules remain unchanged; favoriting never grants access. Admin-only totals and saved lists may include private portfolios because administrators already have administrative access to all student records.
- This page lists/removes previously saved associations. It does not introduce a new Add Favorite action elsewhere, in accordance with the requested scope.

## Carousel

- Requested carousel is an explicit exception to the design skill's no-carousel recommendation.
- Three identical groups enable continuous right-to-left autoplay. Short collections repeat within each group to cover desktop widths. Duplicate cards are excluded from keyboard tab order and accessibility trees.
- Pause on hover, keyboard focus, dragging, confirmation and document hiding. Manual arrows and horizontal wheel/trackpad input defer autoplay for four seconds.
- Pointer dragging supports touch and mouse. Arrow keys work on the carousel region. A visible autoplay button persists the admin-specific preference in optional local storage.
- Reduced motion disables autoplay; native manual navigation remains available. Confirmation uses a native modal dialog with safe cancel focus and a lime accent. Failed deletion keeps the dialog and records available.

## Validation

Run `node --test frontend/test/adminFavorites.test.js` and `node --test backend/test/adminFavorites.test.js` from the project root.

Build isolated preview from `frontend`: `node node_modules/vite/bin/vite.js build --config test/admin-favorites.vite.config.js`. This configuration sets `envDir: false` so Vite does not load environment files. Synthetic preview data is never used by production.

No `.env` file is needed or modified. Live database, real saved portfolios/photos, private-portfolio access and native touch gestures require verification in the authenticated application. No database migration or external image stand-ins are introduced.

### Results from this implementation

- Frontend: 3 favorites tests and 2 admin navigation tests pass.
- Backend: 4 favorites tests pass.
- Isolated Vite build succeeds with `envDir: false`. The normal application build was not run to avoid implicit environment-file loading.
- Headless screenshots at 1440 and 390 reviewed. Mobile carousel intentionally shows clipped adjacent cards while moving, as requested.
- `GATE: OPEN 20 (rounds used up)`. No waivers. Open findings: `hero-fill`; `no-visual`; three `heading-scale` findings (summary label, card names, summary figure); `focus-ring` and `focus-visible` on the search input; `moment-none`; `hero-screen`; `one-section`; `one-heading`; five `container-edges` findings (workspace edges, React root, summary text and library labels); four `row-lines` findings (repeated cycles and clipped carousel edges); `container`. Most are marketing-layout constraints or the explicitly requested carousel. The search wrapper has a `:focus-within` ring, but the checker flags removal of the input's own outline; this finding remains open and has not been waived. Gate requested no further fix rounds.
- Copy-lint warnings, standalone layout checker and performance checker were not separately reviewed/run. Interactive UI behavior, Excel/printing (not part of this feature), live data and real device gestures were not verified by browser automation in this round.
- No assumed business facts, coined name, contact forms, canonical domain, photography stand-ins or client asset slots were introduced. Preview names/NIM/achievements are local test fixtures only.
