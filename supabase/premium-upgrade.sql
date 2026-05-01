-- Rode este arquivo no SQL Editor do Supabase caso o banco já exista.

alter table public.profiles
  add column if not exists premium_since timestamptz;

create table if not exists public.whatsapp_logs (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete cascade,
  phone text not null,
  message_type text not null,
  status text not null default 'sent',
  error text,
  created_at timestamptz not null default now()
);

alter table public.whatsapp_logs enable row level security;

drop policy if exists "whatsapp_logs_select_own" on public.whatsapp_logs;
create policy "whatsapp_logs_select_own" on public.whatsapp_logs
  for select using (auth.uid() = user_id);

-- MoneyCore Expansion Upgrade
