// TurboSMS-specific data shapes. Core no longer knows these types: the plugin
// owns its config, templates and delivery log.

export interface TurboSmsConfig {
  sender: string;
  api_key: string;
  /** Show the account-balance card on the Tickets page. */
  show_balance?: boolean;
}

export interface TurboSmsPlugin {
  key: string;
  enabled: boolean;
  config: Partial<TurboSmsConfig>;
  version?: string | null;
  updated_at?: string;
}

export interface SmsTemplate {
  id: number;
  name: string;
  message: string;
  created_at: string;
  updated_at: string;
}

/** At most one template per ticket status. */
export interface StatusSmsTemplate {
  status_key: string;
  template_id: number;
  created_at: string;
}

export type SmsMessageStatus =
  | "pending"
  | "sent"
  | "delivered"
  | "undelivered"
  | "failed";

export interface SmsMessage {
  id: number;
  ticket_id: number | null;
  contact_id: number | null;
  template_id: number | null;
  phone: string;
  body: string;
  provider_message_id: string | null;
  status: SmsMessageStatus;
  provider_status: string | null;
  error: string | null;
  event_id: number | null;
  created_at: string;
  updated_at: string;
}
