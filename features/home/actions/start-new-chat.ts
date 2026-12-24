"use server";

import { createConversation } from "@/features/conversation/actions/conversation-actions";

/**
 * Server action that opens or creates an empty "New Chat" conversation.
 *
 * @returns The ID of the empty/newly created conversation.
 */
export async function startNewChat() {
    const conversation = await createConversation("New Chat");
    return conversation.id;
}