import { Skeleton } from "@/components/ui/skeleton";

/**
 * Route-level loading skeleton shown while creating or loading a conversation.
 */
export default function ConversationLoading() {
  return (
    <div className="flex h-full min-h-0 min-w-0 flex-1 flex-col">
      <header className="flex h-14 shrink-0 items-center gap-3 border-b px-4">
        <Skeleton className="size-7 rounded-md" />
        <Skeleton className="h-4 w-40" />
      </header>

      <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-8 md:px-6">
        <div className="ml-auto flex w-2/3 max-w-md flex-col items-end gap-2">
          <Skeleton className="h-11 w-full rounded-xl" />
        </div>

        <div className="flex w-full max-w-xl flex-col gap-2.5">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
          <Skeleton className="h-4 w-2/3" />
        </div>

        <div className="ml-auto flex w-1/2 max-w-sm flex-col items-end gap-2">
          <Skeleton className="h-11 w-full rounded-xl" />
        </div>

        <div className="flex w-full max-w-xl flex-col gap-2.5">
          <Skeleton className="h-4 w-11/12" />
          <Skeleton className="h-4 w-3/4" />
        </div>
      </div>

      <div className="mx-auto w-full max-w-3xl px-4 pb-4 md:px-6">
        <Skeleton className="h-14 w-full rounded-3xl" />
      </div>
    </div>
  );
}
