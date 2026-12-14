-- Comments on RFCs. Run this once in Supabase: SQL Editor → New query → paste → Run.
-- Anyone can read. Signed-in users can post and delete their own comments.
-- The author's name and avatar are filled in from their GitHub profile, so they can't be faked.

create table if not exists public.comments (
  id            uuid primary key default gen_random_uuid(),
  entry_id      text not null,
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  author_name   text not null default '',
  author_avatar text,
  body          text not null check (char_length(body) between 1 and 4000),
  created_at    timestamptz not null default now()
);

create index if not exists comments_entry_id_idx on public.comments (entry_id, created_at);

alter table public.comments enable row level security;

create policy "Anyone can read comments"
  on public.comments for select
  using (true);

create policy "Signed-in users can post as themselves"
  on public.comments for insert
  to authenticated
  with check (user_id = auth.uid());

create policy "Users can delete their own comments"
  on public.comments for delete
  to authenticated
  using (user_id = auth.uid());

-- Fill in name and avatar from the signed-in user's GitHub profile.
create or replace function public.set_comment_author()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  meta jsonb;
begin
  select raw_user_meta_data into meta from auth.users where id = auth.uid();
  new.user_id := auth.uid();
  new.author_name := coalesce(meta ->> 'user_name', meta ->> 'full_name', meta ->> 'name', 'Anonymous');
  new.author_avatar := meta ->> 'avatar_url';
  new.created_at := now();
  return new;
end;
$$;

drop trigger if exists comments_set_author on public.comments;
create trigger comments_set_author
  before insert on public.comments
  for each row execute function public.set_comment_author();
