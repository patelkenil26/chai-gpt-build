"use client";

import * as React from "react";
import { getToolName, type DynamicToolUIPart, type ToolUIPart, type UITools } from "ai";
import {
  AlertCircleIcon,
  CheckCircle2Icon,
  ChevronDownIcon,
  WrenchIcon,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Spinner } from "@/components/ui/spinner";
import { getToolMeta } from "@/features/tools/types";
import { cn } from "@/lib/utils";

type AnyToolPart = ToolUIPart<UITools> | DynamicToolUIPart;

/** Formats JSON input/output cleanly for inspection inside the collapsible drawer. */
function formatPayload(value: unknown): string {
  if (value === undefined) return "";
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

/**
 * Collapsible execution card showing a tool's name, live status, input, and output.
 */
export function ToolCallCard({ part }: { part: AnyToolPart }) {
  const [open, setOpen] = React.useState(false);
  const toolName = getToolName(part);
  const meta = getToolMeta(toolName);

  const isError = part.state === "output-error";
  const isCompleted = part.state === "output-available";
  const isRunning = !isError && !isCompleted;

  const statusText = isRunning
    ? meta.runningLabel
    : isError
      ? `${meta.label} failed`
      : meta.completedLabel;

  const badgeLabel = isRunning ? "Running" : isError ? "Error" : "Completed";

  return (
    <div className="w-full max-w-xl rounded-xl border border-border bg-card/60 text-xs shadow-2xs">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left transition-colors hover:bg-muted/50"
      >
        <div className="flex min-w-0 items-center gap-2">
          {isRunning ? (
            <Spinner className="size-3.5 shrink-0 text-muted-foreground" />
          ) : isError ? (
            <AlertCircleIcon className="size-3.5 shrink-0 text-destructive" />
          ) : isCompleted ? (
            <CheckCircle2Icon className="size-3.5 shrink-0 text-emerald-500" />
          ) : (
            <WrenchIcon className="size-3.5 shrink-0 text-muted-foreground" />
          )}

          <span className="truncate font-medium text-foreground">
            {statusText}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <Badge
            variant={
              isError ? "destructive" : isCompleted ? "secondary" : "outline"
            }
            className="h-4.5 px-1.5 text-[10px]"
          >
            {badgeLabel}
          </Badge>
          <ChevronDownIcon
            className={cn(
              "size-3.5 text-muted-foreground transition-transform duration-150",
              open && "rotate-180"
            )}
          />
        </div>
      </button>

      {open ? (
        <div className="space-y-2.5 border-t border-border/70 px-3 py-2.5">
          {part.input !== undefined ? (
            <div className="space-y-1">
              <p className="text-[11px] font-medium text-muted-foreground">
                Input
              </p>
              <pre className="max-h-40 overflow-auto rounded-lg bg-muted/60 p-2 font-mono text-[11px] text-foreground">
                {formatPayload(part.input)}
              </pre>
            </div>
          ) : null}

          {isError && part.errorText ? (
            <div className="space-y-1">
              <p className="text-[11px] font-medium text-destructive">Error</p>
              <pre className="max-h-40 overflow-auto rounded-lg bg-destructive/10 p-2 font-mono text-[11px] text-destructive">
                {part.errorText}
              </pre>
            </div>
          ) : null}

          {isCompleted && part.output !== undefined ? (
            <div className="space-y-1">
              <p className="text-[11px] font-medium text-muted-foreground">
                Output
              </p>
              <pre className="max-h-56 overflow-auto rounded-lg bg-muted/60 p-2 font-mono text-[11px] text-foreground">
                {formatPayload(part.output)}
              </pre>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
