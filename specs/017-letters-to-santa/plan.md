# Implementation Plan: Letters to Santa

**Branch**: `017-letters-to-santa` | **Date**: 2026-12-01 | **Spec**: [spec.md](spec.md)

## Summary

A `letters` table and four routes in the rules module; a writing desk component used both as a plain page (`/santa`)
and as a sheet inside the 3D square; a reading page (`/s/<key>`); the existing postbox point of interest gets a real
card; three ways in. No new dependencies.

## Technical Context

**Language/Version**: JavaScript (ES modules), Node 22 for tests
**Primary Dependencies**: React 18, the existing rules module `server/app.js`, both repositories
**Storage**: Supabase Postgres, new table `letters` (migration 0007); the memory repository mirrors it
**Testing**: `node --test`, in memory and on Postgres; the browser pane for the pages
**Constraints**: the words never leave the server except to the writer's device or the one bound reader; binding is atomic
**Scale/Scope**: about 350 lines

## Constitution Check

The constitution is still the unfilled template; the project's working rules hold: rules in `server/app.js`, both
repositories behave the same and are tested by the same suite, nothing private in logs or HTML.

## Design

**Data** (see [data-model.md](data-model.md)): `letters(token pk, tree, from_name, santa_name, body, device, reader, read_at, status, at)`.

**Routes** (see [contracts/letters.md](contracts/letters.md)): `POST letter`, `GET letter/{key}`, `POST letter/{key}/open`, `POST letter/{key}/report`, `GET page/s/{key}`, `GET page/santa`.

**Binding**: one statement, `update letters set reader = $device, read_at = $t where token = $key and reader is null and device <> $device`; then read the row and compare `reader` with the caller. Two phones racing cannot both win.

**Client**:

```text
src/ui/LetterDesk.jsx     the desk: write → choose Santa → posted, and "Your letters" (localStorage gt3-letters)
src/pages/Santa.jsx       /santa: the desk on the plain page backdrop
src/pages/Letter.jsx      /s/<key>: envelope → open → letter; taken, mine, missing states
src/ui/WalkHUD.jsx        postbox card: count, "Write a letter to Santa"
src/ui/Overlay.jsx        the desk as a sheet in the square (store.santa)
src/ui/Wishes.jsx         "Write to Santa" on the post-ornament screens: walks to the postbox
src/store.js              santa flag, goToPostbox(), ?at=post
shared/shell.js, copy.js  words, pages.santa, pages.letter, home page band, About section
vercel.json               /santa, /s/:key rewrites; noindex for /s/
```

**Why a desk component used twice**: writing inside the square keeps the scene loaded; the plain page is instant from
the home page and works where 3D does not.

## Phases

Tasks in [tasks.md](tasks.md). Server and tests first, then the two pages, then the ways in.
