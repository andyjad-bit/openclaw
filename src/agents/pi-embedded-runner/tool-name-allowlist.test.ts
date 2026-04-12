import { describe, expect, it } from "vitest";
import { collectAdvertisedToolNames, collectAllowedToolNames } from "./tool-name-allowlist.js";

describe("tool-name-allowlist", () => {
  const nativeTools = [
    {
      name: "read",
      label: "read",
      description: "Read files",
      parameters: { type: "object" },
      execute: async () =>
        ({
          content: [],
          details: {},
        }) as never,
    },
  ] as unknown as Parameters<typeof collectAdvertisedToolNames>[0]["tools"];

  const clientTools = [
    {
      type: "function" as const,
      function: {
        name: "get_weather",
        description: "Fetch weather",
        parameters: { type: "object" },
      },
    },
  ];

  it("advertises both native and hosted client tools without duplicates", () => {
    expect(
      collectAdvertisedToolNames({
        tools: [...nativeTools, nativeTools[0]],
        clientTools: [...clientTools, clientTools[0]],
      }),
    ).toEqual(["read", "get_weather"]);
  });

  it("includes hosted client tools in the allowed tool name set", () => {
    expect(
      collectAllowedToolNames({
        tools: [...nativeTools],
        clientTools,
      }),
    ).toEqual(new Set(["read", "get_weather"]));
  });
});
