---
summary: "Use OpenClaw as the backend-lane brain for a live Octomnom realtime session"
read_when:
  - You are connecting OpenClaw to an existing Octomnom session
  - You need to smoke test Octomnom backend_message injection
title: "Octomnom"
---

# Octomnom backend lane

The bundled `octomnom` channel makes OpenClaw a backend participant for an
already-running Octomnom realtime session.

Octomnom still owns `/ws`, `/tc`, audio/video, playback, and the realtime model
loop. OpenClaw only receives typed backend requests and posts text back to
Octomnom's backend lane.

## Config

```json
{
  "channels": {
    "octomnom": {
      "baseUrl": "http://127.0.0.1:8011",
      "defaultTo": "<OCTOMNOM_SESSION_ID>"
    }
  }
}
```

Supported account keys:

- `baseUrl`: Octomnom or Octomnom local-proxy HTTP origin
- `bearerToken`: optional bearer token for Octomnom HTTP calls
- `defaultTo`: optional Octomnom `session_id`

## Send to a live session

Use the normal OpenClaw message/send path with channel `octomnom` and target
`<OCTOMNOM_SESSION_ID>` or `session:<OCTOMNOM_SESSION_ID>`.

The channel posts:

```http
POST /api/v0/sessions/{session_id}/backend_messages
Content-Type: application/json

{"text":"..."}
```

## Receive backend requests

The bundled extension registers:

```text
POST /plugins/octomnom/backend-requested
```

Send a typed event:

```bash
curl -sS -X POST "http://127.0.0.1:3000/plugins/octomnom/backend-requested" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $OPENCLAW_GATEWAY_TOKEN" \
  -d '{
    "type":"backend.requested",
    "version":1,
    "session_id":"<OCTOMNOM_SESSION_ID>",
    "turn_id":"turn-smoke-1",
    "request":"help the realtime agent answer",
    "user_transcript":"What should I do next?",
    "context":{"spawn_transcript":"","backend_conversation":[]}
  }'
```

OpenClaw routes the event as an inbound `octomnom` turn for that `session_id`.
Assistant output is injected back through Octomnom's `backend_messages`
endpoint.
