# ChaiGPT — Next Features Implementation Plan

This document outlines the architecture, database changes, backend/API design, UI components, and implementation order for the next four features to build in **ChaiGPT**:

1. **Tool Calling**
2. **Branching (Message & Conversation Branching)**
3. **Web Searching**
4. **Web Scraping**

> **Branch Note:** You are currently on `Chapter-3-Authentication-With-Clerk` (which only has the `User` model). The `master` branch already includes `Conversation`, `Message` (with `parts Json?` and `MessageRole.TOOL`), and AI SDK streaming (`/api/chat`). Implement these features on top of `master` (or after merging Chapters 4 & 5).

---

## Suggested Implementation Order

1. **Phase 1 — Tool Calling Foundation:** Establish the AI SDK multi-step tool loop, schema validation, tool-part persistence in `Message.parts`, and generic tool-call UI cards.
2. **Phase 2 — Web Searching:** Implement `webSearch` as the first real tool on top of Phase 1, plus citation/sources UI and an optional composer toggle.
3. **Phase 3 — Web Scraping:** Implement `scrapeUrl` as the second tool (with SSRF safety, HTML-to-Markdown cleanup, and content truncation) so the AI can search *and* deep-read pages.
4. **Phase 4 — Branching:** Upgrade the `Message` / `Conversation` data model from a flat list to a tree/fork model and add branch navigation (`< 1 / 2 >`) and "Branch into new chat" UI.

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
- Add `< 1 / 2 >` branch switcher pill on messages that have siblings (`total > 1`).
- Show a subtle *"Branched from [Original Chat]"* badge in the chat header when `forkedFromId` is set.

---

## Cross-Cutting Checklist Before Coding

- [ ] Ensure you are working on the branch that has `Conversation` + `Message` + `/api/chat` (`master` or merged chapter branches).
- [ ] Add `zod` (`npm install zod`) if not directly listed in `package.json` for strict AI SDK tool schemas.
- [ ] Add new `.env` keys (`TAVILY_API_KEY` / `FIRECRAWL_API_KEY` if used) and document them in `.env.example`.
- [ ] Verify Prisma migration (`npx prisma migrate dev`) and regenerate client (`npx prisma generate`) after adding branching columns.
- [ ] Test end-to-end:
  - Normal chat without tools still streams & saves cleanly.
  - Web search returns live results + citations and persists `Message.parts` across page reloads.
  - Web scrape blocks `localhost` / private IPs and handles large pages / timeouts gracefully.
  - Editing, regenerating, switching `< 1 / 2 >`, and forking to a new chat all persist cleanly across refreshes.
