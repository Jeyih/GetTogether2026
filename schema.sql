create table public.rsvps (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  full_name text not null check (char_length(full_name) between 1 and 120),
  contact text check (char_length(contact) <= 120),
  guests int not null default 1 check (guests between 0 and 10),
  attend_anniversary boolean not null default false,
  attend_party boolean not null default false,
  note text check (char_length(note) <= 500)
);

alter table public.rsvps enable row level security;

create policy "anyone can send an rsvp"
  on public.rsvps for insert
  to anon, authenticated
  with check (true);

create policy "signed in admins can read rsvps"
  on public.rsvps for select
  to authenticated
  using (true);

create policy "signed in admins can delete rsvps"
  on public.rsvps for delete
  to authenticated
  using (true);
