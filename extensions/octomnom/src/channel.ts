import {
  buildChannelOutboundSessionRoute,
  createChatChannelPlugin,
} from "openclaw/plugin-sdk/channel-core";
import {
  DEFAULT_ACCOUNT_ID,
  listOctomnomAccountIds,
  resolveDefaultOctomnomAccountId,
  resolveOctomnomAccount,
} from "./accounts.js";
import { octomnomPluginConfigSchema } from "./config-schema.js";
import { sendOctomnomChannelText } from "./outbound.js";
import { octomnomStatus } from "./status.js";
import {
  formatOctomnomTarget,
  looksLikeOctomnomTargetId,
  normalizeOctomnomSessionTarget,
} from "./target.js";
import type { ChannelPlugin } from "./runtime-api.js";
import type { CoreConfig, ResolvedOctomnomAccount } from "./types.js";

const CHANNEL_ID = "octomnom" as const;

export const octomnomPlugin: ChannelPlugin<ResolvedOctomnomAccount> = createChatChannelPlugin({
  base: {
    id: CHANNEL_ID,
    meta: {
      id: CHANNEL_ID,
      label: "Octomnom",
      selectionLabel: "Octomnom backend lane",
      detailLabel: "Octomnom backend lane",
      docsPath: "/channels/octomnom",
      docsLabel: "octomnom",
      blurb: "Backend-lane participant for live Octomnom realtime sessions.",
      order: 120,
      systemImage: "webhook",
      markdownCapable: true,
    },
    capabilities: {
      chatTypes: ["direct"],
    },
    reload: { configPrefixes: ["channels.octomnom"] },
    configSchema: octomnomPluginConfigSchema,
    config: {
      listAccountIds: (cfg) => listOctomnomAccountIds(cfg as CoreConfig),
      resolveAccount: (cfg, accountId) =>
        resolveOctomnomAccount({ cfg: cfg as CoreConfig, accountId }),
      defaultAccountId: (cfg) => resolveDefaultOctomnomAccountId(cfg as CoreConfig),
      isConfigured: (account) => account.configured,
      resolveDefaultTo: ({ cfg, accountId }) =>
        resolveOctomnomAccount({ cfg: cfg as CoreConfig, accountId }).config.defaultTo,
    },
    messaging: {
      normalizeTarget: (raw) => normalizeOctomnomSessionTarget(raw),
      parseExplicitTarget: ({ raw }) => ({
        to: formatOctomnomTarget(raw),
        chatType: "direct",
      }),
      inferTargetChatType: () => "direct",
      targetResolver: {
        looksLikeId: looksLikeOctomnomTargetId,
        hint: "<octomnom_session_id|session:octomnom_session_id>",
      },
      resolveOutboundSessionRoute: ({ cfg, agentId, accountId, target }) => {
        const sessionId = formatOctomnomTarget(target);
        const resolvedAccountId = accountId ?? DEFAULT_ACCOUNT_ID;
        return buildChannelOutboundSessionRoute({
          cfg,
          agentId,
          channel: CHANNEL_ID,
          accountId,
          peer: {
            kind: "direct",
            id: sessionId,
          },
          chatType: "direct",
          from: `octomnom:${resolvedAccountId}`,
          to: sessionId,
        });
      },
    },
    status: octomnomStatus,
  },
  outbound: {
    base: {
      deliveryMode: "direct",
    },
    attachedResults: {
      channel: CHANNEL_ID,
      sendText: async ({ cfg, to, text, accountId }) =>
        await sendOctomnomChannelText({
          cfg: cfg as CoreConfig,
          accountId,
          to,
          text,
        }),
    },
  },
});
