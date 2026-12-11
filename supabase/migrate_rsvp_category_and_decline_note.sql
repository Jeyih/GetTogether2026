begin;

do $$
begin
  if exists (
    select 1
    from public.rsvps
    where category is null
      or category not in ('Buklod', 'Kadiwa', 'Binhi', 'PNK')
      or not (
        (
          attend_anniversary = true
          and attend_party = true
          and guests = 1
        )
        or (
          attend_anniversary = false
          and attend_party = false
          and guests = 0
          and note is not null
          and char_length(trim(note)) between 1 and 500
        )
      )
  ) then
    raise exception 'Existing RSVP rows do not meet the new category and decline-note rules. Correct those rows, then run this migration again.';
  end if;
end;
$$;

alter table public.rsvps
  alter column category set not null;

alter table public.rsvps
  drop constraint if exists rsvps_response_check;

alter table public.rsvps
  add constraint rsvps_response_check check (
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
  );

alter table public.rsvps enable row level security;

drop policy if exists "anyone can send an rsvp" on public.rsvps;
drop policy if exists "public can submit valid rsvps" on public.rsvps;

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

grant insert on table public.rsvps to anon, authenticated;

commit;