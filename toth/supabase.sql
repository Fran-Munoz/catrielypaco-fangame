create table if not exists toth_config (
  id int primary key default 1 check (id = 1),
  abre timestamptz not null,
  cierra timestamptz not null,
  min_play_sec int not null default 15,
  runs_per_day int not null default 3,
  attempts_per_game int not null default 3
);
insert into toth_config (id, abre, cierra)
values (1, '2026-12-19 00:00:00-03', '2026-12-27 00:00:00-03')
on conflict (id) do nothing;

create table if not exists toth_players (
  username text primary key check (username ~ '^[a-z0-9._]{3,20}$'),
  uid text not null unique,
  points int not null default 0,
  plays int not null default 0,
  reached_at timestamptz not null default now()
);

create table if not exists toth_runs (
  id bigint generated always as identity primary key,
  username text not null references toth_players (username),
  day date not null,
  n int not null check (n between 1 and 3),
  started_at timestamptz not null default now(),
  closed boolean not null default false,
  unique (username, day, n)
);

create table if not exists toth_attempts (
  id bigint generated always as identity primary key,
  run_id bigint not null references toth_runs (id),
  username text not null references toth_players (username),
  game text not null check (game in ('vegas', 'quema', 'avion', 'dj')),
  n int not null check (n between 1 and 3),
  started_at timestamptz not null default now(),
  closed boolean not null default false,
  won boolean not null default false,
  pts int not null default 0,
  unique (run_id, game, n)
);

alter table toth_config enable row level security;
alter table toth_players enable row level security;
alter table toth_runs enable row level security;
alter table toth_attempts enable row level security;
revoke all on toth_config, toth_players, toth_runs, toth_attempts from anon, authenticated;

create or replace view toth_ranking as
  select username, points, plays, reached_at
  from toth_players
  where points > 0
  order by points desc, reached_at asc
  limit 50;
revoke all on toth_ranking from anon, authenticated;
grant select on toth_ranking to anon;

create or replace function toth_today() returns date
language sql stable as $$ select (now() at time zone 'America/Santiago')::date $$;

create or replace function toth_join(p_user text, p_uid text) returns void
language plpgsql security definer set search_path = public as $$
declare cur text;
begin
  insert into toth_players (username, uid) values (p_user, p_uid) on conflict do nothing;
  select uid into cur from toth_players where username = p_user;
  if cur is distinct from p_uid then
    raise exception 'usuario_en_uso';
  end if;
end $$;

create or replace function toth_games(p_run bigint) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_object_agg(g.game, jsonb_build_object(
    'tries', coalesce(a.t, 0),
    'won', coalesce(a.w, false),
    'pts', coalesce(a.p, 0)
  ))
  from unnest(array['vegas', 'quema', 'avion', 'dj']) as g(game)
  left join (
    select game, count(*)::int as t, bool_or(won) as w, sum(pts)::int as p
    from toth_attempts where run_id = p_run group by game
  ) a on a.game = g.game
$$;

create or replace function toth_state(p_user text, p_uid text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare cfg toth_config; r toth_runs; used int;
begin
  select * into cfg from toth_config where id = 1;
  select * into r from toth_runs where username = p_user and not closed order by id desc limit 1;
  if found and r.day <> toth_today() then
    update toth_runs set closed = true where id = r.id;
    r := null;
  end if;
  select count(*) into used from toth_runs where username = p_user and day = toth_today();
  return jsonb_build_object(
    'runsLeft', greatest(cfg.runs_per_day - used, 0),
    'run', case when r.id is null then null else jsonb_build_object('n', r.n, 'games', toth_games(r.id)) end
  );
end $$;

create or replace function toth_run_start(p_user text, p_uid text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare cfg toth_config; used int;
begin
  select * into cfg from toth_config where id = 1;
  if now() < cfg.abre or now() >= cfg.cierra then
    return jsonb_build_object('error', 'cerrado');
  end if;
  perform toth_join(p_user, p_uid);
  update toth_runs set closed = true where username = p_user and not closed;
  select count(*) into used from toth_runs where username = p_user and day = toth_today();
  if used >= cfg.runs_per_day then
    return jsonb_build_object('error', 'sin_partidas');
  end if;
  insert into toth_runs (username, day, n) values (p_user, toth_today(), used + 1);
  return toth_state(p_user, p_uid);
end $$;

create or replace function toth_run_end(p_user text, p_uid text) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  perform toth_join(p_user, p_uid);
  update toth_runs set closed = true where username = p_user and not closed;
  return toth_state(p_user, p_uid);
end $$;

create or replace function toth_start(p_user text, p_uid text, p_game text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare cfg toth_config; r toth_runs; tries int; ganado boolean;
begin
  select * into cfg from toth_config where id = 1;
  if now() < cfg.abre or now() >= cfg.cierra then
    return jsonb_build_object('error', 'cerrado');
  end if;
  if p_game not in ('vegas', 'quema', 'avion', 'dj') then
    return jsonb_build_object('error', 'juego_invalido');
  end if;
  perform toth_join(p_user, p_uid);
  select * into r from toth_runs where username = p_user and not closed and day = toth_today() order by id desc limit 1;
  if not found then
    return jsonb_build_object('error', 'sin_partida');
  end if;
  select count(*), coalesce(bool_or(won), false) into tries, ganado from toth_attempts where run_id = r.id and game = p_game;
  if ganado then
    return jsonb_build_object('error', 'ya_ganado');
  end if;
  if tries >= cfg.attempts_per_game then
    return jsonb_build_object('error', 'sin_intentos', 'left', 0);
  end if;
  insert into toth_attempts (run_id, username, game, n) values (r.id, p_user, p_game, tries + 1);
  return jsonb_build_object('attempt', tries + 1, 'left', cfg.attempts_per_game - tries - 1);
end $$;

create or replace function toth_award(p_user text, p_uid text, p_game text, p_perf int, p_won boolean) returns jsonb
language plpgsql security definer set search_path = public as $$
declare cfg toth_config; r toth_runs; att toth_attempts; v_pts int; total int; g jsonb; k text; fin boolean := true;
begin
  select * into cfg from toth_config where id = 1;
  if now() < cfg.abre or now() >= cfg.cierra then
    return jsonb_build_object('error', 'cerrado');
  end if;
  perform toth_join(p_user, p_uid);
  select * into r from toth_runs where username = p_user and not closed order by id desc limit 1;
  if not found then
    return jsonb_build_object('error', 'sin_partida');
  end if;
  select * into att from toth_attempts
    where run_id = r.id and game = p_game and not closed
    order by started_at desc limit 1;
  if not found then
    return jsonb_build_object('error', 'sin_intento_abierto');
  end if;
  if now() - att.started_at < make_interval(secs => cfg.min_play_sec) then
    return jsonb_build_object('error', 'muy_rapido');
  end if;
  if now() - att.started_at > interval '30 minutes' then
    update toth_attempts set closed = true where id = att.id;
    return jsonb_build_object('error', 'expirado');
  end if;
  v_pts := case when p_won then 10 + greatest(0, least(100, coalesce(p_perf, 0))) + 20 else 0 end;
  update toth_attempts set closed = true, won = coalesce(p_won, false), pts = v_pts where id = att.id;
  update toth_players set points = points + v_pts, plays = plays + 1, reached_at = case when v_pts > 0 then now() else reached_at end
    where username = p_user returning points into total;
  g := toth_games(r.id);
  for k in select jsonb_object_keys(g) loop
    if not ((g -> k ->> 'won')::boolean or (g -> k ->> 'tries')::int >= cfg.attempts_per_game) then
      fin := false;
    end if;
  end loop;
  if fin then
    update toth_runs set closed = true where id = r.id;
  end if;
  return jsonb_build_object('points', v_pts, 'total', total, 'games', g, 'done', fin);
end $$;

create or replace function toth_rank(p_user text, p_uid text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare me toth_players; pos int; tot int;
begin
  select * into me from toth_players where username = p_user and uid = p_uid;
  if not found or me.points = 0 then
    return jsonb_build_object('pos', null, 'points', coalesce(me.points, 0), 'total', (select count(*) from toth_players where points > 0));
  end if;
  select count(*) + 1 into pos from toth_players
    where points > me.points or (points = me.points and reached_at < me.reached_at);
  select count(*) into tot from toth_players where points > 0;
  return jsonb_build_object('pos', pos, 'points', me.points, 'total', tot);
end $$;

revoke all on function toth_join(text, text), toth_games(bigint), toth_state(text, text), toth_run_start(text, text),
  toth_run_end(text, text), toth_start(text, text, text), toth_award(text, text, text, int, boolean),
  toth_rank(text, text) from public, anon, authenticated;
grant execute on function toth_state(text, text), toth_run_start(text, text), toth_run_end(text, text),
  toth_start(text, text, text), toth_award(text, text, text, int, boolean), toth_rank(text, text) to service_role;
