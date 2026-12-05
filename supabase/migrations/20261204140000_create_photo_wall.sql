-- The photo wall: sticky notes every signed-in user can see. Authors can take
-- their own down. Notes aren't editable.
create table public.wall_notes (
  id bigint generated always as identity primary key,
  author_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  body text not null default '' check (char_length(body) <= 280),
  paper text not null default '#fef08a' check (paper ~ '^#[0-9a-f]{6}$'),
  ink text not null default '#1f2937' check (ink ~ '^#[0-9a-f]{6}$'),
  font text not null default 'hand' check (font in ('hand', 'marker', 'clean', 'serif', 'type')),
  -- A file in the wall bucket, inside the author's own folder.
  image_path text check (
    char_length(image_path) <= 100 and starts_with(image_path, author_id::text || '/')
  ),
  created_at timestamptz not null default now(),
  check (char_length(btrim(body)) > 0 or image_path is not null)
);

create index wall_notes_author on public.wall_notes (author_id);

alter table public.wall_notes enable row level security;

revoke all on public.wall_notes from anon, authenticated;
grant select, delete on public.wall_notes to authenticated;
-- Author and time always come from the database.
grant insert (body, paper, ink, font, image_path) on public.wall_notes to authenticated;

create policy "Signed-in users see the wall"
  on public.wall_notes for select to authenticated
  using (true);

create policy "Pin own notes"
  on public.wall_notes for insert to authenticated
  with check (author_id = (select auth.uid()));

create policy "Take down own notes"
  on public.wall_notes for delete to authenticated
  using (author_id = (select auth.uid()));

-- Note pictures: anyone with the link can view; users write only in their own folder.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('wall', 'wall', true, 2097152, array['image/jpeg', 'image/png', 'image/webp']);

create policy "Upload own wall pictures"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'wall' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Removing a file needs to see it too.
create policy "See own wall pictures"
  on storage.objects for select to authenticated
  using (bucket_id = 'wall' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Remove own wall pictures"
  on storage.objects for delete to authenticated
  using (bucket_id = 'wall' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- New and removed notes show up live.
alter publication supabase_realtime add table public.wall_notes;

notify pgrst, 'reload schema';
