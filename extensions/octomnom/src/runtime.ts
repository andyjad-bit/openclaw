import { createPluginRuntimeStore } from "openclaw/plugin-sdk/runtime-store";
import type { PluginRuntime } from "./runtime-api.js";

const { setRuntime: setOctomnomRuntime, getRuntime: getOctomnomRuntime } =
  createPluginRuntimeStore<PluginRuntime>("Octomnom runtime not initialized");

export { getOctomnomRuntime, setOctomnomRuntime };
