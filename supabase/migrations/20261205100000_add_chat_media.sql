-- Photos, videos, voice notes and stickers in chats.
alter table public.messages
  add column kind text not null default 'text'
    check (kind in ('text', 'image', 'video', 'audio', 'sticker')),
  add column media_path text check (char_length(media_path) <= 200);

alter table public.messages alter column body set default '';
alter table public.messages drop constraint messages_body_check;
alter table public.messages add constraint messages_content_check check (
  char_length(body) <= 2000 and (
    (kind = 'text' and media_path is null and char_length(btrim(body)) > 0) or
    -- A file in this chat's folder, inside the sender's own folder.
    (kind <> 'text' and body = '' and media_path is not null
      and starts_with(media_path, chat_id::text || '/' || sender_id::text || '/'))
  )
);

grant insert (kind, media_path) on public.messages to authenticated;

-- chat-media is private to each chat's members. stickers is each person's own collection.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('chat-media', 'chat-media', false, 26214400, array[
    'image/jpeg', 'image/png', 'image/webp', 'image/gif',
    'video/mp4', 'video/webm', 'video/quicktime',
    'audio/webm', 'audio/mp4', 'audio/ogg'
  ]),
  ('stickers', 'stickers', false, 1048576, array['image/png', 'image/webp']);

-- The case keeps other buckets' folder names from being read as chat ids.
create policy "Members see chat files"
  on storage.objects for select to authenticated
  using (case when bucket_id = 'chat-media'
    then private.is_member(((storage.foldername(name))[1])::uuid) else false end);

create policy "Members upload chat files"
  on storage.objects for insert to authenticated
  with check (case when bucket_id = 'chat-media'
    then private.is_member(((storage.foldername(name))[1])::uuid)
      and (storage.foldername(name))[2] = (select auth.uid())::text
    else false end);

create policy "Remove own chat files"
  on storage.objects for delete to authenticated
  using (bucket_id = 'chat-media' and (storage.foldername(name))[2] = (select auth.uid())::text);

create policy "Manage own stickers"
  on storage.objects for all to authenticated
  using (bucket_id = 'stickers' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'stickers' and (storage.foldername(name))[1] = (select auth.uid())::text);

notify pgrst, 'reload schema';
