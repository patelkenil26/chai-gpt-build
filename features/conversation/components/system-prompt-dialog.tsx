"use client";

import * as React from "react";
import { RotateCcwIcon, SlidersHorizontalIcon } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { useUpdateConversation } from "@/features/conversation/hooks/use-conversation";
import { cn } from "@/lib/utils";

const MAX_PROMPT_LENGTH = 2000;

const PROMPT_PRESETS = [
  {
    label: "Concise & Direct",
    prompt:
      "Be concise, structured, and direct. Skip unnecessary filler and lead with the answer.",
  },
  {
    label: "Senior Code Reviewer",
    prompt:
      "You are a senior software engineer. Review code carefully for bugs, edge cases, readability, and performance, and give concrete fixes.",
  },
  {
    label: "Simple Teacher",
    prompt:
      "Explain concepts simply with real-world analogies and short step-by-step examples.",
  },
  {
    label: "Hinglish Buddy",
    prompt:
      "Reply in friendly Hinglish (natural mix of Hindi and English) while keeping technical terms in English.",
  },
] as const;

type SystemPromptDialogProps = {
  conversationId: string;
  currentPrompt: string | null | undefined;
};

/**
 * Header trigger + modal dialog to view, customize, or reset the per-chat system prompt.
 */
export function SystemPromptDialog({
  conversationId,
  currentPrompt,
}: SystemPromptDialogProps) {
  const [open, setOpen] = React.useState(false);
  const [draft, setDraft] = React.useState(currentPrompt ?? "");
  const updateConversation = useUpdateConversation();

  const hasActivePrompt = Boolean(currentPrompt?.trim());

  function handleOpenChange(nextOpen: boolean) {
    if (nextOpen) {
      setDraft(currentPrompt ?? "");
    }
    setOpen(nextOpen);
  }

  async function handleSave(event: React.FormEvent) {
    event.preventDefault();
    const trimmed = draft.trim();
    await updateConversation.mutateAsync({
      id: conversationId,
      systemPrompt: trimmed || null,
    });
    toast.success(
      trimmed ? "Custom system prompt saved" : "Reset to default system prompt"
    );
    setOpen(false);
  }

  async function handleReset() {
    setDraft("");
    await updateConversation.mutateAsync({
      id: conversationId,
      systemPrompt: null,
    });
    toast.success("Reset to default system prompt");
    setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className={cn(
              "h-8 shrink-0 gap-1.5 rounded-lg px-2.5 text-xs font-medium",
              hasActivePrompt
                ? "bg-secondary text-foreground hover:bg-secondary/80"
                : "text-muted-foreground hover:text-foreground"
            )}
          />
        }
      >
        <SlidersHorizontalIcon className="size-3.5" />
        <span className="hidden sm:inline">
          {hasActivePrompt ? "Custom prompt" : "System prompt"}
        </span>
        {hasActivePrompt ? (
          <span
            aria-hidden="true"
            className="size-1.5 rounded-full bg-emerald-500"
          />
        ) : null}
      </DialogTrigger>

      <DialogContent className="sm:max-w-lg">
        <form onSubmit={(event) => void handleSave(event)} className="space-y-4">
          <DialogHeader>
            <DialogTitle>Custom System Prompt</DialogTitle>
            <DialogDescription>
              Control how ChaiGPT responds in this chat (role, tone, language, or
              rules). Applies to all new replies in this conversation.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2">
            <p className="text-xs font-medium text-muted-foreground">
              Quick presets
            </p>
            <div className="flex flex-wrap gap-1.5">
              {PROMPT_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setDraft(preset.prompt)}
                  className="rounded-full border border-border bg-secondary/60 px-2.5 py-1 text-xs font-medium text-foreground transition-colors hover:bg-secondary"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <Textarea
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              maxLength={MAX_PROMPT_LENGTH}
              rows={5}
              placeholder="e.g. You are a senior Next.js architect. Always give concise, production-ready TypeScript examples."
              className="resize-y text-sm leading-relaxed"
            />
            <div className="flex items-center justify-between text-[11px] text-muted-foreground">
              <span>Leave empty to use default ChaiGPT behavior.</span>
              <span>
                {draft.length}/{MAX_PROMPT_LENGTH}
              </span>
            </div>
          </div>

          <DialogFooter className="sm:justify-between">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={
                updateConversation.isPending || (!hasActivePrompt && !draft.trim())
              }
              onClick={() => void handleReset()}
              className="gap-1.5 text-muted-foreground hover:text-foreground"
            >
              <RotateCcwIcon className="size-3.5" />
              Reset default
            </Button>

            <div className="flex items-center justify-end gap-2">
              <DialogClose render={<Button type="button" variant="outline" size="sm" />}>
                Cancel
              </DialogClose>
              <Button
                type="submit"
                size="sm"
                disabled={updateConversation.isPending}
                className="min-w-24 gap-1.5"
              >
                {updateConversation.isPending ? <Spinner /> : null}
                {updateConversation.isPending ? "Saving…" : "Save prompt"}
              </Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
