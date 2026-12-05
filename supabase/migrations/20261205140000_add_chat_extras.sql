-- Replies, reactions, pinned messages, and who is online or typing.

-- Pairs each message with its chat, so nothing below can point across chats.
alter table public.messages add constraint messages_chat_id_id unique (chat_id, id);

alter table public.messages
  add column reply_to bigint,
  add constraint messages_reply_to_fkey foreign key (chat_id, reply_to)
    references public.messages (chat_id, id) on delete set null (reply_to);

grant insert (reply_to) on public.messages to authenticated;

create table public.message_reactions (
  chat_id uuid not null,
  message_id bigint not null,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  emoji text not null check (char_length(emoji) between 1 and 8),
  primary key (message_id, user_id, emoji),
  foreign key (chat_id, message_id) references public.messages (chat_id, id) on delete cascade
);

create index message_reactions_chat on public.message_reactions (chat_id, message_id desc);

create table public.pinned_messages (
  chat_id uuid not null,
  message_id bigint primary key,
  pinned_by uuid default auth.uid() references public.profiles (id) on delete set null,
  pinned_at timestamptz not null default now(),
  foreign key (chat_id, message_id) references public.messages (chat_id, id) on delete cascade
);

create index pinned_messages_chat on public.pinned_messages (chat_id, pinned_at desc);

-- Either person can pin in a direct chat; only the creator can in a room,
-- since anyone can join one.
create function private.can_pin(chat uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.is_member(chat) and exists (
    select 1 from public.chats c
    where c.id = chat and (c.kind = 'direct' or c.created_by = (select auth.uid()))
  );
$$;

revoke execute on function private.can_pin(uuid) from public;
grant execute on function private.can_pin(uuid) to authenticated;

alter table public.message_reactions enable row level security;
alter table public.pinned_messages enable row level security;

revoke all on public.message_reactions, public.pinned_messages from anon, authenticated;
grant select, delete on public.message_reactions, public.pinned_messages to authenticated;
grant insert (chat_id, message_id, emoji) on public.message_reactions to authenticated;
grant insert (chat_id, message_id) on public.pinned_messages to authenticated;

create policy "Members see reactions"
  on public.message_reactions for select to authenticated
  using (private.is_member(chat_id));

create policy "Members react"
  on public.message_reactions for insert to authenticated
  with check (user_id = (select auth.uid()) and private.is_member(chat_id));

create policy "Remove own reactions"
  on public.message_reactions for delete to authenticated
  using (user_id = (select auth.uid()) and private.is_member(chat_id));

create policy "Members see pins"
  on public.pinned_messages for select to authenticated
  using (private.is_member(chat_id));

create policy "Pin messages"
  on public.pinned_messages for insert to authenticated
  with check (pinned_by = (select auth.uid()) and private.can_pin(chat_id));

create policy "Unpin messages"
  on public.pinned_messages for delete to authenticated
  using (private.can_pin(chat_id));

alter publication supabase_realtime add table public.message_reactions, public.pinned_messages;

-- Private realtime channels: "online" for any signed-in user, "typing:<chat id>"
-- for that chat's members. The case keeps other topics from being read as ids.
create policy "Receive online and typing"
  on realtime.messages for select to authenticated
  using (case
    when realtime.topic() = 'online' then true
    when realtime.topic() like 'typing:%' then private.is_member(substr(realtime.topic(), 8)::uuid)
    else false end);

create policy "Send online and typing"
  on realtime.messages for insert to authenticated
  with check (case
    when realtime.topic() = 'online' then true
    when realtime.topic() like 'typing:%' then private.is_member(substr(realtime.topic(), 8)::uuid)
    else false end);

notify pgrst, 'reload schema';
