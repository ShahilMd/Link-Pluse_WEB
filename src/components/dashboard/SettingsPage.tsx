import { downloadResource } from "@/lib/resource-client";
import { useState } from "react";
import type { FormEvent, ReactNode } from "react";
import {
  ArrowRight,
  CheckCircle2,
  CreditCard,
  LockKeyhole,
  LogOut,
  Settings2,
  UserRound,
} from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import type { Account } from "@/lib/auth-client";
import { toast } from "@/lib/toast";
import { accountInitials } from "./navigation";
import { DEFAULT_DASHBOARD_PREFERENCES } from "./settings-model";
import type { DashboardPreferences } from "./settings-model";

type Props = {
  account?: Account;
  accountError: boolean;
  preferences: DashboardPreferences;
  onSavePreferences: (preferences: DashboardPreferences) => Promise<void>;
  onNavigate: (path: string) => void;
  onSignOut: () => void;
  signingOut: boolean;
};

function SectionHeader({
  icon,
  title,
  description,
}: {
  icon: ReactNode;
  title: string;
  description: string;
}) {
  return (
    <CardHeader className="flex flex-row items-start gap-3 px-5 sm:px-6">
      <span
        aria-hidden="true"
        className="grid size-10 shrink-0 place-items-center rounded-lg border border-[#dce5fa] bg-[#edf3ff] text-primary"
      >
        {icon}
      </span>
      <div className="space-y-1.5">
        <CardTitle
          className="font-display text-base tracking-[-0.025em]"
          role="heading"
          aria-level={2}
        >
          {title}
        </CardTitle>
        <CardDescription className="text-xs leading-5">{description}</CardDescription>
      </div>
    </CardHeader>
  );
}

export function SettingsPage({
  account,
  accountError,
  preferences,
  onSavePreferences,
  onNavigate,
  onSignOut,
  signingOut,
}: Props) {
  const [draft, setDraft] = useState(preferences);
  const [savingPreferences, setSavingPreferences] = useState(false);
  const changed =
    draft.analyticsRange !== preferences.analyticsRange ||
    draft.includeBots !== preferences.includeBots ||
    draft.smartRouting !== preferences.smartRouting;
  const { user, profile } = account ?? {};
  const plan = profile?.plan;
  const planLabel = plan
    ? plan.charAt(0).toUpperCase() + plan.slice(1) + " plan"
    : "Plan unavailable";

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!changed || savingPreferences) {
      return;
    }
    setSavingPreferences(true);
    try {
      await onSavePreferences(draft);
      toast.success("Workspace preferences saved");
    } catch (error) {
      toast.error("Could not save preferences", error instanceof Error ? error.message : "Please retry.");
    } finally {
      setSavingPreferences(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="mb-2 text-[11px] font-semibold tracking-[0.1em] uppercase text-primary">
          Your workspace
        </p>
        <h1 className="font-display text-[clamp(1.65rem,3vw,2.25rem)] font-semibold tracking-[-0.045em]">
          Settings
        </h1>
        <p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">
          Manage your account, personalize your workspace, and stay in control of your session.
        </p>
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-2">
        <Card className="gap-5 shadow-none">
          <SectionHeader
            icon={<UserRound size={20} />}
            title="Account profile"
            description="Your private identity, separate from your public bio page."
          />
          <CardContent className="space-y-5 px-5 sm:px-6">
            {user ? (
              <>
                <div className="flex items-center gap-3">
                  <span className="grid size-14 shrink-0 place-items-center rounded-xl border border-[#dce5fa] bg-[#edf3ff] font-display text-lg font-semibold text-primary">
                    {accountInitials(user.name, user.email)}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{user.name || "Creator"}</p>
                    <Badge
                      variant="outline"
                      className={
                        user.emailVerified
                          ? "mt-1 border-[#d8eee5] bg-[#edf7f4] text-[#317c60]"
                          : "mt-1 text-muted-foreground"
                      }
                    >
                      {user.emailVerified ? (
                        <>
                          <CheckCircle2 /> Verified email
                        </>
                      ) : (
                        "Email not verified"
                      )}
                    </Badge>
                  </div>
                </div>
                <Separator />
                <div className="space-y-2">
                  <label htmlFor="settings-name" className="text-sm font-medium">
                    Account name
                  </label>
                  <Input
                    id="settings-name"
                    value={user.name || ""}
                    placeholder="No name available"
                    readOnly
                    className="bg-muted/30"
                  />
                </div>
                <div className="space-y-2">
                  <label htmlFor="settings-email" className="text-sm font-medium">
                    Email address
                  </label>
                  <Input
                    id="settings-email"
                    type="email"
                    value={user.email}
                    readOnly
                    className="bg-muted/30"
                  />
                </div>
                <p className="text-xs leading-5 text-muted-foreground">
                  Account identity is managed by your sign-in service. Editing your public creator
                  name will not change your login details.
                </p>
                <p className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  Account profile editing <Badge variant="secondary">Coming soon</Badge>
                </p>
              </>
            ) : accountError ? (
              <p className="text-sm text-muted-foreground">
                Account details are unavailable. Retry the account connection above.
              </p>
            ) : (
              <div aria-label="Loading account details" className="space-y-4">
                <Skeleton className="h-14 w-48" />
                <Skeleton className="h-9 w-full" />
                <Skeleton className="h-9 w-full" />
              </div>
            )}
          </CardContent>
          <CardFooter className="flex flex-wrap gap-3 border-t border-border px-5 sm:px-6">
            <Button variant="outline" onClick={() => onNavigate("/dashboard/bio")}>
              Edit public bio <ArrowRight />
            </Button>
          </CardFooter>
        </Card>

        <Card className="gap-5 shadow-none">
          <SectionHeader
            icon={<Settings2 size={20} />}
            title="Workspace preferences"
            description="Choose the starting defaults for your creator tools."
          />
          <form onSubmit={save} className="space-y-5">
            <CardContent className="space-y-5 px-5 sm:px-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <label htmlFor="settings-range" className="text-sm font-medium">
                    Analytics date range
                  </label>
                  <p className="mt-1 text-xs leading-5 text-muted-foreground">
                    Default period when opening Analytics.
                  </p>
                </div>
                <NativeSelect
                  id="settings-range"
                  value={draft.analyticsRange}
                  onChange={(event) =>
                    setDraft((previous) => ({
                      ...previous,
                      analyticsRange: Number(
                        event.target.value,
                      ) as DashboardPreferences["analyticsRange"],
                    }))
                  }
                >
                  <NativeSelectOption value={7}>Last 7 days</NativeSelectOption>
                  <NativeSelectOption value={30}>Last 30 days</NativeSelectOption>
                  <NativeSelectOption value={90}>Last 90 days</NativeSelectOption>
                </NativeSelect>
              </div>
              <Separator />
              <label className="flex cursor-pointer items-center justify-between gap-4">
                <div>
                  <span className="text-sm font-medium">Include known bots</span>
                  <p className="mt-1 text-xs leading-5 text-muted-foreground">
                    Include identified automated traffic by default in analytics.
                  </p>
                </div>
                <input
                  type="checkbox"
                  role="switch"
                  checked={draft.includeBots}
                  onChange={(event) =>
                    setDraft((previous) => ({ ...previous, includeBots: event.target.checked }))
                  }
                  className="size-4 shrink-0 accent-primary"
                />
              </label>
              <Separator />
              <label className="flex cursor-pointer items-center justify-between gap-4">
                <div>
                  <span className="text-sm font-medium">Smart app routing</span>
                  <p className="mt-1 text-xs leading-5 text-muted-foreground">
                    Enable app routing by default for new smart links. Existing links are unchanged.
                  </p>
                </div>
                <input
                  type="checkbox"
                  role="switch"
                  checked={draft.smartRouting}
                  onChange={(event) =>
                    setDraft((previous) => ({ ...previous, smartRouting: event.target.checked }))
                  }
                  className="size-4 shrink-0 accent-primary"
                />
              </label>
            </CardContent>
            <CardFooter className="flex flex-wrap justify-between gap-2 border-t border-border px-5 sm:px-6">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setDraft({ ...DEFAULT_DASHBOARD_PREFERENCES })}
              >
                Restore defaults
              </Button>
              <Button type="submit" disabled={!changed || savingPreferences}>
                Save preferences
              </Button>
            </CardFooter>
          </form>
        </Card>

        <Card className="gap-5 shadow-none">
          <SectionHeader
            icon={<CreditCard size={20} />}
            title="Plan & billing"
            description="Your current membership on LinkPulse."
          />
          <CardContent className="space-y-4 px-5 sm:px-6">
            {!account && !accountError ? (
              <Skeleton className="h-16 w-full" />
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-[#f8f9fb] p-4">
                <div>
                  <p className="text-xs text-muted-foreground">Current plan</p>
                  <p className="mt-1 font-display text-lg font-semibold">{planLabel}</p>
                </div>
                <Badge
                  variant="outline"
                  className={
                    plan ? "border-[#dce5fa] bg-[#edf3ff] text-primary" : "text-muted-foreground"
                  }
                >
                  {plan ? "Current" : "Unavailable"}
                </Badge>
              </div>
            )}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-medium">Creator plan</p>
                <Badge variant="secondary">Coming soon</Badge>
              </div>
              <p className="text-xs leading-5 text-muted-foreground">
                Premium themes, advanced bio customization, higher link limits and CSV exports
                are planned. Paid upgrades, billing and invoices will be available later.
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="gap-5 shadow-none">
          <SectionHeader
            icon={<LockKeyhole size={20} />}
            title="Sign-in & security"
            description="Manage your current LinkPulse session."
          />
          <CardContent className="space-y-4 px-5 sm:px-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium">Current session</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Google and email magic link sign-in.
                </p>
              </div>
              <Badge
                variant="outline"
                className={
                  user ? "border-[#d8eee5] bg-[#edf7f4] text-[#317c60]" : "text-muted-foreground"
                }
              >
                {user ? "Active" : "Not available"}
              </Badge>
            </div>
            <Separator />
            <p className="text-xs leading-5 text-muted-foreground">
              Signing out ends this session and clears unsaved dashboard drafts.
            </p>
            <p className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              Account deletion <Badge variant="secondary">Coming soon</Badge>
            </p>
          </CardContent>
          <CardFooter className="border-t border-border px-5 sm:px-6">
            <Button variant="outline" disabled={!profile} onClick={() => {
              void downloadResource("/account/resource-export", "linkpulse-resource-export.json").catch((error: Error) => toast.error("Could not export account resources", error.message));
            }}>Export account resources</Button>
            <Button variant="outline" disabled={!user || signingOut} onClick={onSignOut}>
              <LogOut /> {signingOut ? "Signing out…" : "Sign out"}
            </Button>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}
