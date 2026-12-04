-- One profile per account. Details are filled in on the welcome screen after sign-up.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text check (char_length(display_name) between 1 and 50),
  username text unique check (username ~ '^[a-z0-9_]{3,20}$'),
  avatar text not null default 'preset:cat' check (char_length(avatar) <= 100),
  accessory text not null default 'none' check (char_length(accessory) <= 20),
  color text not null default '#c4b5fd' check (color ~ '^#[0-9a-f]{6}$'),
  badge text check (char_length(badge) <= 40),
  biases text[] not null default '{}' check (cardinality(biases) <= 7),
  bias_wrecker text check (char_length(bias_wrecker) <= 30),
  favorite_album text check (char_length(favorite_album) <= 60),
  favorite_era text check (char_length(favorite_era) <= 30),
  favorite_songs text[] not null default '{}'
    check (cardinality(favorite_songs) <= 3 and char_length(array_to_string(favorite_songs, '')) <= 180),
  interests text[] not null default '{}' check (cardinality(interests) <= 12),
  onboarded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Signed-in users can see profiles and change only their own. Rows are created
-- by the trigger below and removed with the account, so no insert/delete access.
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (
  display_name, username, avatar, accessory, color, badge, biases, bias_wrecker,
  favorite_album, favorite_era, favorite_songs, interests, onboarded_at
)
  on public.profiles to authenticated;

create policy "Signed-in users can read profiles"
  on public.profiles for select
  to authenticated
  using (true);

create policy "Users can update their own profile"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id) values (new.id);
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Accounts that existed before this migration get a profile too.
insert into public.profiles (id)
select id from auth.users
on conflict (id) do nothing;

-- Profile photos: anyone with the link can view; users write only in their own folder.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 2097152, array['image/png', 'image/jpeg', 'image/webp']);

create policy "Users can upload their own avatar"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
