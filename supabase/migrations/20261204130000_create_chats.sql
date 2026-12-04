-- Personal chats and chat rooms.
--   direct: exactly two people, private to them.
--   room:   any signed-in user can find, join and leave it. Messages are for members only.

create table public.chats (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('direct', 'room')),
  name text check (char_length(name) between 3 and 40),
  -- The two user ids in order, so a pair can only ever have one direct chat.
  direct_key text unique,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  last_message_at timestamptz not null default now(),
  check (
    (kind = 'room' and name is not null and direct_key is null) or
    (kind = 'direct' and name is null and direct_key is not null)
  )
);

create unique index chats_room_name on public.chats (lower(name)) where kind = 'room';

create table public.chat_members (
  chat_id uuid not null references public.chats (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (chat_id, user_id)
);

create index chat_members_user on public.chat_members (user_id);

create table public.messages (
  id bigint generated always as identity primary key,
  chat_id uuid not null references public.chats (id) on delete cascade,
  sender_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  body text not null check (char_length(btrim(body)) > 0 and char_length(body) <= 2000),
  created_at timestamptz not null default now()
);

create index messages_chat on public.messages (chat_id, id desc);

-- Membership check used by the policies. It skips RLS, which would otherwise
-- recurse on chat_members, and lives in a schema the API doesn't expose.
create schema if not exists private;
grant usage on schema private to authenticated;

create function private.is_member(chat uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.chat_members m
    where m.chat_id = chat and m.user_id = (select auth.uid())
  );
$$;

revoke execute on function private.is_member(uuid) from public;
grant execute on function private.is_member(uuid) to authenticated;

-- Row level security
alter table public.chats enable row level security;
alter table public.chat_members enable row level security;
alter table public.messages enable row level security;

revoke all on public.chats, public.chat_members, public.messages from anon, authenticated;

-- Chats are created only through the functions below.
grant select on public.chats to authenticated;
-- Only chat_id can be sent, so nobody can add someone else.
grant select, delete on public.chat_members to authenticated;
grant insert (chat_id) on public.chat_members to authenticated;
-- Sender and time always come from the database.
grant select, delete on public.messages to authenticated;
grant insert (chat_id, body) on public.messages to authenticated;

create policy "See rooms and own chats"
  on public.chats for select to authenticated
  using (kind = 'room' or private.is_member(id));

create policy "See members of rooms and own chats"
  on public.chat_members for select to authenticated
  using (
    private.is_member(chat_id)
    or exists (select 1 from public.chats c where c.id = chat_id and c.kind = 'room')
  );

create policy "Join a room"
  on public.chat_members for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.chats c where c.id = chat_id and c.kind = 'room')
  );

create policy "Leave a room"
  on public.chat_members for delete to authenticated
  using (
    user_id = (select auth.uid())
    and exists (select 1 from public.chats c where c.id = chat_id and c.kind = 'room')
  );

create policy "Members read messages"
  on public.messages for select to authenticated
  using (private.is_member(chat_id));

create policy "Members send messages"
  on public.messages for insert to authenticated
  with check (sender_id = (select auth.uid()) and private.is_member(chat_id));

create policy "Delete own messages"
  on public.messages for delete to authenticated
  using (sender_id = (select auth.uid()) and private.is_member(chat_id));

-- Opens the direct chat with someone, creating it the first time.
create function public.start_direct_chat(other uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  key text;
  chat uuid;
begin
  if me is null then raise exception 'Not signed in'; end if;
  if other = me or not exists (select 1 from public.profiles where id = other and onboarded_at is not null) then
    raise exception 'You can''t message this person';
  end if;

  key := least(me, other)::text || ':' || greatest(me, other)::text;
  insert into public.chats (kind, direct_key, created_by) values ('direct', key, me)
    on conflict (direct_key) do nothing;
  select id into chat from public.chats where direct_key = key;
  insert into public.chat_members (chat_id, user_id) values (chat, me), (chat, other)
    on conflict do nothing;
  return chat;
end;
$$;

-- Creates a room with its creator as the first member.
create function public.create_room(room_name text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  chat uuid;
begin
  if me is null then raise exception 'Not signed in'; end if;
  insert into public.chats (kind, name, created_by) values ('room', btrim(room_name), me)
    returning id into chat;
  insert into public.chat_members (chat_id, user_id) values (chat, me);
  return chat;
end;
$$;

revoke execute on function public.start_direct_chat(uuid), public.create_room(text) from public, anon;
grant execute on function public.start_direct_chat(uuid), public.create_room(text) to authenticated;

-- Keeps the chat list sorted by latest activity.
create function private.touch_chat()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.chats set last_message_at = new.created_at where id = new.chat_id;
  return new;
end;
$$;

create trigger messages_touch_chat
  after insert on public.messages
  for each row execute function private.touch_chat();

-- Live updates. Realtime applies the read policy above to every subscriber.
alter publication supabase_realtime add table public.messages;

notify pgrst, 'reload schema';
