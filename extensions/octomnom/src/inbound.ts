import type { OpenClawConfig } from "openclaw/plugin-sdk/config-runtime";
import { dispatchInboundReplyWithBase } from "openclaw/plugin-sdk/inbound-reply-dispatch";
import { resolveOctomnomAccount } from "./accounts.js";
import { formatBackendRequestedPrompt, type OctomnomBackendRequestedEvent } from "./events.js";
import { getOctomnomRuntime } from "./runtime.js";
import { sendOctomnomChannelText } from "./outbound.js";
import { encodeOctomnomReplyTarget } from "./target.js";
import type { CoreConfig } from "./types.js";

const CHANNEL_ID = "octomnom" as const;
const CHANNEL_LABEL = "Octomnom";

export async function handleOctomnomBackendRequested(params: {
  cfg: CoreConfig;
  accountId?: string | null;
  event: OctomnomBackendRequestedEvent;
}) {
  const runtime = getOctomnomRuntime();
  const account = resolveOctomnomAccount({ cfg: params.cfg, accountId: params.accountId });
  const event = params.event;
  const sessionId = event.session_id;
  const timestamp = Date.now();
  const outboundTarget = event.reply_target
    ? encodeOctomnomReplyTarget({
        sessionId,
        baseUrl: event.reply_target.base_url,
        bearerToken: event.reply_target.bearer_token,
      })
    : sessionId;

  const route = runtime.channel.routing.resolveAgentRoute({
    cfg: params.cfg as OpenClawConfig,
    channel: CHANNEL_ID,
    accountId: account.accountId,
    peer: {
      kind: "direct",
      id: sessionId,
    },
  });
  const storePath = runtime.channel.session.resolveStorePath(params.cfg.session?.store, {
    agentId: route.agentId,
  });
  const previousTimestamp = runtime.channel.session.readSessionUpdatedAt({
    storePath,
    sessionKey: route.sessionKey,
  });
  const bodyForAgent = formatBackendRequestedPrompt(event);
  const body = runtime.channel.reply.formatAgentEnvelope({
    channel: CHANNEL_LABEL,
    from: "Octomnom realtime session",
    timestamp,
    previousTimestamp,
    envelope: runtime.channel.reply.resolveEnvelopeFormatOptions(params.cfg as OpenClawConfig),
    body: bodyForAgent,
  });

  const ctxPayload = runtime.channel.reply.finalizeInboundContext({
    Body: body,
    BodyForAgent: bodyForAgent,
    RawBody: JSON.stringify(event),
    CommandBody: bodyForAgent,
    From: `octomnom:session:${sessionId}`,
    To: `octomnom:${account.accountId}`,
    SessionKey: route.sessionKey,
    AccountId: route.accountId ?? account.accountId,
    ChatType: "direct",
    ConversationLabel: `Octomnom session ${sessionId}`,
    SenderName: "Octomnom",
    SenderId: sessionId,
    Provider: CHANNEL_ID,
    Surface: CHANNEL_ID,
    MessageSid: event.turn_id,
    MessageSidFull: event.turn_id,
    Timestamp: timestamp,
    OriginatingChannel: CHANNEL_ID,
    OriginatingTo: outboundTarget,
    CommandAuthorized: true,
  });

  await dispatchInboundReplyWithBase({
    cfg: params.cfg as OpenClawConfig,
    channel: CHANNEL_ID,
    accountId: account.accountId,
    route,
    storePath,
    ctxPayload,
    core: runtime,
    deliver: async (payload) => {
      const text =
        payload && typeof payload === "object" && "text" in payload
          ? String((payload as { text?: string }).text ?? "")
          : "";
      if (!text.trim()) {
        return;
      }
      await sendOctomnomChannelText({
        cfg: params.cfg,
        accountId: account.accountId,
        to: outboundTarget,
        text,
      });
    },
    onRecordError: (error) => {
      throw error instanceof Error
        ? error
        : new Error(`octomnom session record failed: ${String(error)}`);
    },
    onDispatchError: (error) => {
      throw error instanceof Error ? error : new Error(`octomnom dispatch failed: ${String(error)}`);
    },
  });
}
