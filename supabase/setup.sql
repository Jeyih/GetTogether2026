create table if not exists public.rsvps (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  full_name text not null check (char_length(full_name) between 1 and 120),
  contact text check (char_length(contact) <= 120),
  guests integer not null default 1 check (guests between 0 and 10),
  attend_anniversary boolean not null default false,
  attend_party boolean not null default false,
  category text check (category in ('Buklod', 'Kadiwa', 'Binhi', 'PNK')),
  note text check (char_length(note) <= 500)
);

alter table public.rsvps
  add column if not exists category text;

alter table public.rsvps
  drop constraint if exists rsvps_category_check;

update public.rsvps
set category = case category
  when 'married' then 'Buklod'
  when 'adult' then 'Kadiwa'
  when 'teen' then 'Binhi'
  when 'kids' then 'PNK'
end
where category in ('married', 'adult', 'teen', 'kids');

alter table public.rsvps
  add constraint rsvps_category_check
  check (category in ('Buklod', 'Kadiwa', 'Binhi', 'PNK'));

create table if not exists public.rsvp_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.rsvps enable row level security;
alter table public.rsvp_admins enable row level security;

drop policy if exists "anyone can send an rsvp" on public.rsvps;
drop policy if exists "signed in admins can read rsvps" on public.rsvps;
drop policy if exists "signed in admins can delete rsvps" on public.rsvps;
drop policy if exists "public can submit valid rsvps" on public.rsvps;
drop policy if exists "rsvp admins can read rsvps" on public.rsvps;
drop policy if exists "admins can read own admin record" on public.rsvp_admins;

create policy "public can submit valid rsvps"
  on public.rsvps for insert
  to anon, authenticated
  with check (
    char_length(trim(full_name)) between 3 and 120
    and (contact is null or contact ~ '^[0-9]{1,15}$')
    and (note is null or char_length(note) <= 500)
    and (
      (
        attend_anniversary = true
        and attend_party = true
        and guests = 1
        and category in ('Buklod', 'Kadiwa', 'Binhi', 'PNK')
      )
      or (
        attend_anniversary = false
        and attend_party = false
        and guests = 0
        and category in ('Buklod', 'Kadiwa', 'Binhi', 'PNK')
        and note is not null
        and char_length(trim(note)) between 1 and 500
      )
    )
  );

create policy "rsvp admins can read rsvps"
  on public.rsvps for select
  to authenticated
  using (
    exists (
      select 1
      from public.rsvp_admins admins
      where admins.user_id = (select auth.uid())
    )
  );

create policy "admins can read own admin record"
  on public.rsvp_admins for select
  to authenticated
  using (user_id = (select auth.uid()));

revoke all on table public.rsvps from public, anon, authenticated;
grant insert on table public.rsvps to anon, authenticated;
grant select on table public.rsvps to authenticated;

revoke all on table public.rsvp_admins from public, anon, authenticated;
grant select on table public.rsvp_admins to authenticated;
