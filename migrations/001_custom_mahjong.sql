-- Custom Mahjong schema. Uses its own ID/password accounts, separate from auth.users.
create extension if not exists pgcrypto;

create table if not exists public.mahjong_accounts(
 id uuid primary key default gen_random_uuid(),
 username text not null unique check(username ~ '^[a-z0-9_]{3,20}$'),
 display_name text not null,
 bio text not null default '',
 password_hash text not null,
 password_salt text not null,
 created_at timestamptz not null default now()
);
create table if not exists public.mahjong_sessions(
 id uuid primary key default gen_random_uuid(),
 account_id uuid not null references public.mahjong_accounts(id) on delete cascade,
 token_hash text not null unique,
 expires_at timestamptz not null,
 created_at timestamptz not null default now()
);
create table if not exists public.mahjong_tiles(
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references public.mahjong_accounts(id) on delete cascade,
 name text not null,
 tiles jsonb not null default '[]',
 is_public boolean not null default false,
 created_at timestamptz not null default now()
);
create table if not exists public.mahjong_rules(
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references public.mahjong_accounts(id) on delete cascade,
 name text not null,
 settings jsonb not null default '{}',
 art_mode text not null default 'vote' check(art_mode in ('vote','specified')),
 specified_yaku text,
 art_points integer not null default 0,
 created_at timestamptz not null default now()
);
create table if not exists public.mahjong_rooms(
 id uuid primary key default gen_random_uuid(),
 room_code text not null unique,
 host_id uuid not null references public.mahjong_accounts(id),
 rule_id uuid references public.mahjong_rules(id),
 tile_set_id uuid references public.mahjong_tiles(id),
 status text not null default 'waiting' check(status in ('waiting','playing','finished')),
 created_at timestamptz not null default now()
);
create table if not exists public.mahjong_room_members(
 room_id uuid not null references public.mahjong_rooms(id) on delete cascade,
 account_id uuid not null references public.mahjong_accounts(id) on delete cascade,
 seat smallint not null check(seat between 0 and 3),
 joined_at timestamptz not null default now(),
 primary key(room_id,account_id),
 unique(room_id,seat)
);
create table if not exists public.mahjong_games(
 id uuid primary key default gen_random_uuid(),
 room_id uuid not null references public.mahjong_rooms(id) on delete cascade,
 status text not null default 'playing',
 game_data jsonb not null default '{}',
 created_at timestamptz not null default now()
);
create table if not exists public.mahjong_results(
 id uuid primary key default gen_random_uuid(),
 game_id uuid not null references public.mahjong_games(id) on delete cascade,
 account_id uuid not null references public.mahjong_accounts(id),
 mahjong_score integer not null default 0,
 order_bonus integer not null default 0,
 art_score integer not null default 0,
 final_score integer not null default 0,
 finish_order smallint,
 created_at timestamptz not null default now()
);
create table if not exists public.mahjong_artworks(
 id uuid primary key default gen_random_uuid(),
 game_id uuid not null references public.mahjong_games(id) on delete cascade,
 account_id uuid not null references public.mahjong_accounts(id),
 groups jsonb not null default '[]',
 submitted boolean not null default false,
 revealed boolean not null default false,
 unique(game_id,account_id)
);
create table if not exists public.mahjong_votes(
 id uuid primary key default gen_random_uuid(),
 game_id uuid not null references public.mahjong_games(id) on delete cascade,
 voter_id uuid not null references public.mahjong_accounts(id),
 target_id uuid not null references public.mahjong_accounts(id),
 created_at timestamptz not null default now(),
 unique(game_id,voter_id),
 check(voter_id<>target_id)
);

-- All gameplay and account tables are accessed through Edge Functions only.
do $$ declare t text; begin
 foreach t in array array['mahjong_accounts','mahjong_sessions','mahjong_tiles','mahjong_rules','mahjong_rooms','mahjong_room_members','mahjong_games','mahjong_results','mahjong_artworks','mahjong_votes']
 loop
  execute format('alter table public.%I enable row level security',t);
  execute format('revoke all on public.%I from anon, authenticated',t);
 end loop;
end $$;
