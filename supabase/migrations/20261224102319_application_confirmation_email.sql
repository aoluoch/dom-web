-- One confirmation email per application. Only the server (service_role) can claim it.
alter table public.applications add column confirmation_sent_at timestamptz;

create function public.claim_application_confirmation(token text) returns jsonb
language sql set search_path = '' as $$
  with claimed as (
    update public.applications a set confirmation_sent_at = now()
    where a.id = private.application_for_token(token) and a.confirmation_sent_at is null
    returning a.id, a.email, a.first_name, a.application_no, a.cohort_id
  )
  select jsonb_build_object('id', x.id, 'email', x.email, 'first_name', x.first_name,
    'application_no', x.application_no, 'course', k.title, 'cohort', c.name)
  from claimed x join public.cohorts c on c.id = x.cohort_id join public.courses k on k.id = c.course_id;
$$;
revoke execute on function public.claim_application_confirmation(text) from public, anon, authenticated;
grant execute on function public.claim_application_confirmation(text) to service_role;
grant execute on function private.application_for_token(text) to service_role;
