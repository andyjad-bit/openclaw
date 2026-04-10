import { resolveOctomnomAccount } from "./accounts.js";
import { postOctomnomBackendMessage } from "./client.js";
import { formatOctomnomTarget, resolveOctomnomReplyTarget } from "./target.js";
import type { CoreConfig } from "./types.js";

type OctomnomReplyTarget = {
  baseUrl: string;
  bearerToken?: string;
};

export async function sendOctomnomChannelText(params: {
  cfg: CoreConfig;
  accountId?: string | null;
  to: string;
  text: string;
  replyTarget?: OctomnomReplyTarget;
}) {
  const account = resolveOctomnomAccount({ cfg: params.cfg, accountId: params.accountId });
  const replyTarget = params.replyTarget ?? resolveOctomnomReplyTarget(params.to);
  const baseUrl = replyTarget?.baseUrl ?? account.baseUrl;
  const bearerToken = replyTarget?.bearerToken ?? account.bearerToken;
  if (!baseUrl) {
    throw new Error(
      `Octomnom baseUrl missing for account "${account.accountId}" (set channels.octomnom.baseUrl).`,
    );
  }

  const sessionId = formatOctomnomTarget(params.to);
  const result = await postOctomnomBackendMessage({
    baseUrl,
    bearerToken,
    sessionId,
    text: params.text,
  });

  return {
    to: params.to,
    messageId: result.messageId,
    chatId: sessionId,
    meta: {
      sessionId: result.sessionId,
      delivery: result.delivery,
      enqueuedChars: result.enqueuedChars,
    },
  };
}
