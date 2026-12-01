# Tasks: Letters to Santa

## Phase 1: Rules and storage

- [x] T001 Add `supabase/migrations/0007_letters.sql`: table `letters` (fields and checks from data-model.md: `from_name` and `santa_name` 1 to 12 characters, `body` 1 to 600, `status in ('ok','reported')`), index on `tree`, row level security on, `purge_personal()` also deletes letters
- [x] T002 Letter methods in `server/repo-memory.js`: `postLetter`, `getLetter`, `openLetter` (atomic), `reportLetter`, and `letters` in `counts`
- [x] T003 The same in `server/repo-postgres.js`
- [x] T004 Routes in `server/app.js` per contracts/letters.md, limit `letter: 5 a day`
- [x] T005 `tests/server/letters.test.js`: post, sealed on GET, bind on open, second device refused, writer cannot bind, preview page does not bind and carries no words, report, limit, count

## Phase 2: US1 and US2, the desk and the reading page

- [x] T006 [US1] Words in `shared/copy.js`; `pages.santa` and `pages.letter` in `shared/shell.js`; page routes in `server/app.js`
- [x] T007 [US1] `src/ui/LetterDesk.jsx`: write → choose Santa → posted with ShareRow
- [x] T008 [US1] `src/pages/Santa.jsx` at `/santa` and the route in `src/main.jsx`
- [x] T009 [US2] `src/pages/Letter.jsx` at `/s/<key>`: sealed, open, taken, mine, missing; report with a confirm step
- [x] T010 [US1] `vercel.json`: rewrites for `/santa` and `/s/:token`, noindex and no-referrer for `/s/`; robots disallow `/s/`
- [x] T011 Styles in `page.css`

## Phase 3: US3, the ways in

- [x] T012 [US3] Postbox card in `src/ui/WalkHUD.jsx`: letter count and "Write a letter to Santa"
- [x] T013 [US3] The desk as a sheet in `src/ui/Overlay.jsx`; `santa` and `goToPostbox()` in `src/store.js`; `?at=post`
- [x] T014 [US3] "Write to Santa" on the post-ornament screens in `src/ui/Wishes.jsx`
- [x] T015 [US3] Home page band in `shared/shell.js` and `src/pages/Home.jsx`

## Phase 4: US4 and polish

- [x] T016 [US4] "Your letters" with opened state in `src/ui/LetterDesk.jsx`
- [x] T017 About page section on letters in `shared/shell.js`
- [x] T018 Run both test suites and the build; walk the flow in the browser at phone size
