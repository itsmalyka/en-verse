-- How far through the welcome steps someone has saved, so they can pick up there.
alter table public.profiles
  add column onboarding_step smallint not null default 0
  check (onboarding_step between 0 and 20);

grant update (onboarding_step) on public.profiles to authenticated;
