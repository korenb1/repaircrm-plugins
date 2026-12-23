-- ============================================================
-- Only roles that see Settings -> Plugins may change SMS templates and the
-- status mapping; the settings panel writes both tables from the browser.
-- Everyone signed in still reads them.
--
-- The role check is inlined, not the core has_full_access() function, so
-- this applies on app versions that predate it.
-- ============================================================

do $$
declare
  tbl text;
  allowed constant text :=
    '(exists (select 1 from profiles where id = (select auth.uid()) and role in (''admin'', ''manager'')))';
begin
  foreach tbl in array array['sms_templates', 'status_sms_templates']
  loop
    execute format('drop policy if exists %I on %I', tbl || '_authenticated_all', tbl);
    execute format('drop policy if exists %I on %I', tbl || '_authenticated_read', tbl);
    execute format('drop policy if exists %I on %I', tbl || '_full_access_write', tbl);
    execute format(
      'create policy %I on %I for select to authenticated using (true)',
      tbl || '_authenticated_read', tbl
    );
    execute format(
      'create policy %I on %I for all to authenticated using %s with check %s',
      tbl || '_full_access_write', tbl, allowed, allowed
    );
  end loop;
end $$;
