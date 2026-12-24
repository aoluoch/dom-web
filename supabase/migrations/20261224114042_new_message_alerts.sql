-- Email administrators when a website message or course application arrives.
create extension if not exists pg_net with schema extensions;

alter table public.form_submissions add column alerted_at timestamptz;
alter table public.applications add column alerted_at timestamptz;

-- Each record can be claimed once, and at most 30 alerts go out per hour, so a
-- flood of submissions cannot use up the email allowance. Messages are always saved.
create function public.claim_alert(source text, record uuid) returns jsonb
language plpgsql set search_path = '' as $$
declare
  item jsonb;
  admins jsonb;
begin
  select jsonb_agg(p.email) into admins from public.profiles p where p.role = 'admin' and p.status = 'active';
  if admins is null or (
    (select count(*) from public.form_submissions f where f.alerted_at > now() - interval '1 hour')
    + (select count(*) from public.applications a where a.alerted_at > now() - interval '1 hour')) >= 30 then
    return null;
  end if;
  if source = 'form_submissions' then
    update public.form_submissions f set alerted_at = now() where f.id = record and f.alerted_at is null
      returning jsonb_build_object('kind', f.form_type, 'name', f.full_name, 'subject', f.subject) into item;
  elsif source = 'applications' then
    update public.applications a set alerted_at = now() where a.id = record and a.alerted_at is null
      returning jsonb_build_object('kind', 'application', 'name', a.first_name || ' ' || a.last_name, 'subject', a.application_no) into item;
  end if;
  return item || jsonb_build_object('admins', admins);
end $$;
revoke execute on function public.claim_alert(text, uuid) from public, anon, authenticated;
grant execute on function public.claim_alert(text, uuid) to service_role;

-- Queued by pg_net after commit. A problem here must never lose the message itself.
create function private.send_alert() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform net.http_post(
    url := 'https://romqeljmwfytsyxrreob.supabase.co/functions/v1/alert',
    body := jsonb_build_object('source', tg_table_name, 'id', new.id),
    headers := '{"Content-Type": "application/json"}'::jsonb,
    timeout_milliseconds := 15000);
  return null;
exception when others then
  raise warning 'alert not queued: %', sqlerrm;
  return null;
end $$;
revoke execute on function private.send_alert() from public, anon, authenticated;
create trigger form_submission_alert after insert on public.form_submissions for each row execute function private.send_alert();
create trigger application_alert after insert on public.applications for each row execute function private.send_alert();
