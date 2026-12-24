"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  LogOutIcon,
  MessageSquareIcon,
  MoonIcon,
  MoreHorizontalIcon,
  PencilIcon,
  PinIcon,
  PinOffIcon,
  SearchIcon,
  SquarePenIcon,
  SunIcon,
  Trash2Icon,
} from "lucide-react";
import { UserButton, useClerk, useUser } from "@clerk/nextjs";
import { useTheme } from "next-themes";

import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from "@/components/ui/command";
import { CommandDialog } from "@/components/ui/command";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSkeleton,
  SidebarRail,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { Spinner } from "@/components/ui/spinner";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  useConversations,
  useCreateConversation,
  useUpdateConversation,
} from "@/features/conversation/hooks/use-conversation";
import {
  DeleteChatDialog,
  RenameChatDialog,
} from "@/features/conversation/components/chat-item-dialogs";
import { cn } from "@/lib/utils";

type Conversation = NonNullable<
  ReturnType<typeof useConversations>["data"]
>[number];

/**
 * ChatGPT-style left sidebar — compact brand + collapse bar, clean New chat action,
 * pinned & recent conversations, theme switcher, and account + logout footer.
 */
export function AppSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { isMobile, setOpenMobile, state } = useSidebar();
  const { data: conversations, isLoading } = useConversations();
  const createConversation = useCreateConversation();
  const [searchOpen, setSearchOpen] = React.useState(false);

  const activeId = pathname.startsWith("/c/")
    ? pathname.split("/")[2]
    : undefined;

  const isCollapsed = state === "collapsed" && !isMobile;

  React.useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  function handleNewChat() {
    if (isMobile) {
      setOpenMobile(false);
    }

    const activeConversation = conversations?.find((c) => c.id === activeId);
    if (activeConversation && activeConversation.messageCount === 0) {
      document.querySelector<HTMLTextAreaElement>("textarea")?.focus();
      toast.info("You are already in a new chat");
      return;
    }

    const existingEmpty = conversations?.find((c) => c.messageCount === 0);
    if (existingEmpty) {
      router.push(`/c/${existingEmpty.id}`);
      return;
    }

    createConversation.mutate(undefined);
  }

  return (
    <>
      <Sidebar collapsible="icon" variant="sidebar">
        <SidebarHeader className="gap-1.5 px-2.5 pt-2.5 pb-1">
          {/* Top bar: text-only larger ChaiGPT on left, search + toggle on right */}
          <div
            className={cn(
              "flex h-10 items-center",
              isCollapsed ? "justify-center" : "justify-between px-1"
            )}
          >
            <Link
              href="/"
              className={cn(
                "rounded-lg px-1.5 py-1 text-lg font-semibold tracking-tight text-sidebar-foreground transition-colors hover:bg-sidebar-accent",
                isCollapsed && "hidden"
              )}
            >
              ChaiGPT
            </Link>

            <div className="flex items-center gap-0.5">
              {!isCollapsed ? (
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => setSearchOpen(true)}
                        aria-label="Search chats"
                        className="size-8 rounded-lg text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground"
                      />
                    }
                  >
                    <SearchIcon className="size-4" />
                  </TooltipTrigger>
                  <TooltipContent side="bottom">Search chats (Ctrl+K)</TooltipContent>
                </Tooltip>
              ) : null}

              <SidebarTrigger
                className="size-8 rounded-lg text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground"
                title={isCollapsed ? "Open sidebar" : "Close sidebar"}
              />
            </div>
          </div>

          {/* Clean borderless ChatGPT-style New chat action */}
          <SidebarMenu className="gap-1">
            <SidebarMenuItem>
              <SidebarMenuButton
                tooltip="New chat"
                disabled={createConversation.isPending}
                render={<button type="button" />}
                onClick={handleNewChat}
                className="h-9 rounded-lg px-2.5 text-sm font-normal text-sidebar-foreground hover:bg-sidebar-accent"
              >
                {createConversation.isPending ? (
                  <Spinner className="size-4" />
                ) : (
                  <SquarePenIcon className="size-4" />
                )}
                <span>
                  {createConversation.isPending ? "Creating…" : "New chat"}
                </span>
              </SidebarMenuButton>
            </SidebarMenuItem>

            {isCollapsed ? (
              <SidebarMenuItem>
                <SidebarMenuButton
                  tooltip="Search chats (Ctrl+K)"
                  render={<button type="button" />}
                  onClick={() => setSearchOpen(true)}
                  className="h-9 rounded-lg text-sidebar-foreground hover:bg-sidebar-accent"
                >
                  <SearchIcon className="size-4" />
                  <span>Search chats</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ) : null}
          </SidebarMenu>
        </SidebarHeader>

        <SidebarContent className="px-1.5 pt-2 group-data-[collapsible=icon]:hidden">
          <ChatList
            conversations={conversations}
            isLoading={isLoading}
            activeId={activeId}
          />
        </SidebarContent>

        <SidebarFooter className="border-t border-sidebar-border px-2 py-2">
          <SidebarFooterMenu />
        </SidebarFooter>
        <SidebarRail />
      </Sidebar>

      <SearchChatsDialog
        open={searchOpen}
        onOpenChange={setSearchOpen}
        conversations={conversations}
        onNewChat={() => {
          setSearchOpen(false);
          handleNewChat();
        }}
        onSelectChat={(id) => {
          setSearchOpen(false);
          if (isMobile) setOpenMobile(false);
          router.push(`/c/${id}`);
        }}
      />
    </>
  );
}

/** ChatGPT-style CommandDialog modal for searching and jumping to any chat. */
function SearchChatsDialog({
  open,
  onOpenChange,
  conversations,
  onNewChat,
  onSelectChat,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  conversations: Conversation[] | undefined;
  onNewChat: () => void;
  onSelectChat: (id: string) => void;
}) {
  return (
    <CommandDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Search chats"
      description="Search your conversations by title."
    >
      <Command>
        <CommandInput placeholder="Search chats..." />
        <CommandList>
          <CommandEmpty>No chats found.</CommandEmpty>
          <CommandGroup heading="Actions">
            <CommandItem value="New chat" onSelect={onNewChat}>
              <SquarePenIcon />
              <span>New chat</span>
              <CommandShortcut>⌘/Ctrl</CommandShortcut>
            </CommandItem>
          </CommandGroup>
          {conversations?.length ? (
            <>
              <CommandSeparator />
              <CommandGroup heading="Chats">
                {conversations.map((conversation) => (
                  <CommandItem
                    key={conversation.id}
                    value={`${conversation.title} ${conversation.id}`}
                    onSelect={() => onSelectChat(conversation.id)}
                  >
                    {conversation.isPinned ? (
                      <PinIcon className="text-muted-foreground" />
                    ) : (
                      <MessageSquareIcon className="text-muted-foreground" />
                    )}
                    <span className="truncate">{conversation.title}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            </>
          ) : null}
        </CommandList>
      </Command>
    </CommandDialog>
  );
}

/** Renders pinned and recent conversations cleanly, or loading skeletons. */
function ChatList({
  conversations,
  isLoading,
  activeId,
}: {
  conversations: Conversation[] | undefined;
  isLoading: boolean;
  activeId: string | undefined;
}) {
  if (isLoading) {
    return (
      <SidebarGroup className="p-1">
        <SidebarGroupLabel className="px-2 text-[11px] font-medium text-muted-foreground">
          Your chats
        </SidebarGroupLabel>
        <SidebarGroupContent>
          <SidebarMenu>
            {Array.from({ length: 5 }).map((_, index) => (
              <SidebarMenuItem key={index}>
                <SidebarMenuSkeleton />
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>
    );
  }

  if (!conversations?.length) {
    return (
      <SidebarGroup className="p-1">
        <SidebarGroupLabel className="px-2 text-[11px] font-medium text-muted-foreground">
          Your chats
        </SidebarGroupLabel>
        <SidebarGroupContent>
          <p className="px-2.5 py-2 text-xs text-muted-foreground">
            No chats yet
          </p>
        </SidebarGroupContent>
      </SidebarGroup>
    );
  }

  const pinned = conversations.filter((c) => c.isPinned);
  const recent = conversations.filter((c) => !c.isPinned);

  return (
    <>
      {pinned.length > 0 ? (
        <SidebarGroup className="p-1">
          <SidebarGroupLabel className="px-2 text-[11px] font-medium text-muted-foreground">
            Pinned
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {pinned.map((conversation) => (
                <ChatItem
                  key={conversation.id}
                  conversation={conversation}
                  isActive={activeId === conversation.id}
                />
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      ) : null}

      {recent.length > 0 ? (
        <SidebarGroup className="p-1">
          <SidebarGroupLabel className="px-2 text-[11px] font-medium text-muted-foreground">
            Your chats
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {recent.map((conversation) => (
                <ChatItem
                  key={conversation.id}
                  conversation={conversation}
                  isActive={activeId === conversation.id}
                />
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      ) : null}
    </>
  );
}

/** Single sidebar row for a conversation with rename, pin, and delete actions. */
function ChatItem({
  conversation,
  isActive,
}: {
  conversation: Conversation;
  isActive: boolean;
}) {
  const { isMobile, setOpenMobile } = useSidebar();
  const updateConversation = useUpdateConversation();
  const [renameOpen, setRenameOpen] = React.useState(false);
  const [deleteOpen, setDeleteOpen] = React.useState(false);

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        isActive={isActive}
        render={
          <Link
            href={`/c/${conversation.id}`}
            onClick={() => {
              if (isMobile) setOpenMobile(false);
            }}
          />
        }
        className={cn(
          "h-9 rounded-lg px-2.5 text-[13px] font-normal text-sidebar-foreground/85 hover:bg-sidebar-accent hover:text-sidebar-foreground",
          isActive && "bg-sidebar-accent font-medium text-sidebar-foreground"
        )}
      >
        {conversation.isPinned ? (
          <PinIcon className="size-3.5 shrink-0 text-muted-foreground" />
        ) : null}
        <span className="truncate">{conversation.title}</span>
      </SidebarMenuButton>

      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <SidebarMenuAction
              showOnHover
              className="top-2 right-1.5 rounded-md data-popup-open:bg-sidebar-accent"
            />
          }
        >
          <MoreHorizontalIcon />
          <span className="sr-only">Chat actions</span>
        </DropdownMenuTrigger>
        <DropdownMenuContent side="right" align="start">
          <DropdownMenuItem onClick={() => setRenameOpen(true)}>
            <PencilIcon />
            Rename
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() =>
              updateConversation.mutate({
                id: conversation.id,
                isPinned: !conversation.isPinned,
              })
            }
          >
            {conversation.isPinned ? <PinOffIcon /> : <PinIcon />}
            {conversation.isPinned ? "Unpin" : "Pin"}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            variant="destructive"
            onClick={() => setDeleteOpen(true)}
          >
            <Trash2Icon />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <RenameChatDialog
        open={renameOpen}
        onOpenChange={setRenameOpen}
        conversationId={conversation.id}
        currentTitle={conversation.title}
      />

      <DeleteChatDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        conversationId={conversation.id}
        conversationTitle={conversation.title}
        isActive={isActive}
      />
    </SidebarMenuItem>
  );
}

/** Subscribes to nothing; used with `useSyncExternalStore` for SSR-safe mount detection. */
const emptySubscribe = () => () => {};

/** Footer menu with theme toggle, Clerk user profile, and compact logout button. */
function SidebarFooterMenu() {
  const { resolvedTheme, setTheme } = useTheme();
  const { signOut } = useClerk();
  const { user } = useUser();
  const { state, isMobile } = useSidebar();
  const mounted = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const [isSigningOut, setIsSigningOut] = React.useState(false);

  const isDark = mounted && resolvedTheme === "dark";
  const isCollapsed = state === "collapsed" && !isMobile;
  const displayName =
    user?.fullName ||
    user?.firstName ||
    user?.primaryEmailAddress?.emailAddress ||
    "Account";

  async function handleSignOut() {
    try {
      setIsSigningOut(true);
      await signOut({ redirectUrl: "/sign-in" });
    } finally {
      setIsSigningOut(false);
    }
  }

  return (
    <SidebarMenu className="gap-1">
      <SidebarMenuItem>
        <SidebarMenuButton
          tooltip={isDark ? "Switch to light mode" : "Switch to dark mode"}
          render={<button type="button" />}
          onClick={() => setTheme(isDark ? "light" : "dark")}
          className="h-9 rounded-lg px-2.5 text-[13px] text-sidebar-foreground/85 hover:bg-sidebar-accent hover:text-sidebar-foreground"
        >
          {isDark ? <SunIcon /> : <MoonIcon />}
          <span>{isDark ? "Light mode" : "Dark mode"}</span>
        </SidebarMenuButton>
      </SidebarMenuItem>

      {isCollapsed ? (
        <SidebarMenuItem>
          <SidebarMenuButton
            tooltip="Log out"
            disabled={isSigningOut}
            render={<button type="button" />}
            onClick={() => void handleSignOut()}
            className="h-9 rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
          >
            {isSigningOut ? <Spinner /> : <LogOutIcon />}
            <span>Log out</span>
          </SidebarMenuButton>
        </SidebarMenuItem>
      ) : null}

      <SidebarMenuItem>
        <div
          className={cn(
            "flex items-center gap-2 rounded-lg px-2 py-1.5",
            isCollapsed && "justify-center px-0"
          )}
        >
          <UserButton
            appearance={{
              elements: {
                avatarBox: "size-7 shrink-0",
              },
            }}
          />
          <div className="grid min-w-0 flex-1 text-left text-xs leading-tight group-data-[collapsible=icon]:hidden">
            <span className="truncate font-medium text-sidebar-foreground">
              {displayName}
            </span>
            {user?.primaryEmailAddress?.emailAddress &&
            user.primaryEmailAddress.emailAddress !== displayName ? (
              <span className="truncate text-[11px] text-muted-foreground">
                {user.primaryEmailAddress.emailAddress}
              </span>
            ) : null}
          </div>

          {!isCollapsed ? (
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    disabled={isSigningOut}
                    onClick={() => void handleSignOut()}
                    aria-label="Log out"
                    className="size-7 shrink-0 rounded-md text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                  />
                }
              >
                {isSigningOut ? (
                  <Spinner className="size-3.5" />
                ) : (
                  <LogOutIcon className="size-3.5" />
                )}
              </TooltipTrigger>
              <TooltipContent side="right">Log out</TooltipContent>
            </Tooltip>
          ) : null}
        </div>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
