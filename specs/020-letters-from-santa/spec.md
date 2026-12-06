# Feature Specification: A letter from Santa

**Feature Branch**: `020-letters-from-santa` | **Created**: 2026-12-06 | **Status**: Draft

**Input**: "make a version which a user will write a letter for a wish to a person and then the santa will send it to the person. so the letter is actually coming from santa. come up with santa ux too"

## The idea

The postbox works both ways. As well as writing *to* Santa, anyone can ask Santa to write *to someone*: they tell
Santa what to say, Santa signs it, and the person receives a letter from the North Pole. The writer is Santa's helper
and stays in the background: secret for good, or named on Christmas morning, as they choose.

## User flow

```text
SANTA'S HELPER (the writer)                                THE PERSON IT IS FOR
1  Postbox card, home page or /santa?write=from:
   "Ask Santa to write to someone"
2  "Who should Santa write to?" → a first name
3  "What should Santa say?" → the letter, starting
   "Dear Tom,". Three starters to tap if stuck. It is
   shown on Santa's own paper as it is written.
4  "Should Tom ever know it was you?"
   · Keep it Santa's secret
   · Tell Tom on Christmas morning
5  "Send it to the North Pole" → it flies off; Santa signs
6  "Santa has signed it. Now deliver it for him."           7  Opens the link: the village, a few steps from
   The key, with a message already written in Santa's          the postbox, which is wearing Santa's hat.
   voice, to send or to leave where Tom will find it.          "Santa has left a letter for you, Tom."
                                                             8  A red envelope with a gold seal rises. Tap:
                                                                sleigh bells, the letter unfolds on North Pole
                                                                paper, signed "Santa Claus".
9  At the desk, "Your letters" shows                         9  Answers Santa with one tap: "Thank you, Santa!",
   "Tom opened it · Tom's answer: Thank you, Santa!"            "I knew you were real", "I'll leave cookies out".
                                                             10 If the helper chose it: "On Christmas morning
                                                                you will find out who helped Santa", and from
                                                                then on, "Santa's helper was Maria."
```

## Santa's side of the experience

- **Santa's paper**: cream parchment with a red-and-gold letterhead, "From the desk of Santa Claus · North Pole", the date as "the 6th of December", a flourished "Santa Claus" signature and a gold wax seal.
- **Santa's envelope**: red, gold seal, a North Pole postmark; it rises out of the postbox like any letter.
- **Santa's hat on the postbox** while a letter from him is waiting, so the place itself says who it is from.
- **Sleigh bells** instead of the usual chime when the seal breaks.
- **Santa never says it wrong**: words the site's check would stop are refused at the desk ("Santa wouldn't say that"), since this letter arrives under Santa's name.

## Requirements

- **FR-001**: A letter from Santa has the helper's first name, the recipient's first name, 1 to 600 characters, and a choice: secret or revealed.
- **FR-002**: The helper's name MUST NOT appear in the link's page, preview, or any answer to a device other than the helper's own, unless the helper chose to be revealed and Christmas morning (24 Dec 10:00 UTC, as for wishes) has come.
- **FR-003**: Opening rules are those of spec 017: looking opens nothing; the first device to open it, never the helper's, is the only reader; the reader may report it, which destroys it.
- **FR-004**: Text that fails the site's word check MUST be refused when posting.
- **FR-005**: The reader may answer with one of three fixed answers; the helper sees it.
- **FR-006**: Both kinds of letter share the limit of five a day per device and are deleted on 1 February 2027.

## Honest limits

- **The site does not deliver the letter.** The helper sends the key themselves, so a message from their own phone shows who passed it on. The desk says so and suggests leaving the link where the person will find it, or asking someone else to pass it on. Delivery by the site (a text from "Santa") needs a paid message provider and the owner's decision, as recorded in spec 018.
- Secret means the site never shows the name. It cannot stop the helper telling.

## Tasks

- [x] T001 `supabase/migrations/0009_letters_from_santa.sql`: `kind` and `reveal` on `letters`; three more allowed answers
- [x] T002 Both repositories and `server/app.js`: post, look, open and answer for `kind: 'from'`; the name rule in FR-002; the word check; `pages.letter` for Santa's letters
- [x] T003 `tests/server/letters.test.js`: secrecy before and after Christmas, reveal, refusal of flagged words, answers per kind
- [x] T004 `src/ui/LetterDesk.jsx`: two desks behind one switch; the four steps for Santa's letter; Santa's paper as a live preview
- [x] T005 `src/pages/Letter.jsx`, `page.css`: Santa's envelope, paper, signature, answers, the helper line
- [x] T006 `src/three/World.jsx`: Santa's hat on the postbox; `src/ui/Overlay.jsx`: sleigh bells, the waiting line
- [x] T007 Ways in: postbox card, `/santa?write=from`, the home page band; About page words
- [x] T008 Both test suites, the build, and a walk through at phone size
