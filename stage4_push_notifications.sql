-- WSA Stage 4: device push subscriptions, groups, sender grants and campaign history.
-- Run once in Supabase SQL Editor as project owner.
create table if not exists public.wsa_push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members(id) on delete cascade,
  endpoint text not null unique,
  subscription jsonb not null,
  user_agent text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists wsa_push_subscriptions_member_idx on public.wsa_push_subscriptions(member_id);

create table if not exists public.wsa_notification_groups (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  description text,
  created_by uuid references public.members(id),
  created_at timestamptz not null default now()
);
create table if not exists public.wsa_notification_group_members (
  group_id uuid not null references public.wsa_notification_groups(id) on delete cascade,
  member_id uuid not null references public.members(id) on delete cascade,
  added_at timestamptz not null default now(),
  primary key(group_id, member_id)
);

-- An administrator grants a leader an exact sending scope. Scope types: all, branch, group, individual.
create table if not exists public.wsa_notification_sender_grants (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members(id) on delete cascade,
  audience_type text not null check (audience_type in ('all','branch','group','individual')),
  scope_id uuid,
  granted_by uuid not null references public.members(id),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  constraint wsa_sender_scope_shape check (
    (audience_type='all' and scope_id is null) or
    (audience_type<>'all' and scope_id is not null)
  )
);
create index if not exists wsa_sender_grants_member_idx on public.wsa_notification_sender_grants(member_id) where is_active;

create table if not exists public.wsa_push_campaigns (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.members(id),
  title text not null,
  message text not null,
  action_url text,
  audience_type text not null,
  audience_id uuid,
  recipient_count integer not null default 0,
  sent_count integer not null default 0,
  failed_count integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.wsa_push_subscriptions enable row level security;
alter table public.wsa_notification_groups enable row level security;
alter table public.wsa_notification_group_members enable row level security;
alter table public.wsa_notification_sender_grants enable row level security;
alter table public.wsa_push_campaigns enable row level security;

-- Shared role helper follows the WSA admin convention: members.role='admin' OR General Overseer.
create or replace function public.wsa_is_notification_admin(p_uid uuid default auth.uid())
returns boolean language sql stable security definer set search_path=public as $$
 select exists(select 1 from public.members m where m.id=p_uid and
   (m.role='admin' or m.leadership_role='general_overseer'))
   or exists(select 1 from public.member_leadership_roles r where r.member_id=p_uid
      and r.leadership_role='general_overseer' and r.is_active=true);
$$;
revoke all on function public.wsa_is_notification_admin(uuid) from public;
grant execute on function public.wsa_is_notification_admin(uuid) to authenticated;

-- Push subscription: each signed-in member can manage only their own device subscriptions.
drop policy if exists wsa_push_subscriptions_select_own on public.wsa_push_subscriptions;
create policy wsa_push_subscriptions_select_own on public.wsa_push_subscriptions for select to authenticated using(member_id=auth.uid());
drop policy if exists wsa_push_subscriptions_insert_own on public.wsa_push_subscriptions;
create policy wsa_push_subscriptions_insert_own on public.wsa_push_subscriptions for insert to authenticated with check(member_id=auth.uid());
drop policy if exists wsa_push_subscriptions_update_own on public.wsa_push_subscriptions;
create policy wsa_push_subscriptions_update_own on public.wsa_push_subscriptions for update to authenticated using(member_id=auth.uid()) with check(member_id=auth.uid());
drop policy if exists wsa_push_subscriptions_delete_own on public.wsa_push_subscriptions;
create policy wsa_push_subscriptions_delete_own on public.wsa_push_subscriptions for delete to authenticated using(member_id=auth.uid());

-- Only administrators can create/edit groups and sender grants. Members can read their own grants.
drop policy if exists wsa_groups_admin_all on public.wsa_notification_groups;
create policy wsa_groups_admin_all on public.wsa_notification_groups for all to authenticated using(public.wsa_is_notification_admin()) with check(public.wsa_is_notification_admin());
drop policy if exists wsa_groups_read_authenticated on public.wsa_notification_groups;
create policy wsa_groups_read_authenticated on public.wsa_notification_groups for select to authenticated using(true);
drop policy if exists wsa_group_members_admin_all on public.wsa_notification_group_members;
create policy wsa_group_members_admin_all on public.wsa_notification_group_members for all to authenticated using(public.wsa_is_notification_admin()) with check(public.wsa_is_notification_admin());
drop policy if exists wsa_grants_admin_all on public.wsa_notification_sender_grants;
create policy wsa_grants_admin_all on public.wsa_notification_sender_grants for all to authenticated using(public.wsa_is_notification_admin()) with check(public.wsa_is_notification_admin());
drop policy if exists wsa_grants_read_own on public.wsa_notification_sender_grants;
create policy wsa_grants_read_own on public.wsa_notification_sender_grants for select to authenticated using(member_id=auth.uid());
drop policy if exists wsa_campaigns_admin_read on public.wsa_push_campaigns;
create policy wsa_campaigns_admin_read on public.wsa_push_campaigns for select to authenticated using(public.wsa_is_notification_admin());

-- Service role (Edge Function) bypasses RLS. No browser client receives service-role or VAPID private keys.
