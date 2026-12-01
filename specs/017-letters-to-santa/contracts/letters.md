# Contract: letters to Santa

## POST /api/letter

Body `{ tree?, from, santa, text }`. Answers `{ token }`. Errors: `400 bad_name`, `400 bad_letter` (empty or over 600),
`404 no_tree`, `410 frozen`, `429 slow_down` (more than 5 a day from one device).

## GET /api/letter/{token}

Answers `{ from, santa, tree: { slug, name }, state }` where `state` is
`mine` (the writer's device: also `text`, `readAt`), `sealed` (nobody has opened it), `open` (this device opened it:
also `text`) or `taken` (another device opened it). Never binds. `404 no_letter` if missing or reported.

## POST /api/letter/{token}/open

Binds the letter to this device if it is sealed, then answers `{ from, santa, text }`. Same answer again for the bound
device. `409 taken` for any other device. `400 own_letter` for the writer's device.

## POST /api/letter/{token}/report

Only the bound reader (`403 not_yours` otherwise). The letter becomes unreadable for everyone.

## GET /api/tree/{slug}

`counts` gains `letters`.

## Pages

`/santa`: public, indexable. `/s/{token}`: `noindex`, no referrer; title and description carry first names only.
