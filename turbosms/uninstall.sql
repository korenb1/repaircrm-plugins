-- ============================================================
-- Removes every object the TurboSMS plugin owns.
--
-- Destructive: delivery history and message templates are lost. Ticket
-- timeline rows of kind 'sms' are intentionally left alone -- they are part
-- of the ticket's history, not of the plugin's schema.
-- ============================================================

drop table if exists sms_messages;
drop table if exists status_sms_templates;
drop table if exists sms_templates;

delete from plugins where key = 'turbosms';
