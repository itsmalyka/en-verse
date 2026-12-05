-- Lets a room's members add other people. A function, because nobody may insert
-- a membership for someone else directly.
create function public.add_to_room(room uuid, other uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_member(room)
    or not exists (select 1 from public.chats where id = room and kind = 'room') then
    raise exception 'You can''t add people to this chat';
  end if;
  if not exists (select 1 from public.profiles where id = other and onboarded_at is not null) then
    raise exception 'You can''t add this person';
  end if;
  insert into public.chat_members (chat_id, user_id) values (room, other)
    on conflict do nothing;
end;
$$;

revoke execute on function public.add_to_room(uuid, uuid) from public, anon;
grant execute on function public.add_to_room(uuid, uuid) to authenticated;

notify pgrst, 'reload schema';
