import { useState } from "react";
import type { MouseEvent } from "react";
import {
  ArrowUpRight,
  BarChart3,
  FolderKanban,
  LayoutDashboard,
  Link2,
  LogOut,
  Plus,
  Settings2,
  Smartphone,
  UserRound,
  X,
} from "@/components/icons";
import type { UIIcon } from "@/components/icons";
import {
  AnimatedSidebar,
  AnimatedSidebarClose,
  AnimatedSidebarContent,
  AnimatedSidebarFooter,
  AnimatedSidebarGroup,
  AnimatedSidebarGroupContent,
  AnimatedSidebarGroupLabel,
  AnimatedSidebarHeader,
  AnimatedSidebarMenu,
  AnimatedSidebarMenuButton,
  AnimatedSidebarMenuItem,
  AnimatedSidebarMenuSub,
  AnimatedSidebarMenuSubButton,
  AnimatedSidebarMenuSubItem,
  AnimatedSidebarRail,
  useAnimatedSidebar,
} from "../motion/animated-sidebar";
import type { Account } from "../../lib/auth-client";
import { cn } from "../../lib/utils";
import { accountInitials, DASHBOARD_SECTIONS } from "./navigation";
import type { DashboardSectionId } from "./navigation";

const icons: Record<DashboardSectionId, UIIcon> = {
  overview: LayoutDashboard,
  links: Link2,
  bio: Smartphone,
  campaigns: FolderKanban,
  analytics: BarChart3,
  settings: Settings2,
};

const groups = [
  { id: "workspace", label: "Workspace" },
  { id: "insights", label: "Performance" },
  { id: "account", label: "Manage" },
] as const;

const railButton = "mx-auto size-11 min-h-11 w-11 rounded-xl px-0";

const createOptions = [
  { id: "links", label: "Smart link" },
  { id: "bio", label: "Bio page" },
  { id: "campaigns", label: "Campaign" },
] as const;

type DashboardSidebarProps = {
  active: DashboardSectionId | undefined;
  account: Account | undefined;
  onNavigate: (path: string) => void;
  onSignOut: () => void;
  signingOut: boolean;
};

export function DashboardSidebar({
  active,
  account,
  onNavigate,
  onSignOut,
  signingOut,
}: DashboardSidebarProps) {
  const sidebar = useAnimatedSidebar();
  const collapsed = !sidebar.isMobile && !sidebar.open;
  const [createOpen, setCreateOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const user = account?.user;
  const name = user?.name?.trim() || user?.email || "Your workspace";
  const plan = account?.profile?.plan;
  const planLabel = plan
    ? plan.charAt(0).toUpperCase() + plan.slice(1) + " plan"
    : user
      ? "Creator account"
      : "Connecting…";

  function go(path: string, event?: MouseEvent<HTMLAnchorElement | HTMLButtonElement>) {
    if (event?.metaKey || event?.ctrlKey || event?.shiftKey || event?.altKey) {
      return;
    }
    event?.preventDefault();
    setCreateOpen(false);
    setAccountOpen(false);
    onNavigate(path);
    if (sidebar.isMobile) {
      sidebar.setOpenMobile(false);
    }
  }

  return (
    <AnimatedSidebar
      ariaLabel="Dashboard navigation"
      variant="sidebar"
      collapsible="icon"
      panelClassName="bg-background"
    >
      <AnimatedSidebarHeader
        className={cn(
          "h-[72px] flex-row items-center border-b border-border py-0",
          collapsed ? "justify-center px-0" : "justify-between px-5",
        )}
      >
        <a
          href="/dashboard"
          aria-label="LinkPulse dashboard"
          onClick={(event) => go("/dashboard", event)}
          className="flex min-w-0 items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
        >
          <img src="/logo.svg" alt="" className="size-8 shrink-0 rounded-[9px]" />
          {!collapsed && (
            <span className="truncate font-display text-[21px] font-extrabold tracking-[-0.06em]">
              LinkPulse
            </span>
          )}
        </a>
        {sidebar.isMobile && (
          <AnimatedSidebarClose className="size-8 rounded-md border-0 bg-transparent p-0 text-muted-foreground hover:bg-muted">
            <X size={18} />
          </AnimatedSidebarClose>
        )}
      </AnimatedSidebarHeader>

      <AnimatedSidebarContent className={cn("gap-4 py-4", collapsed ? "px-2" : "px-3")}>
        <AnimatedSidebarGroup className="p-0">
          <AnimatedSidebarGroupLabel
            className={cn("h-auto normal-case tracking-normal", collapsed && "hidden")}
          >
            Creator workspace
          </AnimatedSidebarGroupLabel>
          <AnimatedSidebarMenu className="m-0 list-none p-0">
            <AnimatedSidebarMenuItem>
              <AnimatedSidebarMenuButton
                icon={<Plus size={19} />}
                ariaExpanded={createOpen && !collapsed}
                onSelect={() => setCreateOpen((value) => collapsed || !value)}
                className={cn(
                  "min-h-10 rounded-xl bg-primary font-semibold text-primary-foreground shadow-sm hover:bg-primary/90 hover:text-primary-foreground [&>span:last-child]:text-primary-foreground/80",
                  collapsed && railButton,
                )}
              >
                Create new
              </AnimatedSidebarMenuButton>
              <AnimatedSidebarMenuSub open={createOpen} className="mb-0 list-none py-1">
                {createOptions.map((option) => {
                  const ItemIcon = icons[option.id];
                  const destination = DASHBOARD_SECTIONS.find(
                    (section) => section.id === option.id,
                  );
                  if (!destination) {
                    throw new Error(`Missing dashboard destination: ${option.id}`);
                  }
                  const path = destination.path;
                  return (
                    <AnimatedSidebarMenuSubItem key={option.id}>
                      <AnimatedSidebarMenuSubButton
                        href={path}
                        icon={<ItemIcon size={15} />}
                        onSelect={(event) => go(path, event)}
                      >
                        {option.label}
                      </AnimatedSidebarMenuSubButton>
                    </AnimatedSidebarMenuSubItem>
                  );
                })}
              </AnimatedSidebarMenuSub>
            </AnimatedSidebarMenuItem>
          </AnimatedSidebarMenu>
        </AnimatedSidebarGroup>

        <nav aria-label="Workspace sections" className={cn(collapsed ? "space-y-2.5" : "space-y-4")}>
          {groups.map((group, index) => (
            <AnimatedSidebarGroup
              key={group.id}
              className={cn(
                "p-0",
                collapsed && index > 0 && "pt-2.5 before:mx-auto before:mb-2.5 before:h-px before:w-6 before:bg-border",
              )}
            >
              <AnimatedSidebarGroupLabel
                className={cn("h-auto px-2 normal-case tracking-normal", collapsed && "hidden")}
              >
                {group.label}
              </AnimatedSidebarGroupLabel>
              <AnimatedSidebarGroupContent>
                <AnimatedSidebarMenu className="m-0 list-none gap-1 p-0">
                  {DASHBOARD_SECTIONS.filter((section) => section.group === group.id).map(
                    (section) => {
                      const SectionIcon = icons[section.id];
                      return (
                        <AnimatedSidebarMenuItem key={section.id}>
                          <AnimatedSidebarMenuButton
                            href={section.path}
                            icon={<SectionIcon size={18} strokeWidth={1.8} />}
                            isActive={active === section.id}
                            onSelect={(event) => go(section.path, event)}
                            className={cn("min-h-10 hover:bg-muted/70", collapsed && railButton)}
                          >
                            {section.label}
                          </AnimatedSidebarMenuButton>
                        </AnimatedSidebarMenuItem>
                      );
                    },
                  )}
                </AnimatedSidebarMenu>
              </AnimatedSidebarGroupContent>
            </AnimatedSidebarGroup>
          ))}
        </nav>
      </AnimatedSidebarContent>

      <AnimatedSidebarFooter className={cn("border-t border-border py-3", collapsed ? "px-2" : "px-3")}>
        <AnimatedSidebarMenu className="m-0 list-none p-0">
          <AnimatedSidebarMenuItem>
            <AnimatedSidebarMenuSub open={accountOpen} className="mt-0 mb-2 list-none">
              <AnimatedSidebarMenuSubItem>
                <AnimatedSidebarMenuSubButton
                  href="/dashboard/settings"
                  icon={<Settings2 size={15} />}
                  onSelect={(event) => go("/dashboard/settings", event)}
                >
                  <span className="flex items-center gap-1.5">
                    Account settings <ArrowUpRight size={12} />
                  </span>
                </AnimatedSidebarMenuSubButton>
              </AnimatedSidebarMenuSubItem>
              <AnimatedSidebarMenuSubItem>
                <AnimatedSidebarMenuSubButton
                  disabled={signingOut || !user}
                  icon={<LogOut size={15} />}
                  onSelect={() => {
                    setAccountOpen(false);
                    onSignOut();
                  }}
                  className="hover:text-destructive"
                >
                  {signingOut ? "Signing out…" : "Sign out"}
                </AnimatedSidebarMenuSubButton>
              </AnimatedSidebarMenuSubItem>
            </AnimatedSidebarMenuSub>
            <AnimatedSidebarMenuButton
              ariaLabel={user ? `Account menu for ${name}` : "Account menu"}
              ariaExpanded={accountOpen && !collapsed}
              disabled={!user}
              onSelect={() => setAccountOpen((value) => collapsed || !value)}
              icon={
                <span className="grid size-8 place-items-center rounded-lg border border-[#dbe5fb] bg-accent text-xs font-semibold text-primary">
                  {user ? accountInitials(name, user.email) : <UserRound size={16} />}
                </span>
              }
              className={cn(
                "min-h-[50px] rounded-xl px-2 hover:bg-muted/70 [&>span:first-child]:size-8",
                collapsed && railButton,
              )}
            >
              <span className="block truncate text-[13px] font-semibold text-foreground">
                {name}
              </span>
              <span className="block truncate text-[11px] text-muted-foreground">{planLabel}</span>
            </AnimatedSidebarMenuButton>
          </AnimatedSidebarMenuItem>
        </AnimatedSidebarMenu>
      </AnimatedSidebarFooter>
      <AnimatedSidebarRail className="border-0 bg-transparent p-0" />
    </AnimatedSidebar>
  );
}
