# Feature Specification: The Santa moments

**Feature Branch**: `019-santa-moments` | **Created**: 2026-12-06 | **Status**: Draft

**Input**: "make the UX experience nicer, take a moment to be creative" — clarified: "was referring only to the Santa experience and opening the letter"

## User Stories

### 1 - Santa arrives at a postbox that is waiting for them (P1)

Someone opening a key starts a few steps from the "Letters to Santa" postbox, facing it, and is at it within two and
a half seconds however slowly the phone draws. While their letter is sealed, the postbox's slot glows and breathes.

### 2 - Opening is a moment (P1)

The envelope rises out of the postbox. Tapping it breaks the wax seal; the letter slides out and unfolds, a burst of
gold sparks goes up, a chime plays, and the words arrive a few at a time, all there within four seconds.

### 3 - Santa answers with a stamp (P1)

Under the letter Santa is asked for an answer and picks one of three stamps: "On the nice list", "I'll see what I can
do", "Ho ho ho!". It thumps onto the letter. The writer sees it at their desk ("Santa's answer: …") and on their own
copy of the letter. Santa can change the stamp. There is no free text, so nothing needs checking.

### 4 - Posting is a moment (P2)

After "Post my letter" the page folds into an envelope, the envelope drops into a red postbox, the postbox shakes and
puffs snow, and then the key appears. In the village a chime plays and the postbox's letter count goes up.

## Requirements

- **FR-001**: Only the device that opened a letter may stamp it; the stamp MUST be one of the three; anything else is refused.
- **FR-002**: The stamp MUST be visible only to the writer's device and the reader's device.
- **FR-003**: Every animation MUST be skipped under "reduce motion", leaving the same content.
- **FR-004**: Screen readers MUST get the letter as one sentence, not word by word.

## Tasks

- [x] T001 `supabase/migrations/0008_letter_stamp.sql`: `stamp` column on `letters`
- [x] T002 `stampLetter` in both repositories; `POST letter/{key}/stamp`; `stamp` in the answers to the writer and the reader; tests
- [x] T003 `src/three/Walk.jsx`: start by the postbox for a letter, and the two-and-a-half-second cap
- [x] T004 `src/three/World.jsx`: the glowing slot while a sealed letter waits
- [x] T005 `src/pages/Letter.jsx` and `page.css`: letter slides out, sparks, words arriving, the stamp picker and the stamp
- [x] T006 `src/ui/LetterDesk.jsx` and `page.css`: the posting animation; Santa's answer in "Your letters"
- [x] T007 Tests in memory and on Postgres, build, and a walk through in the browser at phone size
