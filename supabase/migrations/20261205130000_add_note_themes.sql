-- Album-themed notes on the EN-board, and one album reaction per person per note.
alter table public.wall_notes
  add column theme text check (theme in (
    'dark-blood', 'romance', 'orange-blood', 'dilemma', 'answer', 'manifesto', 'memorabilia', 'vanish'
  ));

-- Notes made with the earlier themes were recognised by their paper color.
update public.wall_notes set theme = case paper
  when '#6b0f2a' then 'dark-blood'
  when '#f9a8d4' then 'romance'
  when '#f97316' then 'orange-blood'
  when '#111111' then 'dilemma'
end
where paper in ('#6b0f2a', '#f9a8d4', '#f97316', '#111111');

grant insert (theme) on public.wall_notes to authenticated;

create table public.wall_reactions (
  note_id bigint not null references public.wall_notes (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (note_id, user_id)
);

alter table public.wall_reactions enable row level security;

revoke all on public.wall_reactions from anon, authenticated;
grant select, delete on public.wall_reactions to authenticated;
-- Only the note can be chosen; who reacted comes from the database.
grant insert (note_id) on public.wall_reactions to authenticated;

create policy "Signed-in users see reactions"
  on public.wall_reactions for select to authenticated
  using (true);

create policy "React as yourself"
  on public.wall_reactions for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "Remove own reaction"
  on public.wall_reactions for delete to authenticated
  using (user_id = (select auth.uid()));

alter publication supabase_realtime add table public.wall_reactions;

notify pgrst, 'reload schema';
