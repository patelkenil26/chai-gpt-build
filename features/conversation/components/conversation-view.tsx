"use client";
import { Separator } from '@/components/ui/separator';
import { SidebarTrigger, useSidebar } from '@/components/ui/sidebar';
import { useQueryClient } from '@tanstack/react-query';
import { DefaultChatTransport, type UIMessage } from 'ai';
import { useChat } from "@ai-sdk/react"
import React, { useMemo } from 'react'
import { useConversations } from '../hooks/use-conversation';
import { queryKeys } from '../utils/query-keys';
import { toast } from 'sonner';
import { ChatEmpty } from './chat-empty';
import { ChatMessages } from './chat-messages';
import { ChatComposer } from './chat-composer';
import { SystemPromptDialog } from './system-prompt-dialog';

type ConversationViewProps = {
    conversationId: string;
    initialMessages: UIMessage[];
    initialSystemPrompt?: string | null;
};

/** Extracts a readable message from API/stream errors (including JSON error responses). */
function getChatErrorMessage(error: Error) {
    try {
        const parsed = JSON.parse(error.message) as { error?: string };
        if (parsed?.error) return parsed.error;
    } catch {
        // Not JSON; fall back to raw Error.message
    }
    return error.message || "Failed to generate response. Please try again.";
}

/**
 * Main chat view — header, message list (or empty state), and composer with streaming.
 */
export const ConversationView = ({
    conversationId,
    initialMessages,
    initialSystemPrompt = null,
}: ConversationViewProps) => {

    const queryClient = useQueryClient();
    const { isMobile, state } = useSidebar();
    const { data: conversations, isLoading: isConversationsLoading } = useConversations();

    const transport = useMemo(() => new DefaultChatTransport({
        api: "/api/chat",
        prepareSendMessagesRequest: ({ id, messages }) => ({
            body: {
                id, message: messages.at(-1)
            }
        })
    }), []);

    const { messages, sendMessage, status, error, clearError } = useChat({
        id: conversationId,
        messages: initialMessages,
        transport,
        onFinish: () => {
            void queryClient.invalidateQueries({
                queryKey: queryKeys.conversations.all,
            });
        },
        onError: (err) => {
            toast.error(getChatErrorMessage(err));
        },
    })
    const isSending = status === "submitted" || status === "streaming";
    const activeConversation = conversations?.find((item) => item.id === conversationId);
    const title = activeConversation?.title ?? (isConversationsLoading ? "Loading…" : "New Chat");
    const currentSystemPrompt = activeConversation
        ? activeConversation.systemPrompt
        : initialSystemPrompt;

    const showSidebarTrigger = isMobile || state === "collapsed";

    return (
        <div className="flex h-full min-h-0 min-w-0 flex-1 flex-col">
            <header className="flex h-13 min-w-0 shrink-0 items-center gap-2 border-b border-border/50 px-3 md:px-5">
                {showSidebarTrigger ? (
                    <>
                        <SidebarTrigger className="shrink-0" />
                        <Separator orientation="vertical" className="mx-1 h-4 shrink-0" />
                    </>
                ) : null}
                <h1 className="min-w-0 flex-1 truncate text-sm font-medium text-foreground/90">{title}</h1>
                <SystemPromptDialog
                    conversationId={conversationId}
                    currentPrompt={currentSystemPrompt}
                />
            </header>

            {messages.length === 0 ? (
                <ChatEmpty />
            ) : (
                <ChatMessages messages={messages} status={status} />
            )}

            <ChatComposer
                onSend={(text) => {
                    if (error) clearError();
                    void sendMessage({ text });
                }}
                isSending={isSending}
                autoFocus
            />
        </div>
    )
}
