import { calculateTool } from "./built-in/calculator";
import { getCurrentTimeTool } from "./built-in/current-time";
import { generateUuidTool } from "./built-in/uuid-generator";

/**
 * Central registry of server-side AI tools exposed to `streamText`.
 * Future tools (e.g. `webSearch`, `scrapeUrl`) plug in here.
 */
export const chatTools = {
  getCurrentTime: getCurrentTimeTool,
  calculate: calculateTool,
  generateUuid: generateUuidTool,
};
