-- A chat message can point at the EN-board note it replies to.
alter table public.messages
  add column note_id bigint references public.wall_notes (id) on delete set null;

grant insert (note_id) on public.messages to authenticated;

notify pgrst, 'reload schema';
