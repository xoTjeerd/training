-- Plak dit in Supabase: SQL Editor > New query > Run.
-- Eén tabel waarin de app alles bewaart: programma, lopende sessie, geschiedenis en laatste gewichten.

create table if not exists public.gym_kv (
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  k          text not null,
  v          jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, k)
);

alter table public.gym_kv enable row level security;

-- Alleen ingelogde gebruikers mogen via de app bij de tabel (anoniem niet).
revoke all on public.gym_kv from anon;
grant select, insert, update, delete on public.gym_kv to authenticated;

-- Iedere gebruiker ziet en wijzigt alleen zijn eigen rijen.
drop policy if exists "eigen rijen" on public.gym_kv;
create policy "eigen rijen" on public.gym_kv
  for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
