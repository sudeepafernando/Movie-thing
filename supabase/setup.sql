-- Run once in the Supabase SQL Editor. Safe to re-run; does not erase votes.
create table if not exists public.festival_state (
 id integer primary key check (id = 1),
 is_open boolean not null default false
);
insert into public.festival_state(id,is_open) values (1,false) on conflict(id) do nothing;
create table if not exists public.festival_ballots (
 voter_id text primary key,
 votes jsonb not null check (jsonb_typeof(votes) = 'object'),
 submitted_at timestamptz not null default now()
);
alter table public.festival_state enable row level security;
alter table public.festival_ballots enable row level security;
revoke all on public.festival_state, public.festival_ballots from public, anon, authenticated;
grant select, update on public.festival_state to service_role;
grant select, insert on public.festival_ballots to service_role;
-- Lock the state row so closing the poll and concurrent submissions cannot race.
create or replace function public.cast_festival_ballot(p_voter_id text,p_votes jsonb)
returns text language plpgsql security invoker set search_path = '' as $$
declare v_open boolean;
begin
 select is_open into v_open from public.festival_state where id=1 for update;
 if exists(select 1 from public.festival_ballots where voter_id=p_voter_id) then return 'duplicate'; end if;
 if v_open is distinct from true then return 'closed'; end if;
 insert into public.festival_ballots(voter_id,votes) values(p_voter_id,p_votes) on conflict(voter_id) do nothing;
 if found then return 'accepted'; else return 'duplicate'; end if;
end;
$$;
revoke all on function public.cast_festival_ballot(text,jsonb) from public, anon, authenticated;
grant execute on function public.cast_festival_ballot(text,jsonb) to service_role;
notify pgrst, 'reload schema';
