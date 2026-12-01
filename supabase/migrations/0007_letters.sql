-- Letters to Santa (specs/017-letters-to-santa). One writer, one reader: the first device to open a letter, never the
-- writer's own, is the only one that ever can. Devices are the scrambled numbers used everywhere else.
create table if not exists letters (
  token text primary key,
  tree text not null references trees(slug),
  from_name text not null check (char_length(from_name) between 1 and 12),
  santa_name text not null check (char_length(santa_name) between 1 and 12),
  body text not null check (char_length(body) between 1 and 600),
  device text not null,
  reader text,
  read_at bigint,
  status text not null default 'ok' check (status in ('ok', 'reported')),
  at bigint not null
);
create index if not exists letters_tree on letters (tree);
alter table letters enable row level security;

-- 1 February 2027: letters go with the rest.
create or replace function purge_personal() returns void language sql as $$ delete from wishes; delete from reminders; delete from sent_wishes; delete from letters; $$;

do $$ begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    revoke execute on function purge_personal() from public, anon, authenticated;
  end if;
end $$;
