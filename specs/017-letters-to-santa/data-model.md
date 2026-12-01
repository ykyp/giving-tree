# Data model: letters to Santa

## letters

| Field | Rule |
|-------|------|
| token | primary key, 24 random characters: the key in `/s/<token>` |
| tree | the tree whose postbox it was posted in |
| from_name | 1 to 12 characters, first-name rules |
| santa_name | 1 to 12 characters, first-name rules |
| body | 1 to 600 characters |
| device | the writer's device (scrambled), never shown |
| reader | null until opened; then the opening device (scrambled), never shown |
| read_at | null until opened |
| status | `ok` or `reported` |
| at | when it was posted |

States: sealed (`reader` null) → opened (`reader` set) → optionally reported. Deleted by `purge_personal()` on 1 Feb 2027.

## On the writer's device

`localStorage['gt3-letters']`: `[{ token, santa, tree, at }]`, newest first, at most 20.
