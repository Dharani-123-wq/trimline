-- Trimline schema. Run once in the Supabase SQL editor.
-- All access is through server-side routes using the service-role key; RLS is on with no policies,
-- so the public anon key can read and write nothing.

create table if not exists reports (
  id          text primary key,
  inputs      jsonb not null,          -- workload lines only. No email, no company name.
  result      jsonb not null,          -- computed report snapshot
  created_at  timestamptz not null default now()
);

create table if not exists leads (
  id          uuid primary key default gen_random_uuid(),
  report_id   text references reports(id) on delete set null,
  email       text not null,
  company     text,
  role        text,
  spend_band  text,
  kind        text not null default 'report' check (kind in ('report', 'price_alert')),
  created_at  timestamptz not null default now()
);
create index if not exists leads_email_idx on leads (email);

create table if not exists rate_limits (
  key          text not null,
  window_start bigint not null,
  count        int not null default 0,
  primary key (key, window_start)
);

create table if not exists llm_spend (
  day  date primary key,
  usd  numeric(10, 6) not null default 0
);

alter table reports enable row level security;
alter table leads enable row level security;
alter table rate_limits enable row level security;
alter table llm_spend enable row level security;

-- Fixed-window counter. Returns true while the caller is within the limit. Atomic.
create or replace function rate_limit_hit(p_key text, p_window int, p_limit int)
returns boolean language plpgsql security definer as $$
declare
  w bigint := (floor(extract(epoch from now()) / p_window) * p_window)::bigint;
  c int;
begin
  insert into rate_limits (key, window_start, count) values (p_key, w, 1)
  on conflict (key, window_start) do update set count = rate_limits.count + 1
  returning count into c;
  delete from rate_limits where window_start < w - 86400;
  return c <= p_limit;
end $$;

-- Reserve budget against the daily cap. Returns false (and reserves nothing) if it would exceed the cap.
create or replace function spend_reserve(p_day date, p_amount numeric, p_cap numeric)
returns boolean language plpgsql security definer as $$
declare
  total numeric;
begin
  insert into llm_spend (day, usd) values (p_day, 0) on conflict (day) do nothing;
  update llm_spend set usd = usd + p_amount where day = p_day and usd + p_amount <= p_cap
  returning usd into total;
  return total is not null;
end $$;

revoke all on function rate_limit_hit(text, int, int) from public, anon, authenticated;
revoke all on function spend_reserve(date, numeric, numeric) from public, anon, authenticated;
