-- Students can follow the application behind each enrolment, never the internal review note.
create function private.my_applications() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'application_no', a.application_no, 'status', a.status, 'course_title', k.title, 'cohort_name', c.name,
    'submitted_at', a.submitted_at, 'offered_at', a.offered_at, 'responded_at', a.responded_at,
    'enrolled_at', e.enrolled_at) order by a.submitted_at desc), '[]'::jsonb)
  from public.enrollments e
  join public.applications a on a.id = e.application_id
  join public.cohorts c on c.id = a.cohort_id
  join public.courses k on k.id = c.course_id
  where e.student_id = (select auth.uid()) and private.is_enrolled(e.cohort_id);
$$;
create function public.my_applications() returns jsonb
language sql stable set search_path = '' as $$ select private.my_applications(); $$;
revoke execute on function private.my_applications(), public.my_applications() from public, anon;
grant execute on function private.my_applications(), public.my_applications() to authenticated;
