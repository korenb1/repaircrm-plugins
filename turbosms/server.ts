// Server half of the TurboSMS plugin. Imported only by the server registry,
// so the API key never reaches a client bundle.

import type { PluginServer } from "@/lib/plugins/sdk";
import {
  TURBOSMS_PLUGIN_KEY,
  getTurboSmsBalance,
  loadTurboSmsPlugin,
  notifyTicketStatus,
  refreshSmsStatuses,
  sendTemplateToTicket,
} from "./service";

const server: PluginServer = {
  key: TURBOSMS_PLUGIN_KEY,
  name: "TurboSMS",
  version: "1.0.0",

  // Everything the settings panel renders. Queried here rather than in the
  // core settings page so core holds no TurboSMS knowledge.
  async loadSettings(admin) {
    const plugin = await loadTurboSmsPlugin(admin);
    const [{ data: templates }, { data: mappings }, { data: statuses }] =
      await Promise.all([
        admin.from("sms_templates").select("*").order("name"),
        admin.from("status_sms_templates").select("*"),
        admin.from("ticket_statuses").select("*").order("sort_order"),
      ]);
    return {
      plugin: plugin
        ? { enabled: plugin.enabled, config: plugin.config }
        : null,
      templates: templates ?? [],
      mappings: mappings ?? [],
      statuses: statuses ?? [],
    };
  },

  // Config contains the provider API key: the caller has already checked that
  // the signed-in user is an admin before handing us the admin client.
  async saveSettings(admin, formData) {
    const sender = String(formData.get("sender") ?? "").trim();
    const apiKey = String(formData.get("apiKey") ?? "").trim();
    // The on/off switch lives on the plugin card in core settings; keep the
    // stored value unless the form still submits the field.
    const enabledField = formData.get("enabled");
    const showBalance = String(formData.get("showBalance") ?? "") === "on";
    if (!sender || !apiKey) return { error: "required" };

    let enabled = false;
    if (enabledField === null) {
      const { data: current } = await admin
        .from("plugins")
        .select("enabled")
        .eq("key", TURBOSMS_PLUGIN_KEY)
        .maybeSingle();
      enabled = Boolean(current?.enabled);
    } else {
      enabled = String(enabledField) === "on";
    }

    const { error } = await admin.from("plugins").upsert(
      {
        key: TURBOSMS_PLUGIN_KEY,
        enabled,
        config: { sender, api_key: apiKey, show_balance: showBalance },
      },
      { onConflict: "key" },
    );
    return { error: error?.message ?? null };
  },

  // Balance card on the Tickets page, shown only when the plugin is enabled
  // and the admin opted in.
  async workflowCards(admin) {
    const sms = await getTurboSmsBalance(admin);
    if (!sms.enabled || !sms.showBalance || sms.balance == null) return [];
    return [
      {
        key: `${TURBOSMS_PLUGIN_KEY}.balance`,
        label: "TurboSMS",
        value: sms.balance,
        icon: "sms" as const,
      },
    ];
  },

  async onTicketStatusChanged(admin, { ticketId, status }) {
    await notifyTicketStatus(admin, ticketId, status);
  },

  api: {
    // GET /api/plugins/turbosms/balance
    async balance({ admin }) {
      return getTurboSmsBalance(admin);
    },

    // POST /api/plugins/turbosms/send { ticketId, templateId }
    async send({ admin, body }) {
      const ticketId = Number(body?.ticketId);
      const templateId = Number(body?.templateId);
      if (!Number.isFinite(ticketId) || !Number.isFinite(templateId)) {
        throw new Error("invalid_request");
      }
      const { data: template } = await admin
        .from("sms_templates")
        .select("id, name, message")
        .eq("id", templateId)
        .maybeSingle();
      if (!template) throw new Error("template_not_found");
      return sendTemplateToTicket(admin, ticketId, template);
    },

    // POST /api/plugins/turbosms/status { ticketId } | { messageIds }
    async status({ admin, body }) {
      const ticketId = body?.ticketId != null ? Number(body.ticketId) : undefined;
      const messageIds = Array.isArray(body?.messageIds)
        ? body.messageIds.map(Number).filter(Number.isFinite)
        : undefined;
      if (ticketId == null && !messageIds?.length) {
        throw new Error("invalid_request");
      }
      return refreshSmsStatuses(admin, { ticketId, messageIds });
    },
  },
};

export default server;
