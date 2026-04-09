import { defineBundledChannelEntry } from "openclaw/plugin-sdk/channel-entry-contract";
import type { OpenClawPluginApi } from "openclaw/plugin-sdk/channel-entry-contract";
import { createOctomnomBackendRequestHandler } from "./src/http.js";

const BACKEND_REQUESTED_ROUTE = "/plugins/octomnom/backend-requested";

function registerOctomnomBackendRequestRoute(api: OpenClawPluginApi): void {
  api.registerHttpRoute({
    path: BACKEND_REQUESTED_ROUTE,
    auth: "gateway",
    match: "exact",
    replaceExisting: true,
    handler: createOctomnomBackendRequestHandler({
      cfg: api.config,
    }),
  });
  api.logger.info?.(`[octomnom] registered backend.requested route ${BACKEND_REQUESTED_ROUTE}`);
}

export default defineBundledChannelEntry({
  id: "octomnom",
  name: "Octomnom",
  description: "Octomnom backend-lane channel plugin",
  importMetaUrl: import.meta.url,
  plugin: {
    specifier: "./api.js",
    exportName: "octomnomPlugin",
  },
  runtime: {
    specifier: "./runtime-api.js",
    exportName: "setOctomnomRuntime",
  },
  registerFull: registerOctomnomBackendRequestRoute,
});
