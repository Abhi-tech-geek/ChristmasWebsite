-- "Gift bought" tick: a Santa marks that they've got their gift.
-- Run once in the Supabase SQL editor AFTER 0001_init.sql and 0002_party.sql. Safe to re-run.

-- Set when the giver taps "I've bought the gift". Lives on the pair, so a redraw
-- or reset (which replaces all pairs) clears it automatically.
alter table public.assignments add column if not exists gift_bought_at timestamptz;
