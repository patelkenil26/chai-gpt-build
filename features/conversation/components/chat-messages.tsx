"use client";

import { isTextUIPart, type UIMessage } from "ai";
import type { ChatStatus } from "ai";

import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import {
  Message,
  MessageContent,
  MessageResponse,
} from "@/components/ai-elements/message";
import { Loader } from "@/components/ai-elements/loader";

/** Extracts plain text from a `UIMessage` by joining all text parts. */
function getMessageText(message: UIMessage) {
  return message.parts
    .filter(isTextUIPart)
    .map((part) => part.text)
    .join("");
}

type ChatMessagesProps = {
  messages: UIMessage[];
  status: ChatStatus;
};

/**
 * Renders the conversation message list with markdown responses and a loading indicator.
 */
export function ChatMessages({ messages, status }: ChatMessagesProps) {
  const lastMessage = messages.at(-1);
  const lastMessageText = lastMessage ? getMessageText(lastMessage) : "";
  const isWaiting =
    status === "submitted" ||
    (status === "streaming" &&
      lastMessage?.role === "assistant" &&
      lastMessageText.trim().length === 0);

  return (
    <Conversation className="min-h-0">
      <ConversationContent className="mx-auto w-full max-w-3xl gap-6 px-4 py-6 md:px-6">
        {messages.map((message, index) => {
          const text = getMessageText(message);
          const isLastAssistant =
            index === messages.length - 1 && message.role === "assistant";

          if (isLastAssistant && status === "streaming" && text.trim().length === 0) {
            return null;
          }

          return (
            <Message key={message.id} from={message.role}>
              <MessageContent>
                <MessageResponse isAnimating={status === "streaming" && isLastAssistant}>
                  {text}
                </MessageResponse>
              </MessageContent>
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
