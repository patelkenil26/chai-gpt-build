# ChaiGPT — Next Features Implementation Plan

This document outlines the architecture, database changes, backend/API design, UI components, and implementation order for the next **Major / Portfolio-Level Features** to build in **ChaiGPT**.

> **Current Status (`master`):** Core chat streaming, Clerk auth + onboarding, ChatGPT-style UI & sidebar search, Custom System Prompt, Stop Generating, Copy / Regenerate / Export Markdown, Clickable Starter Prompts, and Rename / Delete dialogs are implemented.

---

## Major / Portfolio-Level Features Overview

1. **Tool Calling + Web Search + Web Scraping**
   - Live web search (`webSearch` tool + source citation links) and URL reading (`scrapeUrl` tool) so the AI can answer using real-time information and webpage content.
2. **Message & Conversation Branching**
   - `components/ai-elements/message.tsx` already includes `MessageBranch`, `MessageBranchSelector`, `MessageBranchPrevious`, and `MessageBranchNext` UI components.
   - Add `parentId` in the `Message` table to support ChatGPT-style `< 1 / 2 >` edit/regenerate branching and **"Branch to new chat"**.
3. **Image / File Upload (Vision Chat)**
   - `components/ui/attachment.tsx` already exists in the project — users can upload images/screenshots and ask multimodal questions (e.g., *"What is the error in this screenshot?"*).
4. **Clerk Webhook (`/api/webhooks/clerk`)**
   - Automatically sync Clerk's `user.created`, `user.updated`, and `user.deleted` events directly into PostgreSQL instead of syncing on every page load.
5. **Voice Input / Dictation (Mic Button)**
   - Add a microphone button in `ChatComposer` using the browser Web Speech API or OpenAI Whisper API for voice-to-text prompt typing.

---

## Suggested Implementation Order

1. **Phase 1 — Tool Calling Foundation:** Establish the AI SDK multi-step tool loop, schema validation, tool-part persistence in `Message.parts`, and generic tool-call UI cards.
2. **Phase 2 — Web Searching:** Implement `webSearch` as the first real tool on top of Phase 1, plus citation/sources UI and an optional composer toggle.
3. **Phase 3 — Web Scraping:** Implement `scrapeUrl` as the second tool (with SSRF safety, HTML-to-Markdown cleanup, and content truncation) so the AI can search *and* deep-read pages.
4. **Phase 4 — Branching:** Upgrade the `Message` / `Conversation` data model from a flat list to a tree/fork model and wire `MessageBranch*` controls (`< 1 / 2 >`) + "Branch into new chat" UI.
5. **Phase 5 — Image / File Upload (Vision Chat):** Wire `attachment.tsx`, image storage/base64 conversion, and multimodal `UIMessage` file parts into `ChatComposer` and `/api/chat`.
6. **Phase 6 — Clerk Webhook (`/api/webhooks/clerk`):** Add signature-verified webhook route + make `/api/webhooks(.*)` public in `proxy.ts`.
7. **Phase 7 — Voice Input / Dictation:** Add a mic toggle button inside `ChatComposer` for hands-free prompt input.

---

## Feature 1: Tool Calling

### Goal
Allow the AI assistant to invoke structured server-side tools mid-response (multi-step reasoning), stream tool execution states (`input-streaming`, `input-available`, `output-available`, `output-error`) to the UI, and persist tool calls/results in PostgreSQL.

### Architecture & Wiring
- **AI SDK (`ai` + `zod`):**
  - Define typed tools using `tool({ description, inputSchema, execute })` inside a dedicated `features/tools/` module.
  - Pass `tools` and `stopWhen: stepCountIs(5)` to `streamText(...)` in `app/api/chat/route.ts` so the model can call tools and then synthesize a final answer.
- **Database Persistence (`prisma/schema.prisma` & `features/ai/actions/chat-store.ts`):**
  - Keep storing full `UIMessage.parts` in `Message.parts` (`Json?`) — AI SDK v6/v7 stores `tool-*` parts directly inside `message.parts`, preserving tool name, `toolCallId`, `state`, `input`, and `output`.
  - Ensure `getMessageText(message)` still handles messages where text is empty during intermediate tool steps.
- **UI (`features/conversation/components/`):**
  - Add a collapsible `ToolCallCard` component rendered inside `ChatMessages` whenever a message part has `part.type.startsWith("tool-")`.
  - Show:
    - Tool icon + human-readable label (e.g., *Searching the web...*, *Reading webpage...*)
    - Status badge (`Running`, `Completed`, `Error`)
    - Expandable input arguments and formatted output preview.
  - Optional: Add a tool selector / active-tools pill bar in `ChatComposer` so users can enable/disable specific tools per message.

### Proposed Files
- `features/tools/registry.ts` — Central registry of enabled tools
- `features/tools/types.ts` — Shared tool metadata & UI display helpers
- `features/conversation/components/tool-call-card.tsx` — Collapsible tool execution UI

---

## Feature 2: Web Searching

### Goal
Give the assistant access to real-time information from the internet with clickable source citations and an optional "Web Search" toggle in the composer.

### Provider Options (Pick One)
- **Option A — Tavily Search API (`@tavily/core` or `fetch`):** Purpose-built for LLM agents; returns clean snippets, URLs, titles, and optional answer summaries.
- **Option B — Serper.dev / Brave Search API:** Fast Google/Brave SERP JSON results via simple `fetch`.
- **Option C — OpenAI Built-in Web Search (`openai.tools.webSearch()`):** Zero external search key required if supported by the chosen OpenAI model, though external providers give tighter control over result count and custom citation cards.

### Implementation Details
- **Tool Definition (`features/tools/web-search.ts`):**
  - Input schema (`zod`):
    - `query: z.string().min(1).max(300)`
    - `maxResults: z.number().int().min(1).max(8).default(5)`
  - Output shape:
    ```ts
    {
      query: string;
      results: Array<{
        title: string;
        url: string;
        snippet: string;
        publishedDate?: string;
      }>;
    }
    ```
- **Composer Toggle (`ChatComposer` & `/api/chat`):**
  - Add a "Search" toggle button in `ChatComposer` that sends `enableWebSearch: boolean` in `prepareSendMessagesRequest`.
  - When enabled (or when auto-tools are active), attach the `webSearch` tool to `streamText`.
- **UI (`SourcesList`):**
  - Render compact source pills/cards below the assistant message (favicon + domain + title linking to `url` with `target="_blank" rel="noopener noreferrer"`).

### Environment Variables
- `TAVILY_API_KEY` (or `SERPER_API_KEY` / `BRAVE_SEARCH_API_KEY`) in `.env`

---

## Feature 3: Web Scraping

### Goal
Allow the assistant (or user-pasted URLs) to fetch and read the actual content of a webpage—such as documentation, articles, or blog posts—and answer questions based on the extracted text.

### Provider / Library Options
- **Option A — Jina Reader (`https://r.jina.ai/<url>`) or Firecrawl API:** Converts JS-heavy or messy HTML pages into clean LLM-ready Markdown with minimal setup.
- **Option B — Self-hosted (`cheerio` + `@mozilla/readability` + `turndown`):** Zero third-party API dependency for static HTML pages (`fetch` → extract main article → convert to Markdown).

### Implementation Details
- **Tool Definition (`features/tools/web-scrape.ts`):**
  - Input schema (`zod`):
    - `url: z.string().url()`
  - Output shape:
    ```ts
    {
      url: string;
      title: string;
      content: string; // Cleaned Markdown, truncated to safe token budget (e.g., 12,000 chars)
      wordCount: number;
      truncated: boolean;
    }
    ```
- **Security & Reliability Guards (Required):**
  - **SSRF Protection:** Reject non-HTTP(S) schemes (`file:`, `ftp:`, `javascript:`) and block private/local IP ranges (`localhost`, `127.0.0.1`, `10.*`, `192.168.*`, `169.254.*`, `::1`).
  - **Timeouts & Size Limits:** Enforce a request timeout (e.g., 10s via `AbortSignal.timeout(10_000)`), max response size, and character truncation so a huge page cannot blow up the OpenAI context window.
  - **Error Handling:** Return structured `{ error: "Could not access page..." }` rather than crashing the stream so the LLM can inform the user gracefully.
- **UI:**
  - Show a `ScrapedPageCard` inside the tool-call display with page title, domain, and an expandable preview of extracted markdown.

### Optional Packages / Env Vars
- Self-hosted: `npm install cheerio @mozilla/readability jsdom turndown` (and `@types/jsdom`, `@types/turndown`)
- Or Firecrawl: `FIRECRAWL_API_KEY` in `.env`

---

## Feature 4: Branching

### Goal
Support two complementary branching workflows familiar from ChatGPT / Claude:
1. **In-Thread Response/Edit Branching:** Regenerate an assistant reply or edit an earlier user message without losing the previous branch; switch between branches using `< 1 / 2 >` controls.
2. **Forking to a New Conversation:** Click "Branch in new chat" on any message to copy the conversation history up to that point into a brand-new `Conversation` in the sidebar.

### Database Schema Changes (`prisma/schema.prisma`)
Upgrade `Conversation` and `Message` to represent a message tree + active branch path:

```prisma
model Conversation {
  // ...existing fields...
  activeLeafMessageId String?      // Tracks which branch tip is currently open
  forkedFromId        String?      // Optional: parent Conversation ID if forked
  forkedFromMessageId String?      // Optional: message ID where fork happened
}

model Message {
  // ...existing fields...
  parentId String?
  parent   Message?  @relation("MessageTree", fields: [parentId], references: [id], onDelete: SetNull)
  children Message[] @relation("MessageTree")

  @@index([conversationId, parentId, createdAt])
}
```

### Core Logic
1. **Linearizing the Active Thread (`loadChatMessages`):**
   - Fetch all messages for `conversationId`.
   - Build a map by `id` and `parentId`.
   - Walk from `activeLeafMessageId` up to the root (or walk down from root selecting the latest/active child at each fork) to reconstruct the active `UIMessage[]` array **plus** sibling branch metadata (`{ siblingIds, currentIndex, total }`) for each message.
2. **Creating a New Branch (Edit or Regenerate):**
   - **Edit user message:** Create a new `Message` with the same `parentId` as the original user message, update `activeLeafMessageId`, and stream a new assistant reply attached to the new user message.
   - **Regenerate assistant message:** Create a new assistant `Message` whose `parentId` is the preceding user message, update `activeLeafMessageId`, and stream into it.
   - **Switch branch (`switchBranch` Server Action):** Update `Conversation.activeLeafMessageId` to the deepest leaf of the selected sibling branch and refresh the UI.
3. **Forking to a New Conversation (`forkConversation` Server Action):**
   - Collect the ancestor path from root up to `targetMessageId`.
   - Create a new `Conversation` (`title: "${originalTitle} (Branch)"`, `forkedFromId`, `forkedFromMessageId`) and copy those ancestor messages with remapped `parentId`s.
   - Redirect/navigate to `/c/${newConversation.id}`.

### UI Components (`features/conversation/components/`)
- Add message action bar on hover (`Copy`, `Edit`, `Regenerate`, `Branch to new chat`).
- Wire existing `MessageBranch`, `MessageBranchSelector`, `MessageBranchPrevious`, and `MessageBranchNext` from `components/ai-elements/message.tsx` for `< 1 / 2 >` branch switching (`total > 1`).
- Show a subtle *"Branched from [Original Chat]"* badge in the chat header when `forkedFromId` is set.

---

## Feature 5: Image / File Upload (Vision Chat)

### Goal
Allow users to attach images or screenshots in the composer (reusing `components/ui/attachment.tsx`) and ask multimodal questions like *"What is the error in this screenshot?"*.

### Architecture & Wiring
- **UI (`ChatComposer` & `ChatMessages`):**
  - Add a paperclip / image upload button on the left of `ChatComposer` (supporting drag-and-drop, click upload, and clipboard paste `Ctrl+V`).
  - Render attachment previews with remove (`X`) action using `components/ui/attachment.tsx`.
  - Render attached images inside user message bubbles in `ChatMessages` (`part.type === "file"`).
- **AI SDK & Backend (`/api/chat` & `chat-store.ts`):**
  - Pass multimodal `files` / file `UIMessage` parts through `useChat`'s `sendMessage({ text, files })` (or `FileList`) into `convertToModelMessages(messages)` — OpenAI vision models (`gpt-4o-mini` / `gpt-4o`) read image parts natively.
  - Validate file MIME types (`image/png`, `image/jpeg`, `image/webp`) and max file size (e.g., 5 MB).
  - Persist attachment metadata/URLs in `Message.parts` (and optionally upload to Cloudinary / UploadThing / Vercel Blob so large base64 payloads aren't stored directly in PostgreSQL).

---

## Feature 6: Clerk Webhook (`/api/webhooks/clerk`)

### Goal
Keep the PostgreSQL `User` table automatically synchronized with Clerk events (`user.created`, `user.updated`, `user.deleted`) in real time instead of calling `onBoard()` on every layout render.

### Architecture & Wiring
- **Public Route (`proxy.ts`):**
  - Add `"/api/webhooks(.*)"` to `isPublicRoute` in `proxy.ts` so Clerk's servers can reach the endpoint without a browser session cookie.
- **Webhook Route (`app/api/webhooks/clerk/route.ts`):**
  - Verify incoming requests using `@clerk/nextjs/webhooks` (`verifyWebhook(req)`) and `CLERK_WEBHOOK_SIGNING_SECRET` from `.env`.
  - Handle events:
    - `user.created` / `user.updated` → `prisma.user.upsert(...)`
    - `user.deleted` → `prisma.user.delete(...)` (cascades to conversations/messages)
- **Local Testing:**
  - Expose `http://localhost:3000` via `ngrok` / Cloudflare Tunnel and register `<public-url>/api/webhooks/clerk` in Clerk Dashboard → **Webhooks**.

### Environment Variables
- `CLERK_WEBHOOK_SIGNING_SECRET` in `.env`

---

## Feature 7: Voice Input / Dictation (Mic Button)

### Goal
Let users dictate prompts hands-free via a microphone button inside `ChatComposer`.

### Implementation Options
- **Option A — Browser Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`):**
  - Zero backend cost or API calls; streams live interim transcript directly into the `ChatComposer` textarea while recording (best in Chrome/Edge).
- **Option B — MediaRecorder + OpenAI Whisper (`POST /api/transcribe`):**
  - Works consistently across browsers and supports multilingual/Hinglish dictation via `openai.audio.transcriptions.create(...)` (`whisper-1` / `gpt-4o-mini-transcribe`).

### UI Details (`ChatComposer`)
- Add a **Mic** toggle button next to the Send button with pulsing red recording indicator (`isListening` state) and graceful fallback toast if mic permission is denied or unsupported.

---

## Cross-Cutting Checklist Before Coding

- [ ] Add `zod` (`npm install zod`) if not directly listed in `package.json` for strict AI SDK tool schemas.
- [ ] Add new `.env` keys (`TAVILY_API_KEY`, `FIRECRAWL_API_KEY`, `CLERK_WEBHOOK_SIGNING_SECRET` as needed) and document them in `.env.example`.
- [ ] Verify Prisma migration (`npx prisma migrate dev`) and regenerate client (`npx prisma generate`) after adding branching columns.
- [ ] Test end-to-end:
  - Normal chat without tools still streams & saves cleanly.
  - Web search returns live results + citations and persists `Message.parts` across page reloads.
  - Web scrape blocks `localhost` / private IPs and handles large pages / timeouts gracefully.
  - Editing, regenerating, switching `< 1 / 2 >`, and forking to a new chat all persist cleanly across refreshes.
  - Image attachments validate size/type and render across reloads.
  - Clerk webhook signature verification rejects invalid signatures (`400`) and syncs `user.created`/`updated`/`deleted`.
  - Mic dictation inserts transcribed text cleanly into `ChatComposer`.
