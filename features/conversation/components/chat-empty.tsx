"use client";

import {
  Code2Icon,
  FileTextIcon,
  LightbulbIcon,
  PenLineIcon,
  SparklesIcon,
} from "lucide-react";

import { cn } from "@/lib/utils";

const STARTER_PROMPTS = [
  {
    icon: Code2Icon,
    title: "Debug or explain code",
    description: "Find bugs and optimize a React or TypeScript snippet",
    prompt:
      "Explain how Next.js Server Actions work and give a clean TypeScript example with error handling.",
  },
  {
    icon: LightbulbIcon,
    title: "Learn a complex topic",
    description: "Break down concepts simply with real-world analogies",
    prompt:
      "Explain how database indexing works in PostgreSQL using a simple real-world analogy.",
  },
  {
    icon: FileTextIcon,
    title: "Summarize & structure",
    description: "Turn messy notes into clear bullet points and action items",
    prompt:
      "Give me a clean template for writing a technical project README with architecture, setup, and API sections.",
  },
  {
    icon: PenLineIcon,
    title: "Draft a crisp message",
    description: "Write a clear, professional email or update in seconds",
    prompt:
      "Help me write a concise, professional follow-up email to a mentor sharing project progress and asking for feedback.",
  },
] as const;

type ChatEmptyProps = {
  onSelectPrompt?: (prompt: string) => void;
  disabled?: boolean;
};

/**
 * Empty-state welcome view with clickable starter prompts to begin a conversation.
 */
export function ChatEmpty({ onSelectPrompt, disabled = false }: ChatEmptyProps) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center overflow-y-auto px-4 py-8">
      <div className="flex w-full max-w-2xl flex-col items-center text-center">
        <div className="mb-4 flex size-11 items-center justify-center rounded-2xl border border-border bg-secondary/70 text-foreground shadow-2xs">
          <SparklesIcon className="size-5" />
        </div>

        <h2 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          How can I help you today?
        </h2>
        <p className="mt-2 max-w-md text-sm text-muted-foreground">
          Pick a starter prompt below or type your own question to start a real-time conversation.
        </p>

        <div className="mt-8 grid w-full gap-2.5 text-left sm:grid-cols-2">
          {STARTER_PROMPTS.map(({ icon: Icon, title, description, prompt }) => (
            <button
              key={title}
              type="button"
              disabled={disabled}
              onClick={() => onSelectPrompt?.(prompt)}
              className={cn(
                "group flex items-start gap-3 rounded-2xl border border-border bg-card/60 p-3.5 text-left transition-all",
                "hover:border-foreground/15 hover:bg-secondary/70 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                "disabled:pointer-events-none disabled:opacity-50"
              )}
            >
              <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-xl bg-secondary text-foreground/80 transition-colors group-hover:bg-background group-hover:text-foreground">
                <Icon className="size-4" />
              </span>
              <span className="min-w-0 flex-1 space-y-0.5">
                <span className="block text-sm font-medium text-foreground">
                  {title}
                </span>
                <span className="line-clamp-2 block text-xs leading-relaxed text-muted-foreground">
                  {description}
                </span>
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
