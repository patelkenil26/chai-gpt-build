import { tool } from "ai";
import { z } from "zod";

/**
 * Tool: generates 1 to 10 cryptographically random UUID v4 values.
 */
export const generateUuidTool = tool({
  description:
    "Generate one or more cryptographically random UUID v4 identifiers.",
  inputSchema: z.object({
    count: z
      .number()
      .int()
      .min(1)
      .max(10)
      .default(1)
      .describe("Number of UUIDs to generate (between 1 and 10)."),
  }),
  execute: async ({ count }) => {
    const uuids = Array.from({ length: count }, () => crypto.randomUUID());
    return {
      count: uuids.length,
      uuids,
    };
  },
});
