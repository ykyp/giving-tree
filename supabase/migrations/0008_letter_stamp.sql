-- Santa's answer to a letter: one of three stamps, chosen by the one person who opened it (specs/019-santa-moments).
-- No free text, so there is nothing to check.
alter table letters add column if not exists stamp text check (stamp in ('nice', 'see', 'hoho'));
