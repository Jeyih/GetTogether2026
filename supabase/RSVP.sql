create table public.rsvps (
  id uuid not null default gen_random_uuid (),
  created_at timestamp with time zone not null default now(),
  full_name text not null,
  contact text null,
  guests integer not null default 1,
  attend_anniversary boolean not null default false,
  attend_party boolean not null default false,
  category text not null,
  note text null,
  constraint rsvps_pkey primary key (id),
  constraint rsvps_category_check check (
    category in ('Buklod', 'Kadiwa', 'Binhi', 'PNK')
  ),
  constraint rsvps_contact_check check (
    contact is null or contact ~ '^[0-9]{1,15}$'
  ),
  constraint rsvps_full_name_check check (
    char_length(trim(full_name)) between 3 and 120
  ),
  constraint rsvps_guests_check check (
    (
      (guests >= 0)
      and (guests <= 10)
    )
  ),
  constraint rsvps_note_check check ((char_length(note) <= 500)),
  constraint rsvps_response_check check (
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
) TABLESPACE pg_default;