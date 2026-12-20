-- =============================================================================
-- Семейный Трекер — Supabase PostgreSQL Schema (Strictly 3 tables)
-- =============================================================================
-- Перед запуском задайте семейный инвайт-код на уровне базы данных (или в Vault):
--   ALTER DATABASE postgres SET app.family_invite_code = 'ВАШ-СЕКРЕТНЫЙ-КОД';
-- Если параметр не задан, используется резервный код 'NUR-FAMILY-2026' (сразу смените его!).

-- 1. Таблица профилей семьи
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(trim(display_name)) between 1 and 50),
  role text not null default 'member' check (role in ('admin', 'member')),
  created_at timestamptz not null default now()
);

-- 2. Таблица определений привычек (общие семейные привычки)
create table if not exists public.habit_definitions (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(trim(title)) between 1 and 100),
  is_pinned boolean not null default false,
  points integer not null default 10 check (points > 0),
  sort_order integer not null default 100,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- 3. Таблица ежедневных отметок (намазы приватны, привычки участвуют в лидерборде)
create table if not exists public.daily_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  log_date date not null,
  prayers jsonb not null default '{}'::jsonb,
  completed_habits uuid[] not null default '{}'::uuid[],
  updated_at timestamptz not null default now(),
  unique (user_id, log_date)
);

create index if not exists idx_daily_logs_user_date on public.daily_logs (user_id, log_date desc);

-- =============================================================================
-- Вспомогательные функции и закрытая регистрация по инвайт-коду
-- =============================================================================

create or replace function public.get_configured_invite_code()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(nullif(current_setting('app.family_invite_code', true), ''), 'NUR-FAMILY-2026');
$$;

-- Инвайт-код доступен только администраторам семьи
create or replace function public.get_family_invite_code()
returns text
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  ) then
    raise exception 'Access denied: admin role required';
  end if;

  return public.get_configured_invite_code();
end;
$$;

-- Триггер закрытой регистрации: проверяет family_invite_code ДО создания профиля
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  submitted_code text;
  expected_code text;
  user_name text;
  assigned_role text;
begin
  submitted_code := trim(coalesce(new.raw_user_meta_data ->> 'family_invite_code', ''));
  expected_code := public.get_configured_invite_code();

  if submitted_code = '' or submitted_code <> expected_code then
    raise exception 'Неверный семейный инвайт-код';
  end if;

  user_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
    split_part(coalesce(new.email, 'Участник'), '@', 1)
  );

  -- Первый зарегистрированный пользователь становится admin, остальные — member
  if not exists (select 1 from public.profiles) then
    assigned_role := 'admin';
  else
    assigned_role := 'member';
  end if;

  insert into public.profiles (id, display_name, role)
  values (new.id, user_name, assigned_role);

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- =============================================================================
-- Row Level Security (RLS)
-- =============================================================================

alter table public.profiles enable row level security;
alter table public.habit_definitions enable row level security;
alter table public.daily_logs enable row level security;

-- PROFILES: чтение авторизованным участникам, удаление только admin (кроме самого себя)
drop policy if exists "profiles_select_authenticated" on public.profiles;
create policy "profiles_select_authenticated"
  on public.profiles for select
  to authenticated
  using (true);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id and role = (select p.role from public.profiles p where p.id = auth.uid()));

drop policy if exists "profiles_delete_admin_only" on public.profiles;
create policy "profiles_delete_admin_only"
  on public.profiles for delete
  to authenticated
  using (
    id <> auth.uid()
    and exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  );

-- HABIT_DEFINITIONS: чтение всем авторизованным, управление только admin
drop policy if exists "habits_select_authenticated" on public.habit_definitions;
create policy "habits_select_authenticated"
  on public.habit_definitions for select
  to authenticated
  using (true);

drop policy if exists "habits_insert_admin" on public.habit_definitions;
create policy "habits_insert_admin"
  on public.habit_definitions for insert
  to authenticated
  with check (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  );

drop policy if exists "habits_update_admin" on public.habit_definitions;
create policy "habits_update_admin"
  on public.habit_definitions for update
  to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  );

drop policy if exists "habits_delete_admin" on public.habit_definitions;
create policy "habits_delete_admin"
  on public.habit_definitions for delete
  to authenticated
  using (
    is_pinned = false
    and exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  );

-- DAILY_LOGS: строгая приватность владельца + ограничение даты (не будущее и не старше 2 дней)
drop policy if exists "daily_logs_select_owner" on public.daily_logs;
create policy "daily_logs_select_owner"
  on public.daily_logs for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "daily_logs_insert_owner_recent" on public.daily_logs;
create policy "daily_logs_insert_owner_recent"
  on public.daily_logs for insert
  to authenticated
  with check (
    auth.uid() = user_id
    and log_date <= current_date
    and log_date >= current_date - interval '2 days'
  );

drop policy if exists "daily_logs_update_owner_recent" on public.daily_logs;
create policy "daily_logs_update_owner_recent"
  on public.daily_logs for update
  to authenticated
  using (
    auth.uid() = user_id
    and log_date <= current_date
    and log_date >= current_date - interval '2 days'
  )
  with check (
    auth.uid() = user_id
    and log_date <= current_date
    and log_date >= current_date - interval '2 days'
  );

-- =============================================================================
-- Безопасный лидерборд (изолирует данные о намазах)
-- =============================================================================

create or replace function public.get_family_leaderboard(period text default 'week')
returns table (
  user_id uuid,
  display_name text,
  habit_points bigint,
  phone_free_streak integer
)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  start_date date;
  pinned_habit_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  if period = 'month' then
    start_date := current_date - interval '29 days';
  else
    start_date := current_date - interval '6 days';
  end if;

  select h.id into pinned_habit_id
  from public.habit_definitions h
  where h.is_pinned = true
  order by h.sort_order asc
  limit 1;

  return query
  with points_per_user as (
    select
      p.id as uid,
      coalesce(sum(case when h.is_pinned then 20 else 10 end), 0)::bigint as pts
    from public.profiles p
    left join public.daily_logs dl
      on dl.user_id = p.id
      and dl.log_date >= start_date
      and dl.log_date <= current_date
    left join lateral unnest(dl.completed_habits) as ch(habit_id) on true
    left join public.habit_definitions h on h.id = ch.habit_id
    group by p.id
  ),
  streak_days as (
    select
      dl.user_id as uid,
      dl.log_date,
      row_number() over (partition by dl.user_id order by dl.log_date desc) as rn
    from public.daily_logs dl
    where pinned_habit_id is not null
      and pinned_habit_id = any(dl.completed_habits)
      and dl.log_date <= current_date
  ),
  streaks as (
    select
      sd.uid,
      case
        when max(sd.log_date) < current_date - 1 then 0
        else (
          select count(*)::integer
          from streak_days s2
          where s2.uid = sd.uid
            and s2.log_date = (
              case
                when exists (select 1 from streak_days s_today where s_today.uid = sd.uid and s_today.log_date = current_date)
                then current_date
                else current_date - 1
              end
            ) - ((s2.rn - 1) * interval '1 day')::interval
        )
      end as streak
    from streak_days sd
    group by sd.uid
  )
  select
    p.id as user_id,
    p.display_name,
    coalesce(ppu.pts, 0)::bigint as habit_points,
    coalesce(st.streak, 0)::integer as phone_free_streak
  from public.profiles p
  left join points_per_user ppu on ppu.uid = p.id
  left join streaks st on st.uid = p.id
  order by habit_points desc, phone_free_streak desc, p.display_name asc;
end;
$$;

grant execute on function public.get_family_leaderboard(text) to authenticated;
grant execute on function public.get_family_invite_code() to authenticated;

-- =============================================================================
-- Начальные привычки семьи
-- =============================================================================

insert into public.habit_definitions (title, is_pinned, points, sort_order)
select v.title, v.is_pinned, v.points, v.sort_order
from (
  values
    ('20+ минут без телефона после пробуждения', true, 20, 1),
    ('Чтение 15 минут', false, 10, 2),
    ('Зарядка / прогулка', false, 10, 3),
    ('Сон до 23:00', false, 10, 4)
) as v(title, is_pinned, points, sort_order)
where not exists (select 1 from public.habit_definitions);
