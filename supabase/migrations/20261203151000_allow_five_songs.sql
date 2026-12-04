-- Favorite songs: up to 5 instead of 3.
alter table public.profiles drop constraint profiles_favorite_songs_check;
alter table public.profiles add constraint profiles_favorite_songs_check
  check (cardinality(favorite_songs) <= 5 and char_length(array_to_string(favorite_songs, '')) <= 300);
