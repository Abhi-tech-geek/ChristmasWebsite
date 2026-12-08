-- Secret Santa schema
-- Run once in the Supabase SQL editor (or `supabase db push`).
-- All access happens server-side with the service role key. RLS is enabled on
-- every table with NO policies, so the anon/authenticated roles can read or
-- write nothing, even if the anon key ever leaks.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table public.events (
  id                 uuid primary key default gen_random_uuid(),
  name               text not null check (char_length(name) between 1 and 100),
  budget_inr         integer not null check (budget_inr between 1 and 1000000),
  exchange_date      date not null,
  pairs_generated_at timestamptz,
  created_at         timestamptz not null default now()
);

create table public.participants (
  id                  uuid primary key default gen_random_uuid(),
  event_id            uuid not null references public.events(id) on delete cascade,
  name                text not null check (char_length(name) between 1 and 60),
  -- SHA-256 (hex) of the secret link token. Lookups compare hashes only.
  token_hash          text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  -- AES-256-GCM ciphertext of the token so the admin can re-copy links.
  -- Useless without APP_SECRET, which lives only in Vercel env vars.
  token_encrypted     text not null,
  opened_at           timestamptz,
  revealed_at         timestamptz,
  wishlist_updated_at timestamptz,
  created_at          timestamptz not null default now()
);
create index participants_event_id_idx on public.participants(event_id);
create unique index participants_event_name_uq on public.participants(event_id, lower(name));

create table public.wishlist_items (
  id             uuid primary key default gen_random_uuid(),
  participant_id uuid not null references public.participants(id) on delete cascade,
  position       smallint not null check (position between 0 and 4), -- max 5 items
  title          text not null check (char_length(title) between 1 and 100),
  note           text check (note is null or char_length(note) <= 300),
  url            text check (url is null or (char_length(url) <= 500 and url ~* '^https?://')),
  created_at     timestamptz not null default now(),
  unique (participant_id, position)
);

create table public.assignments (
  event_id    uuid not null references public.events(id) on delete cascade,
  giver_id    uuid primary key references public.participants(id) on delete cascade,
  receiver_id uuid not null unique references public.participants(id) on delete cascade,
  created_at  timestamptz not null default now(),
  check (giver_id <> receiver_id)
);
create index assignments_event_id_idx on public.assignments(event_id);

create table public.rate_limits (
  key          text primary key,
  count        integer not null,
  window_start timestamptz not null
);

-- ---------------------------------------------------------------------------
-- Lock everything down
-- ---------------------------------------------------------------------------

alter table public.events          enable row level security;
alter table public.participants    enable row level security;
alter table public.wishlist_items  enable row level security;
alter table public.assignments     enable row level security;
alter table public.rate_limits     enable row level security;

alter table public.events          force row level security;
alter table public.participants    force row level security;
alter table public.wishlist_items  force row level security;
alter table public.assignments     force row level security;
alter table public.rate_limits     force row level security;

revoke all on public.events, public.participants, public.wishlist_items,
              public.assignments, public.rate_limits
  from anon, authenticated, public;

-- ---------------------------------------------------------------------------
-- Functions (atomic multi-row operations). Callable by service_role only.
-- ---------------------------------------------------------------------------

-- Fixed-window rate limiter. Returns true if the request is allowed.
create or replace function public.rate_limit_hit(p_key text, p_limit integer, p_window_seconds integer)
returns boolean
language plpgsql
set search_path = public
as $$
declare
  v_count integer;
begin
  insert into rate_limits as r (key, count, window_start)
  values (p_key, 1, now())
  on conflict (key) do update set
    count = case when r.window_start < now() - make_interval(secs => p_window_seconds)
                 then 1 else r.count + 1 end,
    window_start = case when r.window_start < now() - make_interval(secs => p_window_seconds)
                 then now() else r.window_start end
  returning count into v_count;

  -- Opportunistic cleanup of stale rows (~1% of calls).
  if random() < 0.01 then
    delete from rate_limits where window_start < now() - interval '1 day';
  end if;

  return v_count <= p_limit;
end;
$$;

-- Replace all assignments of an event in one transaction and reset reveals.
create or replace function public.replace_assignments(p_event_id uuid, p_givers uuid[], p_receivers uuid[])
returns void
language plpgsql
set search_path = public
as $$
begin
  if array_length(p_givers, 1) is distinct from array_length(p_receivers, 1) then
    raise exception 'givers/receivers length mismatch';
  end if;

  -- Every participant of the event must appear exactly once as giver.
  if (select count(*) from participants where event_id = p_event_id)
     <> coalesce(array_length(p_givers, 1), 0) then
    raise exception 'participant list changed, try again';
  end if;

  delete from assignments where event_id = p_event_id;

  insert into assignments (event_id, giver_id, receiver_id)
  select p_event_id, g, r
  from unnest(p_givers, p_receivers) as t(g, r);

  -- Make sure nobody points outside the event.
  if exists (
    select 1 from assignments a
    left join participants pg on pg.id = a.giver_id and pg.event_id = p_event_id
    left join participants pr on pr.id = a.receiver_id and pr.event_id = p_event_id
    where a.event_id = p_event_id and (pg.id is null or pr.id is null)
  ) then
    raise exception 'assignment references a participant outside the event';
  end if;

  update participants set revealed_at = null where event_id = p_event_id;
  update events set pairs_generated_at = now() where id = p_event_id;
end;
$$;

-- Clear pairs of an event.
create or replace function public.reset_assignments(p_event_id uuid)
returns void
language plpgsql
set search_path = public
as $$
begin
  delete from assignments where event_id = p_event_id;
  update participants set revealed_at = null where event_id = p_event_id;
  update events set pairs_generated_at = null where id = p_event_id;
end;
$$;

-- Replace a participant's wishlist in one transaction.
-- p_items: [{"title": "...", "note": "..."|null, "url": "..."|null}, ...]
create or replace function public.replace_wishlist(p_participant_id uuid, p_items jsonb)
returns void
language plpgsql
set search_path = public
as $$
begin
  if jsonb_array_length(p_items) > 5 then
    raise exception 'too many wishlist items';
  end if;

  delete from wishlist_items where participant_id = p_participant_id;

  insert into wishlist_items (participant_id, position, title, note, url)
  select p_participant_id, (ord - 1)::smallint,
         item->>'title', nullif(item->>'note', ''), nullif(item->>'url', '')
  from jsonb_array_elements(p_items) with ordinality as t(item, ord);

  update participants set wishlist_updated_at = now() where id = p_participant_id;
end;
$$;

revoke all on function public.rate_limit_hit(text, integer, integer)          from public, anon, authenticated;
revoke all on function public.replace_assignments(uuid, uuid[], uuid[])       from public, anon, authenticated;
revoke all on function public.reset_assignments(uuid)                         from public, anon, authenticated;
revoke all on function public.replace_wishlist(uuid, jsonb)                   from public, anon, authenticated;

grant execute on function public.rate_limit_hit(text, integer, integer)       to service_role;
grant execute on function public.replace_assignments(uuid, uuid[], uuid[])    to service_role;
grant execute on function public.reset_assignments(uuid)                      to service_role;
grant execute on function public.replace_wishlist(uuid, jsonb)                to service_role;

grant all on public.events, public.participants, public.wishlist_items,
             public.assignments, public.rate_limits
  to service_role;
