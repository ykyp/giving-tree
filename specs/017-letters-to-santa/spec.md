# Feature Specification: Letters to Santa

**Feature Branch**: `017-letters-to-santa` | **Created**: 2026-12-01 | **Status**: Draft

**Input**: "allow the user to send a letter to santa too, and only a specific person will be able to read the letter to santa. come up with a user flow. consider navigating to the letters to santa area. implement with sdd"

## The idea

The square already has a red postbox signed "Letters to Santa". It becomes real. Anyone can write a letter to Santa
and post it. Santa needs a helper, so the writer names one person to be Santa this year and sends that person the key
to the postbox. Only that person can open the letter. It is the classic letter to Santa that somebody who loves you
quietly reads, made honest about who that somebody is.

## User flow

```text
WRITER                                                     SANTA (one named person)
1  Gets to the postbox:
   a. home page → "Write to Santa"            (straight to the desk)
   b. in the square → sign "Letters to Santa" (walks you to the postbox, card → "Write a letter")
   c. after hanging an ornament → "Write to Santa" (same walk)
   d. the address /santa
2  Writes: "Dear Santa, …" (up to 600 characters), signs a first name
3  Chooses Santa: "Who is Santa this year?" → one first name
4  Posts it. Sees: "Posted. Now give Tom the key."
5  Sends the key (a private link) with WhatsApp, Telegram,   6  Opens the link: an envelope, "Maria has written
   Messages, email or copy.                                     to Santa. This year Santa is you, Tom."
                                                             7  Taps "Open the letter". From that moment the
                                                                letter belongs to that phone: nobody else can
                                                                open it, not even with the same link.
8  At the desk, "Your letters" shows                         8  Reads it. Can report it if it should not have
   "Tom has opened it" once he has.                             been sent, which destroys it for everyone.
```

## User Stories

### 1 - Write and post a letter (P1)

A visitor reaches the writing desk, writes to Santa, signs, names their Santa and posts. They are given a private
link, the key, and the usual ways to send it. They are told plainly that the first person to open it is the only one
who ever can, so it should go to that one person only.

### 2 - Only the named person can read it (P1)

Opening the link shows a sealed envelope with both first names and nothing of the letter. The letter is released
only when the person taps "Open the letter", and is then bound to the device that tapped. Any other device with the
same link is told the letter has already been opened by its Santa. Link-preview fetchers and anyone merely loading
the page never see the words and never use up the opening. The writer's own device can always re-read its own letter
and can never use up the opening.

### 3 - Getting to the letters area (P1)

The home page offers "Write to Santa". In the square, the "Letters to Santa" sign walks the visitor to the postbox,
where a card says how many letters this tree's postbox holds and offers "Write a letter to Santa". The screens after
hanging an ornament offer the same walk. `/santa?at=<tree>` can be bookmarked and shared; `/t/<tree>?at=post` opens
the square already walking to the postbox.

### 4 - The writer knows it arrived (P2)

On the device that wrote them, the desk lists "Your letters": who Santa is for each, whether it has been opened, and
"Send the key again".

## Requirements

- **FR-001**: A letter has the writer's first name, Santa's first name, and 1 to 600 characters of text. Names follow the existing first-name rules.
- **FR-002**: Posting returns a key: an unguessable link at `/s/<key>`. The words MUST NOT appear in the page's HTML, title, description or preview picture.
- **FR-003**: `GET` of a letter MUST NOT release the words (except to the writer's own device) and MUST NOT bind it. Only an explicit "open" does, and it binds the letter to the first device that is not the writer's.
- **FR-004**: After binding, every other device MUST be refused the words, permanently.
- **FR-005**: The bound reader MAY report the letter; a reported letter MUST be unreadable by everyone afterwards, including the writer.
- **FR-006**: A device may post at most 5 letters a day. No letters after the tree freezes on 1 January.
- **FR-007**: Letters are deleted with everything else on 1 February 2027.
- **FR-008**: The tree's public counts gain the number of letters posted; nothing else about letters is public.
- **FR-009**: The postbox card, the home page and the post-ornament screens MUST each lead to the desk in at most two taps.
- **FR-010**: The About page MUST say what is kept for a letter and who can read it.

## Decisions and their reasons

- **"A specific person" without accounts**: the site has no sign-in, so the person is whoever the writer hands the key to, enforced as "the first device to open it, and no other". That is the strongest promise the site can keep, and the page says it in those words.
- **No word check on letters**: a letter has exactly one reader, chosen by the writer, who can destroy it. Holding private letters for a stranger on the team to read would be worse than the problem.
- **No reply from Santa in this version**: the opened state is the acknowledgement. A reply is a natural next step.
- **Adults**: the site is for adults; this is a game between grown-ups (or a parent writing with a child at their side).

## Success Criteria

- **SC-001**: From the home page, a letter can be posted and its key shared in under two minutes.
- **SC-002**: A second device opening the same key never receives the words (tested).
- **SC-003**: A page fetch of `/s/<key>` by a preview robot leaves the letter unopened (tested).
- **SC-004**: All existing tests still pass, in memory and on Postgres.

## Assumptions

- One Santa per letter. To write to two people, write two letters.
- If Santa opens it on one phone and later wants it on another, they cannot; this is the price of the promise.
- Clearing the browser's storage loses the "Your letters" list (not the letters). The writer keeps the key they sent.
