create table if not exists public.wishes (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  name text not null check (char_length(name) between 1 and 120),
  msg text not null check (char_length(msg) between 1 and 2000),
  status text not null default 'Hadir',
  count integer not null default 1 check (count between 0 and 20)
);

create index if not exists wishes_created_at_idx
  on public.wishes (created_at desc);

alter table public.wishes enable row level security;

drop policy if exists "Guests can read Maya Ilham wishes" on public.wishes;
create policy "Guests can read Maya Ilham wishes"
  on public.wishes
  for select
  using (true);

drop policy if exists "Guests can add Maya Ilham wishes" on public.wishes;
create policy "Guests can add Maya Ilham wishes"
  on public.wishes
  for insert
  with check (
    char_length(name) between 1 and 120
    and char_length(msg) between 1 and 2000
    and count between 0 and 20
  );

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'wishes'
  ) then
    alter publication supabase_realtime add table public.wishes;
  end if;
end $$;
