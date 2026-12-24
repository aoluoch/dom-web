-- Private application links: 90 days after applying, 14 days once admissions
-- ask for a response. A new link replaces the older ones, so an old email
-- cannot be used to accept an offer. Same signature, so existing grants stay.
create or replace function private.new_application_link(app uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare
  token text := encode(extensions.gen_random_bytes(32), 'hex');
  valid interval := case when (select a.status from public.applications a where a.id = app) = 'new'
    then interval '90 days' else interval '14 days' end;
begin
  delete from private.application_links l where l.application_id = app;
  insert into private.application_links (token_hash, application_id, expires_at)
  values (encode(sha256(convert_to(token, 'UTF8')), 'hex'), app, now() + valid);
  return token;
end $$;
alter table private.application_links alter column expires_at set default now() + interval '14 days';
