import { loadChatMessages } from '@/features/ai/actions/chat-store';
import { getConversation } from '@/features/conversation/actions/conversation-actions';
import { ConversationView } from '@/features/conversation/components/conversation-view';
import { notFound } from 'next/navigation';
import React from 'react'

type ConversationPageProps = {
    params: Promise<{ id: string }>;
  };

/**
 * Conversation page — loads conversation metadata + messages and renders the chat UI.
 */
const page = async({params}:ConversationPageProps) => {
    const {id} = await params;

    let conversation;
    try {
      conversation = await getConversation(id);
    } catch {
      notFound();
    }

    const initialMessages = await loadChatMessages(id);
    

  return (
    <ConversationView
      key={id}
      conversationId={id}
      initialMessages={initialMessages}
      initialSystemPrompt={conversation.systemPrompt}
    />
  )
}

export default page