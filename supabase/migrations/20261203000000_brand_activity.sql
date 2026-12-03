-- Brand dashboard data (2026-12-03).
--
-- The brand dashboard (/brand: Home, Campaigns, Analytics, Creators, Finance,
-- Settings) needs every creator and post on the signed-in brand's own
-- campaigns. Submissions are only readable by their creator and admins, so
-- this read-only function returns one row per creator per campaign, for
-- campaigns the caller created, with the post if there is one. Admins get
-- their own campaigns too, never everyone's.
--
-- Needs 20261127000000_creator_onboarding.sql (profiles.city) first.

create or replace function public.brand_activity()
returns table (
  task_id uuid,
  user_id uuid,
  username text,
  is_verified_creator boolean,
  city text,
  participant_status text,
  joined_at timestamptz,
  submission_id uuid,
  submission_status text,
  post_url text,
  post_platform text,
  verified_views integer,
  submitted_at timestamptz,
  verified_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select
    cp.task_id,
    cp.user_id,
    p.username,
    coalesce(p.is_verified_creator, false),
    p.city,
    cp.status,
    cp.joined_at,
    s.id,
    s.status,
    s.post_url,
    s.post_platform,
    s.verified_views::integer,
    s.created_at::timestamptz,
    s.verified_at::timestamptz
  from campaign_participants cp
  join tasks t on t.id = cp.task_id
  join profiles p on p.id = cp.user_id
  left join submissions s on s.task_id = cp.task_id and s.user_id = cp.user_id
  where t.created_by = auth.uid()
  order by cp.joined_at desc;
$$;

revoke all on function public.brand_activity() from public, anon;
grant execute on function public.brand_activity() to authenticated;
