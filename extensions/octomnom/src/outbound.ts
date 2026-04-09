import { resolveOctomnomAccount } from "./accounts.js";
import { postOctomnomBackendMessage } from "./client.js";
import { formatOctomnomTarget } from "./target.js";
import type { CoreConfig } from "./types.js";

export async function sendOctomnomChannelText(params: {
  cfg: CoreConfig;
  accountId?: string | null;
  to: string;
  text: string;
}) {
  const account = resolveOctomnomAccount({ cfg: params.cfg, accountId: params.accountId });
  if (!account.baseUrl) {
    throw new Error(
      `Octomnom baseUrl missing for account "${account.accountId}" (set channels.octomnom.baseUrl).`,
    );
  }

  const sessionId = formatOctomnomTarget(params.to);
  const result = await postOctomnomBackendMessage({
    baseUrl: account.baseUrl,
    bearerToken: account.bearerToken,
    sessionId,
    text: params.text,
  });

  return {
    to: sessionId,
    messageId: result.messageId,
    chatId: sessionId,
    meta: {
      sessionId: result.sessionId,
      delivery: result.delivery,
      enqueuedChars: result.enqueuedChars,
    },
  };
}
