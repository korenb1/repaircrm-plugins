"use client";
// Client half of the TurboSMS plugin: settings panel, timeline renderer and
// translations. Core merges these into its own UI.

import type { PluginClient } from "@/lib/plugins/sdk";
import TurbosmsSettings from "./settings";
import timeline from "./timeline";
import { messages } from "./messages";

const client: PluginClient = {
  key: "turbosms",
  settings: TurbosmsSettings,
  timeline: { sms: timeline },
  messages,
};

export default client;
