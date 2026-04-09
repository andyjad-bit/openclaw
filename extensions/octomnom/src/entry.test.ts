import type { OpenClawPluginApi } from "openclaw/plugin-sdk/channel-entry-contract";
import { describe, expect, it, vi } from "vitest";
import octomnomEntry from "../index.js";

describe("octomnom bundled entry", () => {
  it("registers backend.requested ingress as a gateway-auth route", () => {
    const routes: Array<{ path: string; auth: string }> = [];
    octomnomEntry.register({
      registrationMode: "full",
      config: {},
      runtime: {},
      logger: { info: vi.fn() },
      registerChannel: vi.fn(),
      registerHttpRoute: (route) => {
        routes.push({ path: route.path, auth: route.auth });
      },
    } as unknown as OpenClawPluginApi);

    expect(routes).toEqual([
      {
        path: "/plugins/octomnom/backend-requested",
        auth: "gateway",
      },
    ]);
  });
});
