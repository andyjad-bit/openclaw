import { createAccountListHelpers } from "openclaw/plugin-sdk/account-helpers";
import { DEFAULT_ACCOUNT_ID, normalizeAccountId } from "openclaw/plugin-sdk/account-id";
import { resolveMergedAccountConfig } from "openclaw/plugin-sdk/account-resolution";
import { normalizeOptionalString } from "openclaw/plugin-sdk/text-runtime";
import type { CoreConfig, OctomnomAccountConfig, ResolvedOctomnomAccount } from "./types.js";

const {
  listAccountIds: listOctomnomAccountIds,
  resolveDefaultAccountId: resolveDefaultOctomnomAccountId,
} = createAccountListHelpers("octomnom", { normalizeAccountId });

export { DEFAULT_ACCOUNT_ID, listOctomnomAccountIds, resolveDefaultOctomnomAccountId };

function resolveMergedOctomnomAccountConfig(
  cfg: CoreConfig,
  accountId: string,
): OctomnomAccountConfig {
  return resolveMergedAccountConfig<OctomnomAccountConfig>({
    channelConfig: cfg.channels?.octomnom as OctomnomAccountConfig | undefined,
    accounts: cfg.channels?.octomnom?.accounts,
    accountId,
    omitKeys: ["defaultAccount"],
    normalizeAccountId,
  });
}

function normalizeBaseUrl(raw?: string): string {
  return raw?.trim().replace(/\/+$/u, "") ?? "";
}

export function resolveOctomnomAccount(params: {
  cfg: CoreConfig;
  accountId?: string | null;
}): ResolvedOctomnomAccount {
  const accountId = normalizeAccountId(params.accountId);
  const merged = resolveMergedOctomnomAccountConfig(params.cfg, accountId);
  const baseEnabled = params.cfg.channels?.octomnom?.enabled !== false;
  const enabled = baseEnabled && merged.enabled !== false;
  const baseUrl = normalizeBaseUrl(merged.baseUrl);
  const bearerToken = normalizeOptionalString(merged.bearerToken);

  return {
    accountId,
    enabled,
    configured: Boolean(baseUrl),
    name: normalizeOptionalString(merged.name),
    baseUrl,
    bearerToken,
    config: merged,
  };
}
