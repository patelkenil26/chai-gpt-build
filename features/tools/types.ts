export type ToolMeta = {
  label: string;
  runningLabel: string;
  completedLabel: string;
  description: string;
};

/** Display metadata for registered AI tools. */
export const TOOL_META: Record<string, ToolMeta> = {
  getCurrentTime: {
    label: "Current Time",
    runningLabel: "Checking current time…",
    completedLabel: "Checked current time",
    description: "Gets live date and time for a timezone",
  },
  calculate: {
    label: "Calculator",
    runningLabel: "Calculating…",
    completedLabel: "Calculated expression",
    description: "Evaluates mathematical expressions accurately",
  },
  generateUuid: {
    label: "UUID Generator",
    runningLabel: "Generating UUIDs…",
    completedLabel: "Generated UUIDs",
    description: "Creates random UUID v4 identifiers",
  },
};

/** Returns human-friendly UI labels for any tool name (with a clean fallback). */
export function getToolMeta(toolName: string): ToolMeta {
  if (TOOL_META[toolName]) {
    return TOOL_META[toolName];
  }

  return {
    label: toolName,
    runningLabel: `Running ${toolName}…`,
    completedLabel: `Ran ${toolName}`,
    description: "Executed assistant tool",
  };
}
