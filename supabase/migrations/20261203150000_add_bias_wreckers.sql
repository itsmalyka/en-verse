-- People can have more than one bias wrecker. The old bias_wrecker column stays
-- so the previously deployed app keeps working; the app no longer reads it.
alter table public.profiles
  add column bias_wreckers text[] not null default '{}' check (cardinality(bias_wreckers) <= 7);

update public.profiles
  set bias_wreckers = array[bias_wrecker]
  where bias_wrecker <> '';

grant update (bias_wreckers) on public.profiles to authenticated;
