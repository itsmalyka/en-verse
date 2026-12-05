-- When each person last read each of their chats, for unread bubbles. Kept apart
-- from chat_members so nobody can see when someone else read something.
create table public.chat_reads (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  chat_id uuid not null references public.chats (id) on delete cascade,
  last_read_at timestamptz not null default now(),
  primary key (user_id, chat_id)
);

alter table public.chat_reads enable row level security;

revoke all on public.chat_reads from anon, authenticated;
grant select, insert, update on public.chat_reads to authenticated;

create policy "Manage own read markers"
  on public.chat_reads for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and private.is_member(chat_id));

-- Messages sent before this feature don't count as unread.
insert into public.chat_reads (user_id, chat_id)
select user_id, chat_id from public.chat_members;

create function public.mark_chat_read(chat uuid)
returns void
language sql
security invoker
set search_path = ''
as $$
  insert into public.chat_reads (user_id, chat_id) values (auth.uid(), chat)
  on conflict (user_id, chat_id) do update set last_read_at = now();
$$;

-- Unread messages from other people, per chat the caller belongs to.
create function public.unread_counts()
returns table (chat_id uuid, unread bigint)
language sql
stable
security invoker
set search_path = ''
as $$
  select m.chat_id, count(*)
  from public.chat_members c
  join public.messages m on m.chat_id = c.chat_id
  left join public.chat_reads r on r.chat_id = c.chat_id and r.user_id = c.user_id
  where c.user_id = auth.uid()
    and m.sender_id <> c.user_id
    and m.created_at > greatest(r.last_read_at, c.joined_at)
  group by m.chat_id;
$$;

revoke execute on function public.mark_chat_read(uuid), public.unread_counts() from public, anon;
grant execute on function public.mark_chat_read(uuid), public.unread_counts() to authenticated;

notify pgrst, 'reload schema';
