import SmsIcon from "@mui/icons-material/SmsOutlined";
import { fmt as interpolate } from "@/lib/i18n";
import type { TimelineRenderer } from "@/lib/plugins/sdk";

// Renders ticket_events rows of kind "sms". Core picks this up from the
// plugin's client registration.
const timeline: TimelineRenderer = {
  icon: SmsIcon,
  color: "#00897b",
  refreshAction: "status",
  text({ meta, messages }) {
    const M = (messages.timeline ?? {}) as Record<string, string>;
    const phone = String(meta.phone ?? "");
    switch (meta.status) {
      case "delivered":
        return interpolate(M.delivered ?? "", { phone });
      case "undelivered":
        return interpolate(M.undelivered ?? "", { phone });
      case "failed":
        return interpolate(M.failed ?? "", { phone });
      default:
        return interpolate(M.sent ?? "", { phone });
    }
  },
};

export default timeline;
