create table if not exists public.member_profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null unique
    check (username = lower(username) and username ~ '^[a-z0-9._-]{3,24}$'),
  email text not null,
  full_name text not null check (char_length(full_name) between 2 and 60),
  about_me text not null default '' check (char_length(about_me) <= 160),
  avatar_data text check (
    avatar_data is null
    or (
      char_length(avatar_data) <= 240000
      and avatar_data ~ '^data:image/jpeg;base64,[A-Za-z0-9+/]+={0,2}$'
    )
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.member_profiles enable row level security;

create policy "Members can read their own profile"
  on public.member_profiles for select to authenticated
  using ((select auth.uid()) = id);

create policy "Members can update their own profile"
  on public.member_profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

revoke all on public.member_profiles from anon, authenticated;
grant select on public.member_profiles to authenticated;
grant update (full_name, about_me, avatar_data, updated_at) on public.member_profiles to authenticated;
grant all on public.member_profiles to service_role;

create or replace function public.create_member_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  requested_username text := lower(trim(coalesce(new.raw_user_meta_data ->> 'username', '')));
  requested_name text := trim(coalesce(new.raw_user_meta_data ->> 'full_name', ''));
  requested_about text := coalesce(new.raw_user_meta_data ->> 'about_me', '');
  requested_avatar text := new.raw_user_meta_data ->> 'avatar_data';
begin
  if requested_username !~ '^[a-z0-9._-]{3,24}$'
     or char_length(requested_name) not between 2 and 60
     or char_length(requested_about) > 160
     or (requested_avatar is not null and (
       char_length(requested_avatar) > 240000
       or requested_avatar !~ '^data:image/jpeg;base64,[A-Za-z0-9+/]+={0,2}$'
     )) then
    raise exception 'Profile details are invalid.';
  end if;

  insert into public.member_profiles (id, username, email, full_name, about_me, avatar_data)
  values (
    new.id,
    requested_username,
    lower(new.email),
    requested_name,
    requested_about,
    requested_avatar
  );
  update auth.users
    set raw_user_meta_data = raw_user_meta_data - 'avatar_data'
    where id = new.id;
  return new;
end;
$$;

revoke all on function public.create_member_profile() from public, anon, authenticated;

drop trigger if exists on_auth_user_created_member_profile on auth.users;
create trigger on_auth_user_created_member_profile
  after insert on auth.users
  for each row execute function public.create_member_profile();

create or replace function public.update_member_profile_timestamp()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists member_profile_updated_at on public.member_profiles;
create trigger member_profile_updated_at
  before update on public.member_profiles
  for each row execute function public.update_member_profile_timestamp();
