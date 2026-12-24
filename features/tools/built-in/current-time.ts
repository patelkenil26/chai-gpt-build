import { tool } from "ai";
import { z } from "zod";

/**
 * Tool: returns the current date, time, and weekday for an IANA timezone.
 */
export const getCurrentTimeTool = tool({
  description:
    "Get the current live date, time, and day of week for a given IANA timezone (e.g. 'Asia/Kolkata', 'America/New_York', 'UTC'). Always call this when the user asks for the current time, date, or today's day.",
  inputSchema: z.object({
    timeZone: z
      .string()
      .default("UTC")
      .describe("IANA timezone identifier, e.g. 'Asia/Kolkata' or 'UTC'."),
  }),
  execute: async ({ timeZone }) => {
    const now = new Date();
    let resolvedZone = timeZone.trim() || "UTC";

    try {
      new Intl.DateTimeFormat("en-US", { timeZone: resolvedZone });
    } catch {
      resolvedZone = "UTC";
    }

    const formatted = new Intl.DateTimeFormat("en-US", {
      timeZone: resolvedZone,
      dateStyle: "full",
      timeStyle: "long",
    }).format(now);

    return {
      timeZone: resolvedZone,
      iso: now.toISOString(),
      formatted,
    };
  },
});
