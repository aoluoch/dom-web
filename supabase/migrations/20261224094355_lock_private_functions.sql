-- New functions are executable by PUBLIC unless revoked after creation, so revoke
-- everything in private and grant back only what the API roles need.
revoke execute on all functions in schema private from public, anon, authenticated;

grant execute on function private.has_role(text), private.is_admin(), private.teaches(uuid),
  private.is_enrolled(uuid), private.can_view_course(uuid), private.teaches_student(uuid),
  private.can_manage_file(text), private.can_read_file(text) to authenticated, service_role;
grant execute on function private.submit_application(jsonb), private.get_application(text),
  private.respond_to_application(text, text, text) to anon, authenticated;
grant execute on function private.review_application(uuid, text, text), private.approve_graduation(uuid) to authenticated;

-- Same default for anything added later.
alter default privileges revoke execute on functions from public;

alter sequence private.application_number_seq restart with 1;
