"use client";

import * as React from "react";
import { ArrowUpIcon, SquareIcon, WrenchIcon } from "lucide-react";

import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupTextarea,
} from "@/components/ui/input-group";
import { cn } from "@/lib/utils";

type ChatComposerProps = {
  onSend: (content: string) => Promise<void> | void;
  onStop?: () => void;
  isSending?: boolean;
  toolsEnabled?: boolean;
  onToggleTools?: () => void;
  placeholder?: string;
  className?: string;
  autoFocus?: boolean;
};

/**
 * Message input form with send, stop-generating, and tools toggle controls.
 * Enter sends; Shift+Enter inserts a newline; Escape stops an active response.
 */
export function ChatComposer({
  onSend,
  onStop,
  isSending = false,
  toolsEnabled = true,
  onToggleTools,
  placeholder = "Message ChaiGPT…",
  className,
  autoFocus = false,
}: ChatComposerProps) {
  const [value, setValue] = React.useState("");
  const textareaRef = React.useRef<HTMLTextAreaElement>(null);

  React.useEffect(() => {
    if (autoFocus) {
      textareaRef.current?.focus();
    }
  }, [autoFocus]);

  /** Submits the current message when the form is submitted or Enter is pressed. */
  async function handleSubmit(event?: React.FormEvent) {
    event?.preventDefault();
    const content = value.trim();
    if (!content || isSending) return;

    setValue("");
    await onSend(content);
    textareaRef.current?.focus();
  }

  /** Handles keyboard shortcuts — Enter to send, Shift+Enter for newline, Escape to stop. */
  function handleKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Escape" && isSending && onStop) {
      event.preventDefault();
      onStop();
      return;
    }

    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void handleSubmit();
    }
  }

  const canSend = value.trim().length > 0 && !isSending;

  return (
    <form
      onSubmit={(event) => void handleSubmit(event)}
      className={cn("mx-auto w-full max-w-3xl px-4 pb-4 md:px-6", className)}
    >
      <InputGroup className="h-auto min-h-14 rounded-3xl border-border bg-white shadow-sm dark:bg-[#2f2f2f]">
        <InputGroupTextarea
          ref={textareaRef}
          value={value}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          rows={1}
          className="max-h-48 min-h-12 py-3.5 pl-4 text-[15px] leading-relaxed"
        />
        <InputGroupAddon
          align="inline-end"
          className="mr-0 gap-1.5 self-center py-0 pr-2.5"
        >
          {onToggleTools ? (
            <InputGroupButton
              type="button"
              size="xs"
              variant={toolsEnabled ? "secondary" : "ghost"}
              onClick={onToggleTools}
              aria-pressed={toolsEnabled}
              title={
                toolsEnabled
                  ? "Built-in tools enabled (Time, Calculator, UUID)"
                  : "Built-in tools disabled"
              }
              className={cn(
                "h-7 rounded-full px-2.5 text-xs font-medium",
                toolsEnabled
                  ? "bg-secondary text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <WrenchIcon className="size-3.5" />
              <span className="hidden sm:inline">Tools</span>
            </InputGroupButton>
          ) : null}

          {isSending && onStop ? (
            <InputGroupButton
              type="button"
              size="icon-sm"
              variant="default"
              onClick={onStop}
              aria-label="Stop generating"
              title="Stop generating (Esc)"
              className="flex size-9 items-center justify-center rounded-full bg-foreground text-background hover:bg-foreground/90"
            >
              <SquareIcon className="size-3.5 fill-current" />
            </InputGroupButton>
          ) : (
            <InputGroupButton
              type="submit"
              size="icon-sm"
              variant="default"
              disabled={!canSend}
              className="flex size-9 items-center justify-center rounded-full bg-foreground text-background hover:bg-foreground/90 disabled:bg-muted disabled:text-muted-foreground"
              aria-label="Send message"
            >
              <ArrowUpIcon className="size-4" />
            </InputGroupButton>
          )}
        </InputGroupAddon>
      </InputGroup>
      <p className="mt-2 text-center text-xs text-muted-foreground">
        ChaiGPT can make mistakes. Check important info.
      </p>
    </form>
  );
}
