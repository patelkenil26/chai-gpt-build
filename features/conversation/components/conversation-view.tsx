"use client";
import { DownloadIcon } from 'lucide-react';
import { messagesToMarkdown } from '@/components/ai-elements/conversation';
import { Button } from '@/components/ui/button';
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
    const [toolsEnabled, setToolsEnabled] = React.useState(true);

    const transport = useMemo(() => new DefaultChatTransport({
        api: "/api/chat",
        prepareSendMessagesRequest: ({ id, messages, trigger, messageId, body }) => ({
            body: {
                ...body,
                id,
                message: messages.at(-1),
                trigger,
                messageId,
            }
        })
    }), []);

    const { messages, sendMessage, regenerate, stop, status, error, clearError } = useChat({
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

    function handleSendMessage(text: string) {
        if (isSending) return;
        if (error) clearError();
        void sendMessage({ text }, { body: { toolsEnabled } });
    }

    function handleExportMarkdown() {
        if (messages.length === 0) return;

        const safeSlug = title
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-|-$/g, "");
        const filename = `${safeSlug || "chaigpt-conversation"}.md`;

        const markdown = `# ${title}\n\n${messagesToMarkdown(messages)}\n`;
        const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = filename;
        document.body.append(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
        toast.success("Chat exported as Markdown");
    }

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
                <div className="flex shrink-0 items-center gap-1">
                    <SystemPromptDialog
                        conversationId={conversationId}
                        currentPrompt={currentSystemPrompt}
                    />
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={messages.length === 0}
                        onClick={handleExportMarkdown}
                        title="Export chat as Markdown"
                        className="h-8 shrink-0 gap-1.5 rounded-lg px-2.5 text-xs font-medium text-muted-foreground hover:text-foreground"
                    >
                        <DownloadIcon className="size-3.5" />
                        <span className="hidden sm:inline">Export</span>
                    </Button>
                </div>
            </header>

            {messages.length === 0 ? (
                <ChatEmpty
                    onSelectPrompt={handleSendMessage}
                    disabled={isSending}
                />
            ) : (
                <ChatMessages
                    messages={messages}
                    status={status}
                    onRegenerate={(messageId) => {
                        if (error) clearError();
                        void regenerate({ messageId, body: { toolsEnabled } });
                    }}
                />
            )}

            <ChatComposer
                onSend={handleSendMessage}
                onStop={() => {
                    void stop();
                }}
                isSending={isSending}
                toolsEnabled={toolsEnabled}
                onToggleTools={() => setToolsEnabled((prev) => !prev)}
                autoFocus
            />
        </div>
    )
}
