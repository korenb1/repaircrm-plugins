-- ============================================================
-- The delivery log is written only by the server through the service role
-- (which bypasses RLS), so no signed-in user may change it. Everyone signed
-- in still reads it.
-- ============================================================

drop policy if exists sms_messages_authenticated_all on sms_messages;
drop policy if exists sms_messages_authenticated_read on sms_messages;
create policy sms_messages_authenticated_read on sms_messages
  for select to authenticated using (true);
