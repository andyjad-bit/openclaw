import { z } from "openclaw/plugin-sdk/zod";

const jsonValueSchema: z.ZodType<unknown> = z.lazy(() =>
  z.union([
    z.null(),
    z.boolean(),
    z.number(),
    z.string(),
    z.array(jsonValueSchema),
    z.record(z.string(), jsonValueSchema),
  ]),
);

export const OctomnomBackendRequestedEventSchema = z
  .object({
    type: z.literal("backend.requested"),
    version: z.literal(1),
    session_id: z.string().trim().min(1),
    turn_id: z.string().trim().min(1),
    request: z.string().trim().min(1),
    user_transcript: z.string().optional().default(""),
    reply_target: z
      .object({
        base_url: z.string().trim().min(1),
        bearer_token: z.string().trim().min(1).optional(),
      })
      .strict()
      .optional(),
    context: z
      .object({
        spawn_transcript: z.string().optional().default(""),
        backend_conversation: z.array(jsonValueSchema).optional().default([]),
      })
      .strict()
      .optional()
      .default({}),
  })
  .strict();

export type OctomnomBackendRequestedEvent = z.infer<typeof OctomnomBackendRequestedEventSchema>;

function optionalSection(label: string, value: string | undefined): string[] {
  const trimmed = value?.trim();
  return trimmed ? [`${label}:\n${trimmed}`] : [];
}

export function formatBackendRequestedPrompt(event: OctomnomBackendRequestedEvent): string {
  const backendConversation =
    event.context.backend_conversation.length > 0
      ? JSON.stringify(event.context.backend_conversation, null, 2)
      : "";

  return [
    "Octomnom requested backend-lane help for a live realtime audio/video session.",
    "Respond with concise backend context to inject into that live session. Do not treat this as a separate direct user chat.",
    `Session id: ${event.session_id}`,
    `Turn id: ${event.turn_id}`,
    `Backend request:\n${event.request.trim()}`,
    ...optionalSection("Latest user transcript", event.user_transcript),
    ...optionalSection("Spawn transcript", event.context.spawn_transcript),
    ...optionalSection("Backend conversation so far", backendConversation),
  ].join("\n\n");
}
