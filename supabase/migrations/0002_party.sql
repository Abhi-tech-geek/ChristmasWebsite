-- Party features: "Guess your Santa" and the gift photo wall.
-- Run once in the Supabase SQL editor AFTER 0001_init.sql. Safe to re-run.

-- ---------------------------------------------------------------------------
-- Columns
-- ---------------------------------------------------------------------------

-- Set when the organiser starts the party: everyone sees who their Santa was,
-- guesses lock, and the photo wall opens.
alter table public.events add column if not exists santas_revealed_at timestamptz;

-- Each participant's guess of who their Secret Santa is.
alter table public.participants
  add column if not exists guess_id   uuid references public.participants(id) on delete set null,
  add column if not exists guessed_at timestamptz;

alter table public.participants drop constraint if exists participants_guess_not_self;
alter table public.participants add constraint participants_guess_not_self check (guess_id is null or guess_id <> id);

-- ---------------------------------------------------------------------------
-- Gift photo wall: one photo per participant per event.
-- The image bytes live in the private "gift-photos" storage bucket.
-- ---------------------------------------------------------------------------

create table if not exists public.gift_photos (
  id             uuid primary key default gen_random_uuid(),
  event_id       uuid not null references public.events(id) on delete cascade,
  participant_id uuid not null unique references public.participants(id) on delete cascade,
  storage_path   text not null unique check (char_length(storage_path) <= 200),
  mime_type      text not null check (mime_type in ('image/jpeg', 'image/png', 'image/webp')),
  caption        text check (caption is null or char_length(caption) <= 120),
  created_at     timestamptz not null default now()
);
create index if not exists gift_photos_event_id_idx on public.gift_photos(event_id);

alter table public.gift_photos enable row level security;
alter table public.gift_photos force row level security;
revoke all on public.gift_photos from anon, authenticated, public;
grant all on public.gift_photos to service_role;

-- Private bucket (no public URLs). The app streams images itself, so the
-- browser never talks to Supabase directly.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('gift-photos', 'gift-photos', false, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- Functions
-- ---------------------------------------------------------------------------

-- Saves a guess. Only allowed after the draw and before the party starts.
create or replace function public.set_guess(p_participant_id uuid, p_guess_id uuid)
returns void
language plpgsql
set search_path = public
as $$
declare
  v_event uuid;
begin
  select p.event_id into v_event
  from participants p
  join events e on e.id = p.event_id
  where p.id = p_participant_id
    and e.pairs_generated_at is not null
    and e.santas_revealed_at is null
  for update of p;

  if v_event is null then
    raise exception 'guessing is closed';
  end if;

  if p_guess_id is not null then
    if p_guess_id = p_participant_id then
      raise exception 'cannot guess yourself';
    end if;
    if not exists (select 1 from participants where id = p_guess_id and event_id = v_event) then
      raise exception 'guess is not in this event';
    end if;
  end if;

  update participants
  set guess_id = p_guess_id,
      guessed_at = case when p_guess_id is null then null else now() end
  where id = p_participant_id;
end;
$$;

-- Same as 0001, plus: a new draw clears guesses and ends any party.
create or replace function public.replace_assignments(p_event_id uuid, p_givers uuid[], p_receivers uuid[])
returns void
language plpgsql
set search_path = public
as $$
begin
  if array_length(p_givers, 1) is distinct from array_length(p_receivers, 1) then
    raise exception 'givers/receivers length mismatch';
  end if;

  if (select count(*) from participants where event_id = p_event_id)
     <> coalesce(array_length(p_givers, 1), 0) then
    raise exception 'participant list changed, try again';
  end if;

  delete from assignments where event_id = p_event_id;

  insert into assignments (event_id, giver_id, receiver_id)
  select p_event_id, g, r
  from unnest(p_givers, p_receivers) as t(g, r);

  if exists (
    select 1 from assignments a
    left join participants pg on pg.id = a.giver_id and pg.event_id = p_event_id
    left join participants pr on pr.id = a.receiver_id and pr.event_id = p_event_id
    where a.event_id = p_event_id and (pg.id is null or pr.id is null)
  ) then
    raise exception 'assignment references a participant outside the event';
  end if;

  update participants set revealed_at = null, guess_id = null, guessed_at = null where event_id = p_event_id;
  update events set pairs_generated_at = now(), santas_revealed_at = null where id = p_event_id;
end;
$$;

create or replace function public.reset_assignments(p_event_id uuid)
returns void
language plpgsql
set search_path = public
as $$
begin
  delete from assignments where event_id = p_event_id;
  update participants set revealed_at = null, guess_id = null, guessed_at = null where event_id = p_event_id;
  update events set pairs_generated_at = null, santas_revealed_at = null where id = p_event_id;
end;
$$;

revoke all on function public.set_guess(uuid, uuid) from public, anon, authenticated;
grant execute on function public.set_guess(uuid, uuid) to service_role;
