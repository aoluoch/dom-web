-- Grants, row level security, private storage and the few public entry points.

revoke all on all tables in schema public from anon, authenticated;
revoke execute on all functions in schema private from public, anon, authenticated;

grant select on public.courses, public.course_topics, public.cohorts to anon, authenticated;
grant insert (form_type, full_name, email, phone, subject, message, data) on public.form_submissions to anon, authenticated;

grant select on public.profiles, public.applications, public.enrollments, public.topic_completions,
  public.class_sessions, public.resources, public.announcements, public.form_submissions, public.audit_log to authenticated;
grant insert, update, delete on public.courses, public.course_topics, public.class_sessions,
  public.resources, public.announcements to authenticated;
grant insert, update on public.cohorts to authenticated;
grant insert, delete on public.topic_completions to authenticated;
grant update (internal_note) on public.applications to authenticated;
grant update (status, admin_note) on public.form_submissions to authenticated;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;

grant execute on function private.has_role(text), private.is_admin(), private.teaches(uuid),
  private.is_enrolled(uuid), private.can_view_course(uuid), private.teaches_student(uuid),
  private.can_manage_file(text), private.can_read_file(text) to authenticated, service_role;

alter table public.profiles enable row level security;
alter table public.courses enable row level security;
alter table public.course_topics enable row level security;
alter table public.cohorts enable row level security;
alter table public.applications enable row level security;
alter table public.enrollments enable row level security;
alter table public.topic_completions enable row level security;
alter table public.class_sessions enable row level security;
alter table public.resources enable row level security;
alter table public.announcements enable row level security;
alter table public.form_submissions enable row level security;
alter table public.audit_log enable row level security;
alter table private.application_links enable row level security;
alter table private.rate_limits enable row level security;

-- profiles: read only from the browser; every change goes through the admin function.
create policy "read own, own students, or all as admin" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select private.is_admin()) or private.teaches_student(id));

-- catalogue
create policy "public reads published courses" on public.courses for select to anon using (status = 'published');
create policy "members read their courses" on public.courses for select to authenticated
  using (status = 'published' or (select private.is_admin()) or private.can_view_course(id));
create policy "admin adds courses" on public.courses for insert to authenticated with check ((select private.is_admin()));
create policy "admin edits courses" on public.courses for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "admin deletes courses" on public.courses for delete to authenticated using ((select private.is_admin()));

create policy "public reads published topics" on public.course_topics for select to anon
  using (exists (select 1 from public.courses c where c.id = course_id and c.status = 'published'));
create policy "members read topics" on public.course_topics for select to authenticated
  using (exists (select 1 from public.courses c where c.id = course_id));
create policy "admin adds topics" on public.course_topics for insert to authenticated with check ((select private.is_admin()));
create policy "admin edits topics" on public.course_topics for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "admin deletes topics" on public.course_topics for delete to authenticated using ((select private.is_admin()));

create policy "public reads published cohorts" on public.cohorts for select to anon
  using (status = 'published' and exists (select 1 from public.courses c where c.id = course_id and c.status = 'published'));
create policy "members read their cohorts" on public.cohorts for select to authenticated
  using ((select private.is_admin()) or private.teaches(id) or private.is_enrolled(id)
    or (status = 'published' and exists (select 1 from public.courses c where c.id = course_id and c.status = 'published')));
create policy "admin adds cohorts" on public.cohorts for insert to authenticated with check ((select private.is_admin()));
create policy "admin edits cohorts" on public.cohorts for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- admissions
create policy "admin reads applications" on public.applications for select to authenticated using ((select private.is_admin()));
create policy "admin notes applications" on public.applications for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- enrolment and progress
create policy "read own, taught, or all as admin" on public.enrollments for select to authenticated
  using ((select private.is_admin()) or private.teaches(cohort_id)
    or (student_id = (select auth.uid()) and private.is_enrolled(cohort_id)));
create policy "read progress of visible enrolments" on public.topic_completions for select to authenticated
  using (exists (select 1 from public.enrollments e where e.id = enrollment_id));
create policy "staff mark progress" on public.topic_completions for insert to authenticated
  with check (marked_by = (select auth.uid()) and exists (select 1 from public.enrollments e
    where e.id = enrollment_id and e.graduated_at is null
      and ((select private.is_admin()) or private.teaches(e.cohort_id))));
create policy "staff unmark progress" on public.topic_completions for delete to authenticated
  using (exists (select 1 from public.enrollments e
    where e.id = enrollment_id and e.graduated_at is null
      and ((select private.is_admin()) or private.teaches(e.cohort_id))));

-- class content
create policy "read class sessions" on public.class_sessions for select to authenticated
  using ((select private.is_admin()) or private.teaches(cohort_id) or private.is_enrolled(cohort_id));
create policy "staff add sessions" on public.class_sessions for insert to authenticated
  with check ((select private.is_admin()) or private.teaches(cohort_id));
create policy "staff edit sessions" on public.class_sessions for update to authenticated
  using ((select private.is_admin()) or private.teaches(cohort_id))
  with check ((select private.is_admin()) or private.teaches(cohort_id));
create policy "staff delete sessions" on public.class_sessions for delete to authenticated
  using ((select private.is_admin()) or private.teaches(cohort_id));

create policy "read resources" on public.resources for select to authenticated
  using ((select private.is_admin()) or private.teaches(cohort_id)
    or (status = 'published' and private.is_enrolled(cohort_id)));
create policy "staff add resources" on public.resources for insert to authenticated
  with check (created_by = (select auth.uid()) and ((select private.is_admin()) or private.teaches(cohort_id)));
create policy "staff edit resources" on public.resources for update to authenticated
  using ((select private.is_admin()) or private.teaches(cohort_id))
  with check ((select private.is_admin()) or private.teaches(cohort_id));
create policy "staff delete resources" on public.resources for delete to authenticated
  using ((select private.is_admin()) or private.teaches(cohort_id));

create policy "read announcements" on public.announcements for select to authenticated
  using ((select private.is_admin()) or private.teaches(cohort_id) or private.is_enrolled(cohort_id));
create policy "staff add announcements" on public.announcements for insert to authenticated
  with check (created_by = (select auth.uid()) and ((select private.is_admin()) or private.teaches(cohort_id)));
create policy "staff edit announcements" on public.announcements for update to authenticated
  using ((select private.is_admin()) or private.teaches(cohort_id))
  with check ((select private.is_admin()) or private.teaches(cohort_id));
create policy "staff delete announcements" on public.announcements for delete to authenticated
  using ((select private.is_admin()) or private.teaches(cohort_id));

-- website forms: anyone can write, only administrators can read.
create policy "anyone submits a form" on public.form_submissions for insert to anon, authenticated
  with check (status = 'new' and admin_note = '');
create policy "admin reads submissions" on public.form_submissions for select to authenticated using ((select private.is_admin()));
create policy "admin updates submissions" on public.form_submissions for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

create policy "admin reads audit log" on public.audit_log for select to authenticated using ((select private.is_admin()));

-- ---------------------------------------------------------------- private file storage
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('course-resources', 'course-resources', false, 20971520,
  array['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']);

create policy "course files: read when allowed" on storage.objects for select to authenticated
  using (bucket_id = 'course-resources' and private.can_read_file(name));
create policy "course files: staff upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'course-resources' and private.can_manage_file(name));
create policy "course files: staff delete" on storage.objects for delete to authenticated
  using (bucket_id = 'course-resources' and private.can_manage_file(name));

-- ---------------------------------------------------------------- applicant entry points
-- Applicants have no account. Each private link holds 256 random bits; only its hash is stored.
create function private.new_application_link(app uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare token text := encode(extensions.gen_random_bytes(32), 'hex');
begin
  insert into private.application_links (token_hash, application_id)
  values (encode(sha256(convert_to(token, 'UTF8')), 'hex'), app);
  return token;
end $$;

create function private.application_for_token(token text) returns uuid
language sql stable security definer set search_path = '' as $$
  select l.application_id from private.application_links l
  where l.token_hash = encode(sha256(convert_to(coalesce(token, ''), 'UTF8')), 'hex') and l.expires_at > now();
$$;

create function private.submit_application(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  co public.cohorts;
  app public.applications;
begin
  perform private.enforce_rate_limit('application', 5, interval '1 hour');
  select c.* into co from public.cohorts c join public.courses k on k.id = c.course_id
    where c.id = (p ->> 'cohort_id')::uuid and c.status = 'published' and k.status = 'published';
  if co.id is null then raise exception 'This course is not open for applications.'; end if;
  if now() < co.applications_open_at then raise exception 'Applications have not opened yet.'; end if;
  if now() > co.applications_close_at then raise exception 'Applications for this cohort have closed.'; end if;
  if (p ->> 'consent') is distinct from 'true' then raise exception 'Please confirm your details and consent.'; end if;
  begin
    insert into public.applications (application_no, cohort_id, first_name, last_name, email, phone, country,
      time_zone, church, ministry_role, motivation, consent_at)
    values (
      'DOM-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('private.application_number_seq')::text, 4, '0'),
      co.id, trim(p ->> 'first_name'), trim(p ->> 'last_name'), lower(trim(p ->> 'email')), trim(p ->> 'phone'),
      trim(p ->> 'country'), trim(p ->> 'time_zone'), nullif(trim(p ->> 'church'), ''),
      nullif(trim(p ->> 'ministry_role'), ''), trim(p ->> 'motivation'), now())
    returning * into app;
  exception
    when unique_violation then
      raise exception 'We already have an application for this email address. Please use your private link or contact admissions.';
    when check_violation or not_null_violation then
      raise exception 'Please check your details and complete every required field.';
  end;
  return jsonb_build_object('application_no', app.application_no, 'token', private.new_application_link(app.id));
end $$;

create function private.get_application(token text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'application_no', a.application_no, 'first_name', a.first_name, 'last_name', a.last_name,
    'status', a.status, 'submitted_at', a.submitted_at, 'reviewed_at', a.reviewed_at,
    'offered_at', a.offered_at, 'responded_at', a.responded_at,
    'info_request', a.info_request, 'info_response', a.info_response,
    'course_title', k.title, 'course_slug', k.slug, 'cohort_name', c.name,
    'starts_on', c.starts_on, 'delivery_format', c.delivery_format)
  from public.applications a join public.cohorts c on c.id = a.cohort_id join public.courses k on k.id = c.course_id
  where a.id = private.application_for_token(token);
$$;

create function private.respond_to_application(token text, action text, message text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare app uuid := private.application_for_token(token);
begin
  if app is null then raise exception 'This private link is not valid or has expired.'; end if;
  if action in ('accept', 'decline') then
    update public.applications a set responded_at = now(),
      status = case action when 'accept' then 'accepted' else 'withdrawn' end
    where a.id = app and a.status = 'offered';
  elsif action = 'reply' and char_length(trim(coalesce(message, ''))) between 1 and 2000 then
    update public.applications a set info_response = trim(message), status = 'in_review'
    where a.id = app and a.status = 'info_requested';
  else
    raise exception 'That response is not valid.';
  end if;
  if not found then raise exception 'This application is not waiting for that response.'; end if;
  return private.get_application(token);
end $$;

-- ---------------------------------------------------------------- administrator actions
create function private.review_application(app uuid, action text, message text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare link text;
begin
  if not private.is_admin() then raise exception 'Administrator access is required.' using errcode = '42501'; end if;
  if action = 'review' then
    update public.applications a set status = 'in_review', reviewed_at = coalesce(a.reviewed_at, now())
      where a.id = app and a.status = 'new';
  elsif action = 'request_info' then
    if char_length(trim(coalesce(message, ''))) not between 1 and 2000 then
      raise exception 'Write what you need from the applicant.'; end if;
    update public.applications a set status = 'info_requested', info_request = trim(message), info_response = null,
      reviewed_at = coalesce(a.reviewed_at, now())
      where a.id = app and a.status in ('new', 'in_review', 'info_requested');
  elsif action = 'offer' then
    update public.applications a set status = 'offered', offered_at = now(), reviewed_at = coalesce(a.reviewed_at, now())
      where a.id = app and a.status in ('new', 'in_review', 'info_requested', 'offered');
  elsif action = 'decline' then
    update public.applications a set status = 'declined', reviewed_at = coalesce(a.reviewed_at, now())
      where a.id = app and a.status in ('new', 'in_review', 'info_requested', 'offered');
  else
    raise exception 'Unknown action.';
  end if;
  if not found then raise exception 'This application has already moved on. Refresh and try again.'; end if;
  if action in ('request_info', 'offer', 'decline') then link := private.new_application_link(app); end if;
  return jsonb_build_object('token', link);
end $$;

create function private.approve_graduation(target uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare total int; done int;
begin
  if not private.is_admin() then raise exception 'Administrator access is required.' using errcode = '42501'; end if;
  select count(t.id), count(d.topic_id) into total, done
    from public.enrollments e join public.cohorts c on c.id = e.cohort_id
    join public.course_topics t on t.course_id = c.course_id
    left join public.topic_completions d on d.enrollment_id = e.id and d.topic_id = t.id
    where e.id = target and e.status = 'active';
  if total = 0 or done < total then raise exception 'Every course topic must be completed first.'; end if;
  update public.enrollments set graduated_at = now(), graduation_approved_by = (select auth.uid())
    where id = target and graduated_at is null;
  if not found then raise exception 'This graduation was already approved.'; end if;
end $$;

-- Thin, unprivileged wrappers: the only functions reachable through the API.
create function public.submit_application(p jsonb) returns jsonb
language sql set search_path = '' as $$ select private.submit_application(p); $$;
create function public.get_application(token text) returns jsonb
language sql stable set search_path = '' as $$ select private.get_application(token); $$;
create function public.respond_to_application(token text, action text, message text default null) returns jsonb
language sql set search_path = '' as $$ select private.respond_to_application(token, action, message); $$;
create function public.review_application(app uuid, action text, message text default null) returns jsonb
language sql set search_path = '' as $$ select private.review_application(app, action, message); $$;
create function public.approve_graduation(target uuid) returns void
language sql set search_path = '' as $$ select private.approve_graduation(target); $$;
create function public.am_i_admin() returns boolean
language sql stable set search_path = '' as $$ select private.is_admin(); $$;

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.submit_application(jsonb), public.get_application(text),
  public.respond_to_application(text, text, text) to anon, authenticated;
grant execute on function private.submit_application(jsonb), private.get_application(text),
  private.respond_to_application(text, text, text) to anon, authenticated;
grant execute on function public.review_application(uuid, text, text), public.approve_graduation(uuid),
  public.am_i_admin(), private.review_application(uuid, text, text), private.approve_graduation(uuid) to authenticated;

-- ---------------------------------------------------------------- opening catalogue (from the approved design)
with course as (
  insert into public.courses (slug, title, summary, status)
  values ('school-of-deliverance', 'School of Deliverance',
    'Gain an understanding of spiritual authority and how to utilize it in the deliverance ministry.', 'published')
  returning id
), topics as (
  insert into public.course_topics (course_id, position, title)
  select course.id, t.n, t.title from course, (values
    (1, 'Introduction to deliverance and its biblical foundation'),
    (2, 'The authority of the believer'),
    (3, 'Understanding demonology'),
    (4, 'Overcoming the works of demons and evil spirits'),
    (5, 'How to be delivered from demonic oppression'),
    (6, 'Permanently breaking the hold of witchcraft'),
    (7, 'The Holy Spirit in the deliverance ministry'),
    (8, 'Maintaining your deliverance')) as t(n, title)
)
insert into public.cohorts (course_id, name, starts_on, applications_open_at, applications_close_at, status)
select id, 'Cohort One', '2027-02-15', '2026-11-14 00:00+00', '2027-01-31 23:59+00', 'published' from course;
