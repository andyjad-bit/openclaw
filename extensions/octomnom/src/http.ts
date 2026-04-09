import type { IncomingMessage, ServerResponse } from "node:http";
import { readJsonWebhookBodyOrReject } from "./runtime-api.js";
import { OctomnomBackendRequestedEventSchema } from "./events.js";
import { handleOctomnomBackendRequested } from "./inbound.js";
import type { CoreConfig } from "./types.js";

function sendJson(res: ServerResponse, statusCode: number, payload: Record<string, unknown>): void {
  res.statusCode = statusCode;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(payload));
}

export function createOctomnomBackendRequestHandler(params: {
  cfg: CoreConfig;
  accountId?: string | null;
}) {
  return async (req: IncomingMessage, res: ServerResponse): Promise<boolean> => {
    if (req.method !== "POST") {
      res.statusCode = 405;
      res.setHeader("Allow", "POST");
      res.end("method not allowed");
      return true;
    }

    const body = await readJsonWebhookBodyOrReject({
      req,
      res,
      maxBytes: 256 * 1024,
      invalidJsonMessage: "invalid backend.requested JSON",
    });
    if (!body.ok) {
      return true;
    }

    const parsed = OctomnomBackendRequestedEventSchema.safeParse(body.value);
    if (!parsed.success) {
      sendJson(res, 400, {
        ok: false,
        error: "invalid backend.requested event",
        issues: parsed.error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      });
      return true;
    }

    await handleOctomnomBackendRequested({
      cfg: params.cfg,
      accountId: params.accountId,
      event: parsed.data,
    });

    sendJson(res, 202, {
      ok: true,
      accepted: true,
      session_id: parsed.data.session_id,
      turn_id: parsed.data.turn_id,
    });
    return true;
  };
}
