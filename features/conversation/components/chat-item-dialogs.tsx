"use client";

import * as React from "react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import {
  useDeleteConversation,
  useUpdateConversation,
} from "@/features/conversation/hooks/use-conversation";

type RenameChatDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  conversationId: string;
  currentTitle: string;
};

/**
 * Modal dialog to rename a conversation without using browser `window.prompt`.
 */
export function RenameChatDialog({
  open,
  onOpenChange,
  conversationId,
  currentTitle,
}: RenameChatDialogProps) {
  const [title, setTitle] = React.useState(currentTitle);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const updateConversation = useUpdateConversation();

  function handleOpenChange(nextOpen: boolean) {
    if (nextOpen) {
      setTitle(currentTitle);
    }
    onOpenChange(nextOpen);
  }

  const trimmed = title.trim();
  const canSubmit =
    trimmed.length > 0 &&
    trimmed !== currentTitle &&
    !updateConversation.isPending;

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!canSubmit) return;

    await updateConversation.mutateAsync({
      id: conversationId,
      title: trimmed,
    });
    toast.success("Chat renamed");
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={(event) => void handleSubmit(event)} className="space-y-4">
          <DialogHeader>
            <DialogTitle>Rename chat</DialogTitle>
            <DialogDescription>
              Choose a clear name for this conversation.
            </DialogDescription>
          </DialogHeader>

          <Input
            ref={inputRef}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={100}
            autoFocus
            onFocus={(event) => event.currentTarget.select()}
            placeholder="Enter chat title…"
            className="h-10 rounded-xl border border-border bg-background px-3 text-sm"
          />

          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" size="sm" />}>
              Cancel
            </DialogClose>
            <Button
              type="submit"
              size="sm"
              disabled={!canSubmit}
              className="min-w-20 gap-1.5"
            >
              {updateConversation.isPending ? <Spinner /> : null}
              {updateConversation.isPending ? "Saving…" : "Save"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

type DeleteChatDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  conversationId: string;
  conversationTitle: string;
  isActive: boolean;
};

/**
 * Confirmation alert dialog before permanently deleting a conversation.
 */
export function DeleteChatDialog({
  open,
  onOpenChange,
  conversationId,
  conversationTitle,
  isActive,
}: DeleteChatDialogProps) {
  const deleteConversation = useDeleteConversation(
    isActive ? conversationId : undefined
  );

  async function handleConfirmDelete() {
    await deleteConversation.mutateAsync(conversationId);
    onOpenChange(false);
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent size="sm">
        <AlertDialogHeader>
          <AlertDialogTitle>Delete chat?</AlertDialogTitle>
          <AlertDialogDescription>
            This will permanently delete{" "}
            <span className="font-medium text-foreground">
              &ldquo;{conversationTitle}&rdquo;
            </span>{" "}
            and all of its messages. This action cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <AlertDialogFooter>
          <AlertDialogCancel
            size="sm"
            disabled={deleteConversation.isPending}
          >
            Cancel
          </AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            size="sm"
            disabled={deleteConversation.isPending}
            onClick={() => void handleConfirmDelete()}
            className="gap-1.5"
          >
            {deleteConversation.isPending ? <Spinner /> : null}
            {deleteConversation.isPending ? "Deleting…" : "Delete"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
