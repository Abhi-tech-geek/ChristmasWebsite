-- Budget range: an optional minimum, so a budget can be "₹500 – ₹1,000" instead of just "₹1,000".
-- Run once in the Supabase SQL editor AFTER 0001, 0002 and 0003. Safe to re-run.

-- Null means no minimum (the budget is "up to budget_inr", as before).
alter table public.events add column if not exists budget_min_inr integer;

alter table public.events drop constraint if exists events_budget_range;
alter table public.events add constraint events_budget_range
  check (budget_min_inr is null or (budget_min_inr >= 1 and budget_min_inr < budget_inr));
