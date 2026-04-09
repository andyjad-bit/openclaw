export type OctomnomAccountConfig = {
  name?: string;
  enabled?: boolean;
  baseUrl?: string;
  bearerToken?: string;
  defaultTo?: string;
};

export type OctomnomConfig = OctomnomAccountConfig & {
  accounts?: Record<string, Partial<OctomnomAccountConfig>>;
  defaultAccount?: string;
};

export type CoreConfig = {
  channels?: {
    octomnom?: OctomnomConfig;
  };
  session?: {
    store?: string;
  };
};

export type ResolvedOctomnomAccount = {
  accountId: string;
  enabled: boolean;
  configured: boolean;
  name?: string;
  baseUrl: string;
  bearerToken?: string;
  config: OctomnomAccountConfig;
};

export type OctomnomBackendMessageResult = {
  ok: boolean;
  sessionId: string;
  enqueuedChars?: number;
  delivery?: string;
  messageId: string;
};
