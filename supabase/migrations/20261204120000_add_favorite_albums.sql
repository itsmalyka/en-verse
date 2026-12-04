-- People can have more than one favorite album. The old favorite_album column
-- stays so the previously deployed app keeps working; the app no longer reads it.
alter table public.profiles
  add column favorite_albums text[] not null default '{}' check (cardinality(favorite_albums) <= 20);

update public.profiles
  set favorite_albums = array[favorite_album]
  where favorite_album <> '';

grant update (favorite_albums) on public.profiles to authenticated;
