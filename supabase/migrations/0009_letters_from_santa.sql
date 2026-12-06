-- Letters from Santa (specs/020-letters-from-santa): someone tells Santa what to say to a person, and it arrives
-- under Santa's name. `santa_name` holds the recipient for these. `reveal` = the helper is named on Christmas morning.
alter table letters add column if not exists kind text not null default 'to_santa' check (kind in ('to_santa', 'from_santa'));
alter table letters add column if not exists reveal boolean not null default false;
-- the reader's one-tap answer: Santa's three stamps, or three answers back to Santa
alter table letters drop constraint if exists letters_stamp_check;
alter table letters add constraint letters_stamp_check check (stamp in ('nice', 'see', 'hoho', 'thanks', 'believe', 'cookies'));
