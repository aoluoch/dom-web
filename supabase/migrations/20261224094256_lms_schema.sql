-- DOM Institute LMS: tables, helpers, triggers.
-- Access model: nobody gets anything by default. Row access is decided by the
-- helpers in the (unexposed) private schema, never by client-supplied claims.

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to anon, authenticated, service_role;
alter default privileges in schema private revoke execute on functions from public;

-- ---------------------------------------------------------------- tables
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique check (char_length(email) <= 254),
  full_name text not null check (char_length(full_name) between 1 and 160),
  role text not null check (role in ('student', 'teacher', 'admin')),
  status text not null default 'active' check (status in ('active', 'suspended')),
  must_change_password boolean not null default true,
  temp_password_expires_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.courses (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null check (char_length(title) between 1 and 160),
  summary text not null default '' check (char_length(summary) <= 2000),
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  created_at timestamptz not null default now()
);

create table public.course_topics (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses (id) on delete cascade,
  position int not null check (position > 0),
  title text not null check (char_length(title) between 1 and 200),
  description text not null default '' check (char_length(description) <= 4000),
  unique (course_id, position) deferrable initially deferred
);

create table public.cohorts (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses (id) on delete restrict,
  name text not null check (char_length(name) between 1 and 120),
  delivery_format text not null default 'Live online via Zoom' check (char_length(delivery_format) <= 120),
  starts_on date not null,
  applications_open_at timestamptz,
  applications_close_at timestamptz,
  dates_confirmed boolean not null default false,
  teacher_id uuid references public.profiles (id) on delete set null,
  teacher_name text,
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  created_at timestamptz not null default now(),
  unique (course_id, name),
  check (applications_close_at > applications_open_at),
  check (status <> 'published' or (applications_open_at is not null and applications_close_at is not null))
);
create index cohorts_teacher_idx on public.cohorts (teacher_id);

create sequence private.application_number_seq;

create table public.applications (
  id uuid primary key default gen_random_uuid(),
  application_no text not null unique,
  cohort_id uuid not null references public.cohorts (id) on delete restrict,
  first_name text not null check (char_length(first_name) between 1 and 80),
  last_name text not null check (char_length(last_name) between 1 and 80),
  email text not null check (char_length(email) <= 254 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  phone text not null check (char_length(phone) between 6 and 40),
  country text not null check (char_length(country) between 1 and 80),
  time_zone text not null check (char_length(time_zone) between 1 and 80),
  church text check (char_length(church) <= 160),
  ministry_role text check (char_length(ministry_role) <= 80),
  motivation text not null check (char_length(motivation) between 1 and 1000),
  consent_at timestamptz not null,
  status text not null default 'new' check (status in
    ('new', 'in_review', 'info_requested', 'offered', 'accepted', 'enrolled', 'declined', 'withdrawn')),
  internal_note text not null default '' check (char_length(internal_note) <= 4000),
  info_request text check (char_length(info_request) <= 2000),
  info_response text check (char_length(info_response) <= 2000),
  submitted_at timestamptz not null default now(),
  reviewed_at timestamptz,
  offered_at timestamptz,
  responded_at timestamptz
);
create index applications_cohort_status_idx on public.applications (cohort_id, status);
create unique index applications_one_open_per_email on public.applications (cohort_id, lower(email))
  where status not in ('declined', 'withdrawn');

create table private.application_links (
  token_hash text primary key,
  application_id uuid not null references public.applications (id) on delete cascade,
  expires_at timestamptz not null default now() + interval '180 days',
  created_at timestamptz not null default now()
);
create index application_links_application_idx on private.application_links (application_id);

create table public.enrollments (
  id uuid primary key default gen_random_uuid(),
  cohort_id uuid not null references public.cohorts (id) on delete restrict,
  student_id uuid not null references public.profiles (id) on delete cascade,
  application_id uuid unique references public.applications (id) on delete set null,
  status text not null default 'active' check (status in ('active', 'withdrawn')),
  enrolled_at timestamptz not null default now(),
  graduated_at timestamptz,
  graduation_approved_by uuid references public.profiles (id) on delete set null,
  graduation_email_sent_at timestamptz,
  unique (cohort_id, student_id)
);
create index enrollments_student_idx on public.enrollments (student_id);
create index enrollments_approver_idx on public.enrollments (graduation_approved_by);

create table public.topic_completions (
  enrollment_id uuid not null references public.enrollments (id) on delete cascade,
  topic_id uuid not null references public.course_topics (id) on delete cascade,
  completed_at timestamptz not null default now(),
  marked_by uuid default auth.uid() references public.profiles (id) on delete set null,
  primary key (enrollment_id, topic_id)
);
create index topic_completions_topic_idx on public.topic_completions (topic_id);
create index topic_completions_marker_idx on public.topic_completions (marked_by);

create table public.class_sessions (
  id uuid primary key default gen_random_uuid(),
  cohort_id uuid not null references public.cohorts (id) on delete cascade,
  topic_id uuid references public.course_topics (id) on delete set null,
  title text not null check (char_length(title) between 1 and 200),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  join_url text check (join_url ~ '^https://' and char_length(join_url) <= 1000),
  created_at timestamptz not null default now(),
  check (ends_at > starts_at)
);
create index class_sessions_cohort_idx on public.class_sessions (cohort_id, starts_at);
create index class_sessions_topic_idx on public.class_sessions (topic_id);

create table public.resources (
  id uuid primary key default gen_random_uuid(),
  cohort_id uuid not null references public.cohorts (id) on delete cascade,
  topic_id uuid references public.course_topics (id) on delete set null,
  kind text not null check (kind in ('notes', 'recording')),
  title text not null check (char_length(title) between 1 and 200),
  file_path text unique,
  file_size bigint,
  url text check (url ~ '^https://' and char_length(url) <= 1000),
  status text not null default 'draft' check (status in ('draft', 'published')),
  published_at timestamptz,
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  check ((kind = 'notes' and file_path is not null and url is null)
      or (kind = 'recording' and url is not null and file_path is null)),
  -- A resource can only point at a file inside its own cohort's folder.
  check (file_path is null or split_part(file_path, '/', 1) = cohort_id::text)
);
create index resources_cohort_idx on public.resources (cohort_id, status);
create index resources_topic_idx on public.resources (topic_id);
create index resources_creator_idx on public.resources (created_by);

create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  cohort_id uuid not null references public.cohorts (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  body text not null check (char_length(body) between 1 and 4000),
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index announcements_cohort_idx on public.announcements (cohort_id, created_at desc);
create index announcements_creator_idx on public.announcements (created_by);

create table public.form_submissions (
  id uuid primary key default gen_random_uuid(),
  form_type text not null check (form_type in ('contact', 'membership', 'institute_interest', 'student_support')),
  full_name text not null check (char_length(full_name) between 1 and 160),
  email text not null check (char_length(email) <= 254 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  phone text check (char_length(phone) <= 40),
  subject text not null check (char_length(subject) between 1 and 200),
  message text check (char_length(message) <= 5000),
  data jsonb not null default '{}' check (jsonb_typeof(data) = 'object' and octet_length(data::text) <= 16000),
  status text not null default 'new' check (status in ('new', 'read', 'archived')),
  admin_note text not null default '' check (char_length(admin_note) <= 4000),
  created_at timestamptz not null default now()
);
create index form_submissions_status_idx on public.form_submissions (status, created_at desc);

create table public.audit_log (
  id bigint generated always as identity primary key,
  actor_id uuid,
  action text not null,
  entity text not null,
  entity_id uuid,
  detail jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index audit_log_created_idx on public.audit_log (created_at desc);

create table private.rate_limits (
  id bigint generated always as identity primary key,
  bucket text not null,
  hit_at timestamptz not null default now()
);
create index rate_limits_bucket_idx on private.rate_limits (bucket, hit_at);

-- ---------------------------------------------------------------- access helpers
-- Staff must have passed two-step verification in this session (aal2).
create function private.has_role(wanted text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid())
      and p.role = wanted and p.status = 'active' and not p.must_change_password
  ) and (wanted = 'student' or coalesce(auth.jwt() ->> 'aal', '') = 'aal2');
$$;

create function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$ select private.has_role('admin'); $$;

create function private.teaches(target_cohort uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.has_role('teacher') and exists (
    select 1 from public.cohorts c where c.id = target_cohort and c.teacher_id = (select auth.uid()));
$$;

create function private.is_enrolled(target_cohort uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.has_role('student') and exists (
    select 1 from public.enrollments e
    where e.cohort_id = target_cohort and e.student_id = (select auth.uid()) and e.status = 'active');
$$;

-- Student, teacher or admin attached to any cohort of this course.
create function private.can_view_course(target_course uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.cohorts c where c.course_id = target_course
      and (private.teaches(c.id) or private.is_enrolled(c.id)));
$$;

create function private.teaches_student(target_student uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.has_role('teacher') and exists (
    select 1 from public.enrollments e join public.cohorts c on c.id = e.cohort_id
    where e.student_id = target_student and c.teacher_id = (select auth.uid()));
$$;

create function private.can_manage_file(object_name text) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.is_admin() or exists (
    select 1 from public.cohorts c
    where c.id::text = split_part(object_name, '/', 1) and private.teaches(c.id));
$$;

create function private.can_read_file(object_name text) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.can_manage_file(object_name) or exists (
    select 1 from public.resources r
    where r.file_path = object_name and r.status = 'published' and private.is_enrolled(r.cohort_id));
$$;

-- ---------------------------------------------------------------- abuse protection
create function private.enforce_rate_limit(form text, max_hits int, per interval) returns void
language plpgsql security definer set search_path = '' as $$
declare
  headers json := nullif(current_setting('request.headers', true), '')::json;
  ip text := coalesce(headers ->> 'cf-connecting-ip', split_part(headers ->> 'x-forwarded-for', ',', 1));
  key text;
begin
  if ip is null or ip = '' then return; end if;
  key := form || ':' || encode(sha256(convert_to(ip, 'UTF8')), 'hex');
  delete from private.rate_limits where hit_at < now() - interval '1 day';
  if (select count(*) from private.rate_limits r where r.bucket = key and r.hit_at > now() - per) >= max_hits then
    raise exception 'Too many submissions. Please wait a while and try again.' using errcode = 'P0001';
  end if;
  insert into private.rate_limits (bucket) values (key);
end $$;

create function private.on_form_submission() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform private.enforce_rate_limit('form', 8, interval '1 hour');
  return new;
end $$;
create trigger form_submission_rate_limit before insert on public.form_submissions
  for each row execute function private.on_form_submission();

-- ---------------------------------------------------------------- integrity triggers
create function private.on_cohort_write() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.teacher_id is null then
    new.teacher_name := null;
  else
    select p.full_name into new.teacher_name from public.profiles p
      where p.id = new.teacher_id and p.role = 'teacher';
    if new.teacher_name is null then raise exception 'The assigned teacher must have a teacher account.'; end if;
  end if;
  return new;
end $$;
create trigger cohort_teacher before insert or update on public.cohorts
  for each row execute function private.on_cohort_write();

create function private.check_topic_matches_cohort() returns trigger
language plpgsql security definer set search_path = '' as $$
declare cohort uuid;
begin
  if tg_table_name = 'topic_completions' then
    select e.cohort_id into cohort from public.enrollments e where e.id = new.enrollment_id;
  else
    cohort := new.cohort_id;
  end if;
  if new.topic_id is not null and not exists (
    select 1 from public.course_topics t join public.cohorts c on c.course_id = t.course_id
    where t.id = new.topic_id and c.id = cohort) then
    raise exception 'That topic does not belong to this course.';
  end if;
  return new;
end $$;
create trigger completion_topic before insert or update on public.topic_completions
  for each row execute function private.check_topic_matches_cohort();
create trigger session_topic before insert or update on public.class_sessions
  for each row execute function private.check_topic_matches_cohort();
create trigger resource_topic before insert or update on public.resources
  for each row execute function private.check_topic_matches_cohort();

create function private.stamp_published() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.status = 'published' then new.published_at := coalesce(new.published_at, now());
  else new.published_at := null; end if;
  return new;
end $$;
create trigger resource_published before insert or update on public.resources
  for each row execute function private.stamp_published();

-- Choosing a new password is the only thing that lifts the first-sign-in lock,
-- and an expired temporary password cannot lift it.
create function private.on_password_changed() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.encrypted_password is distinct from old.encrypted_password then
    update public.profiles set must_change_password = false, temp_password_expires_at = null
    where id = new.id and must_change_password
      and (temp_password_expires_at is null or temp_password_expires_at > now());
  end if;
  return new;
end $$;
create trigger profile_password_changed after update of encrypted_password on auth.users
  for each row execute function private.on_password_changed();

create function private.audit() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  o jsonb := case when tg_op = 'INSERT' then '{}'::jsonb else to_jsonb(old) end;
  n jsonb := case when tg_op = 'DELETE' then '{}'::jsonb else to_jsonb(new) end;
  changed jsonb := '{}';
  k text;
begin
  foreach k in array array['status', 'role', 'must_change_password', 'graduated_at', 'teacher_id'] loop
    if (o -> k) is distinct from (n -> k) and coalesce(o -> k, n -> k) is not null then
      changed := changed || jsonb_build_object(k, jsonb_build_array(o -> k, n -> k));
    end if;
  end loop;
  if tg_op <> 'UPDATE' or changed <> '{}' then
    insert into public.audit_log (actor_id, action, entity, entity_id, detail)
    values ((select auth.uid()), lower(tg_op), tg_table_name, coalesce(n ->> 'id', o ->> 'id')::uuid, changed);
  end if;
  return null;
end $$;
create trigger audit_profiles after insert or update or delete on public.profiles for each row execute function private.audit();
create trigger audit_applications after insert or update or delete on public.applications for each row execute function private.audit();
create trigger audit_enrollments after insert or update or delete on public.enrollments for each row execute function private.audit();
create trigger audit_courses after insert or update or delete on public.courses for each row execute function private.audit();
create trigger audit_cohorts after insert or update or delete on public.cohorts for each row execute function private.audit();

-- Run from the SQL editor only (no API role can execute it) to create the first administrator:
--   select private.make_admin('person@example.org', 'Full Name');
create function private.make_admin(user_email text, name text) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid;
begin
  select u.id into uid from auth.users u where lower(u.email) = lower(user_email);
  if uid is null then raise exception 'Create the user under Authentication > Users first.'; end if;
  insert into public.profiles (id, email, full_name, role, must_change_password)
  values (uid, lower(user_email), name, 'admin', false)
  on conflict (id) do update set role = 'admin', status = 'active', must_change_password = false;
end $$;
