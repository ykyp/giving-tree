# Feature Specification: Open the letter at Santa's postbox, and send the key to a phone number

**Feature Branch**: `018-letter-in-village` | **Created**: 2026-12-01 | **Status**: Draft

**Input**: "the opening link, can it be more visually appealing, inside the christmas village, to the santa post, and somehow open it there. also can the user type the senders telephone number and the app sends it instead"

## User Stories

### 1 - Santa opens the letter in the village (P1)

The key (`/s/<key>`) now opens the Christmas village instead of a plain page. The visitor arrives in the square
already walking to the red "Letters to Santa" postbox, with a line saying a letter is waiting there. At the postbox an
envelope with a wax seal rises out of it: "Maria has written to Santa. This year Santa is you, Tom." Tapping the
envelope (or "Open the letter") breaks the seal and the letter unfolds over the square, with a chime. Everything about
who may read it is unchanged from spec 017: loading the page opens nothing, the first phone to open it is the only one
that ever can, and the writer's own phone sees its own letter.

- If the visitor wanders off before opening, a button brings them back to the postbox.
- After reading: "Write your own letter" opens the writing desk there and then; "Walk around" leaves them in the village.
- Opened elsewhere, missing, or the writer's own phone: the same messages as before, shown at the postbox.
- A device with no 3D gets the plain page from spec 017, as does `/s/<key>?plain`.

### 2 - Send the key straight to a phone number (P1)

After posting, the writer can type their Santa's mobile number. The WhatsApp and Message buttons then open a chat
with that number, with the message and the key already written; one tap sends it from the writer's own phone.

- With a country code (`+357…` or `00357…`) both WhatsApp and Message go to the number. Without one, Message does and WhatsApp asks for the code.
- The number never leaves the phone: it is not sent to the site and not stored.

## Not in this version, and why

**The site sending the text message itself.** That needs a paid text-message provider and an account in the owner's
name, a sender name or number registered per country, and the site handling a third person's phone number (consent,
abuse by anyone who wants to text a stranger, and a change to the "no phone numbers, no emails" promise on the About
page). A message from the writer's own number is also more likely to be opened than one from an unknown sender. It is
the owner's decision; this version gets within one tap of it without any of that.

## Requirements

- **FR-001**: `/s/<key>` MUST load the tree the letter was posted on and walk to the postbox without any tap.
- **FR-002**: The words MUST NOT be requested or shown before "Open the letter"; the rules in spec 017 FR-003 to FR-005 are unchanged.
- **FR-003**: The phone number MUST stay on the device; no request may carry it.
- **FR-004**: The plain reading page MUST remain for devices without 3D.

## Tasks

- [x] T001 `src/main.jsx`: `/s/` opens the scene when 3D is available and `?plain` is absent, else the plain page
- [x] T002 `src/store.js`: `letter` state and `openLetterKey(token)`; route `/s/<key>`
- [x] T003 `src/pages/Letter.jsx`: split out `LetterBody` so the page and the village share it
- [x] T004 `src/ui/Overlay.jsx` and `page.css`: the envelope at the postbox, the waiting line, back-to-postbox, opening animation and chime
- [x] T005 `src/ui/ShareRow.jsx` and `src/ui/LetterDesk.jsx`: the phone number field and direct WhatsApp / Message links
- [x] T006 Tests, build, and a walk through in the browser at phone size
