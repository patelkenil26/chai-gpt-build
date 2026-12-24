"use client";

import * as React from "react";
import { isTextUIPart, isToolUIPart, type ChatStatus, type UIMessage } from "ai";
import { CheckIcon, CopyIcon, RotateCcwIcon } from "lucide-react";
import { toast } from "sonner";

import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import {
  Message,
  MessageAction,
  MessageActions,
  MessageContent,
  MessageResponse,
} from "@/components/ai-elements/message";
import { Loader } from "@/components/ai-elements/loader";
import { ToolCallCard } from "@/features/conversation/components/tool-call-card";
import { cn } from "@/lib/utils";

/** Extracts plain text from a `UIMessage` by joining all text parts. */
function getMessageText(message: UIMessage) {
  return message.parts
    .filter(isTextUIPart)
    .map((part) => part.text)
    .join("");
}

/** Checks whether a message has any visible text or tool invocation parts. */
function hasVisibleContent(message: UIMessage) {
  return message.parts.some(
    (part) =>
      isToolUIPart(part) ||
      (isTextUIPart(part) && part.text.trim().length > 0)
  );
}

type ChatMessagesProps = {
  messages: UIMessage[];
  status: ChatStatus;
  onRegenerate?: (messageId: string) => void;
};

/**
 * Renders the conversation message list with tool invocations, markdown responses,
 * copy/regenerate actions, and loading indicator.
 */
export function ChatMessages({
  messages,
  status,
  onRegenerate,
}: ChatMessagesProps) {
  const [copiedId, setCopiedId] = React.useState<string | null>(null);
  const copyTimeoutRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  React.useEffect(() => {
    return () => {
      if (copyTimeoutRef.current) {
        clearTimeout(copyTimeoutRef.current);
      }
    };
  }, []);

  const lastMessage = messages.at(-1);
  const isSending = status === "submitted" || status === "streaming";
  const isWaiting =
    status === "submitted" ||
    (status === "streaming" &&
      lastMessage?.role === "assistant" &&
      !hasVisibleContent(lastMessage));

  async function handleCopy(messageId: string, text: string) {
    if (!text.trim()) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(messageId);
      if (copyTimeoutRef.current) {
        clearTimeout(copyTimeoutRef.current);
      }
      copyTimeoutRef.current = setTimeout(() => {
        setCopiedId((current) => (current === messageId ? null : current));
      }, 2000);
      toast.success("Copied to clipboard");
    } catch {
      toast.error("Could not copy message");
    }
  }

  return (
    <Conversation className="min-h-0">
      <ConversationContent className="mx-auto w-full max-w-3xl gap-6 px-4 py-6 md:px-6">
        {messages.map((message, index) => {
          const text = getMessageText(message);
          const isLastMessage = index === messages.length - 1;
          const isLastAssistant = isLastMessage && message.role === "assistant";
          const isStreamingThis = status === "streaming" && isLastAssistant;

          if (isStreamingThis && !hasVisibleContent(message)) {
            return null;
          }

          const isCopied = copiedId === message.id;

          return (
            <Message key={message.id} from={message.role}>
              <MessageContent>
                {message.parts.map((part, partIndex) => {
                  if (isToolUIPart(part)) {
                    return (
                      <ToolCallCard
                        key={part.toolCallId || `tool-${partIndex}`}
                        part={part}
                      />
                    );
                  }

                  if (isTextUIPart(part) && part.text.length > 0) {
                    return (
                      <MessageResponse
                        key={`text-${partIndex}`}
                        isAnimating={isStreamingThis}
                      >
                        {part.text}
                      </MessageResponse>
                    );
                  }

                  return null;
                })}
              </MessageContent>

              {!isStreamingThis && hasVisibleContent(message) ? (
                <MessageActions
                  className={cn(
                    "transition-opacity duration-150",
                    message.role === "user" && "ml-auto",
                    isLastAssistant
                      ? "opacity-80 hover:opacity-100"
                      : "opacity-0 group-hover:opacity-100 focus-within:opacity-100"
                  )}
                >
                  {text.trim().length > 0 ? (
                    <MessageAction
                      tooltip={isCopied ? "Copied" : "Copy"}
                      label="Copy message"
                      onClick={() => void handleCopy(message.id, text)}
                      className="size-7 rounded-lg text-muted-foreground hover:text-foreground"
                    >
                      {isCopied ? (
                        <CheckIcon className="size-3.5 text-emerald-500" />
                      ) : (
                        <CopyIcon className="size-3.5" />
                      )}
                    </MessageAction>
                  ) : null}

                  {message.role === "assistant" && onRegenerate ? (
                    <MessageAction
                      tooltip="Regenerate response"
                      label="Regenerate response"
                      disabled={isSending}
                      onClick={() => onRegenerate(message.id)}
                      className="size-7 rounded-lg text-muted-foreground hover:text-foreground"
                    >
                      <RotateCcwIcon className="size-3.5" />
                    </MessageAction>
                  ) : null}
                </MessageActions>
              ) : null}
            </Message>
          );
        })}

        {isWaiting ? (
          <Message from="assistant">
            <MessageContent>
              <div className="inline-flex items-center gap-2 text-sm text-muted-foreground">
                <Loader size={15} />
                <span className="animate-pulse">Thinking…</span>
              </div>
            </MessageContent>
          </Message>
        ) : null}
      </ConversationContent>

      <ConversationScrollButton />
    </Conversation>
  );
}
