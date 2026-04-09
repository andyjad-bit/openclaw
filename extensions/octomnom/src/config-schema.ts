import { buildChannelConfigSchema } from "openclaw/plugin-sdk/channel-config-schema";
import { z } from "openclaw/plugin-sdk/zod";

export const OctomnomAccountConfigSchema = z
  .object({
    name: z.string().optional(),
    enabled: z.boolean().optional(),
    baseUrl: z.string().url().optional(),
    bearerToken: z.string().optional(),
    defaultTo: z.string().optional(),
  })
  .strict();

export const OctomnomConfigSchema = OctomnomAccountConfigSchema.extend({
  accounts: z.record(z.string(), OctomnomAccountConfigSchema.partial()).optional(),
  defaultAccount: z.string().optional(),
}).strict();

export const octomnomPluginConfigSchema = buildChannelConfigSchema(OctomnomConfigSchema);
