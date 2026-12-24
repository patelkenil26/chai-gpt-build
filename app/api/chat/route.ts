import { deleteMessagesByIds, loadChatMessages, saveChatMessages } from "@/features/ai/actions/chat-store";
import { getChatModel } from "@/features/ai/utils/model";
import { requireUser } from "@/features/auth/action/require-user";
import { prisma } from "@/lib/db";
import { auth } from "@clerk/nextjs/server";
import { convertToModelMessages, createIdGenerator, createUIMessageStreamResponse, streamText, toUIMessageStream, type UIMessage } from "ai";
/**
 * POST /api/chat — Streams an AI assistant reply for a conversation.
 *
 * Validates auth and ownership, persists the user message, then streams the
 * assistant response via the AI SDK. Final messages are saved when the stream ends.
 */
export async function POST(req: Request) {
    await auth.protect();

    const {
        message,
        id,
        trigger,
        messageId,
    }: {
        message: UIMessage;
        id: string;
        trigger?: "submit-message" | "regenerate-message";
        messageId?: string;
    } = await req.json();

    if (!message || !id) {
        return new Response("Missing message or conversation id", { status: 400 });
    }

    const user = await requireUser();

    const conversation = await prisma.conversation.findFirst({
        where: {
            id,
            userId: user.id
        }
    });

    if (!conversation) {
        return new Response("Conversation not found", { status: 404 });
    }

    if (!process.env.OPENAI_API_KEY?.trim()) {
        return Response.json(
            { error: "OpenAI API key is missing. Add OPENAI_API_KEY in .env and restart the server." },
            { status: 500 }
        );
    }

    let messages = await loadChatMessages(id);

    if (trigger === "regenerate-message") {
        const targetIndex = messageId
            ? messages.findIndex((stored) => stored.id === messageId)
            : messages.findLastIndex((stored) => stored.role === "assistant");

        if (targetIndex !== -1) {
            const idsToDelete = messages.slice(targetIndex).map((m) => m.id);
            await deleteMessagesByIds(id, idsToDelete);
            messages = messages.slice(0, targetIndex);
        }
    } else {
        const alreadySaved = messages.some(
            (storedMessage) => storedMessage.id === message.id
        );

        if (!alreadySaved) {
            await saveChatMessages(id, [message]);
            messages = [...messages, message];
        }
    }

    const result =  streamText({
        model: getChatModel(conversation.model),
        system: conversation.systemPrompt?.trim() || "You are ChaiGPT, a helpful assistant.",
        messages: await convertToModelMessages(messages),
        abortSignal: req.signal,
    });

    result.consumeStream({
        onError: (error) => {
            if (error instanceof Error && error.name === "AbortError") {
                return;
            }
            console.error(error);
        },
    });

    return createUIMessageStreamResponse({
        stream:toUIMessageStream({
           stream:result.stream,
           originalMessages:messages,
           generateMessageId:createIdGenerator({prefix:"msg" , size:16}),
           onError:(error)=>{
            console.error(error);
            return error instanceof Error
                ? error.message
                : "Something went wrong while generating a response.";
           },
           onEnd:async({messages:finalMessages, isAborted})=>{
            try {
                const messagesToPersist = isAborted
                    ? finalMessages.filter(
                        (msg) =>
                            msg.role !== "assistant" ||
                            msg.parts.some(
                                (part) => part.type === "text" && part.text.trim().length > 0
                            )
                      )
                    : finalMessages;

                if (messagesToPersist.length > 0) {
                    await saveChatMessages(id, messagesToPersist, {updateTitle:false});
                }
            } catch (error) {
                console.error(error);
            }
           }
        })
    })

}