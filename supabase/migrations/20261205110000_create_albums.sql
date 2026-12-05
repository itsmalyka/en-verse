-- The albums offered during onboarding. Add or reorder them with a new migration
-- (or the table editor); the app only reads this table.
create table public.albums (
  name text primary key check (char_length(name) between 1 and 60),
  -- A file in public/assets/albums. Albums without one get a drawn cover.
  cover text,
  -- Lowest first. Gaps leave room to slot albums in.
  sort_order integer not null
);

alter table public.albums enable row level security;

revoke all on public.albums from anon, authenticated;
grant select on public.albums to authenticated;

create policy "Signed-in users see albums"
  on public.albums for select to authenticated
  using (true);

-- Names are what profiles.favorite_albums stores, so don't rename them casually.
insert into public.albums (name, cover, sort_order) values
  ('Border: Day One', 'save.jpeg', 10),
  ('Border: Carnival', 'border carnival.jpg', 20),
  ('Dimension: Dilemma', 'dimension dilemma.jpeg', 30),
  ('Dimension: Answer', 'dimension answer.jpeg', 40),
  ('Manifesto: Day 1', 'MANIFESTO DAY 1.jpeg', 50),
  ('Dark Blood', 'Dark Blood.jpeg', 60),
  ('Orange Blood', 'Orange Blood.jpeg', 70),
  ('Memorabilia', 'Memorabilia.jpeg', 80),
  ('Romance: Untold', 'Romance Untold.jpeg', 90),
  ('Romance: Untold -daydream-', 'daydream.jpeg', 100),
  ('Desire: Unleash', 'Desire Unleash.jpeg', 110),
  ('The Sin: Vanish', 'the sin vanish.jpeg', 120),
  ('The Sin: Parallel World', 'paralell world.jpeg', 130),
  ('The Sin: Bliss', 'the sin bliss.jpeg', 140);

notify pgrst, 'reload schema';
