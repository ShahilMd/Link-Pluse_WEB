import { useRef, useState } from "react";
import type { FormEvent } from "react";
import { FolderKanban, X } from "@/components/icons";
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
import { Separator } from "@/components/ui/separator";
import { BrandSpinner } from "@/components/ui/brand-loader";
import { toast } from "@/lib/toast";
import { membershipChanges, validateCampaignName } from "./campaigns-model";
import type { CampaignMembershipChanges, CampaignOut } from "@/lib/campaigns-client";
import { CampaignLinkPicker } from "./CampaignLinkPicker";
export function CampaignEditor({
  campaign,
  campaigns,
  busy,
  blocked,
  onSave,
  onClose,
}: {
  campaign?: CampaignOut;
  campaigns: CampaignOut[];
  busy: boolean;
  blocked: boolean;
  onSave: (name: string, changes: CampaignMembershipChanges) => Promise<void>;
  onClose: () => void;
}) {
  const [name, setName] = useState(campaign?.name ?? "");
  const [invalid, setInvalid] = useState(false);
  const [edits, setEdits] = useState(new Map<number, boolean>());
  const nameInput = useRef<HTMLInputElement>(null);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = validateCampaignName(name, campaigns, campaign?.id);
    if (!result.ok) {
      setInvalid(true);
      toast.error("Check your campaign name", result.message);
      nameInput.current?.focus();
      return;
    }
    if (blocked) {
      return;
    }
    void onSave(result.name, membershipChanges(edits));
  }
  return (
    <Card className="gap-0 overflow-hidden border-[#dce5fa] py-0 shadow-none">
      <CardHeader className="flex flex-row items-start justify-between gap-3 border-b border-border bg-[#fbfcff] px-4 py-5 sm:px-6">
        <div className="flex min-w-0 items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-[10px] border border-[#d8e5ff] bg-[#edf3ff] text-primary">
            <FolderKanban size={20} />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <CardTitle className="font-display text-lg tracking-tight">
                {campaign ? "Edit campaign" : "Create a campaign"}
              </CardTitle>
              <Badge variant="outline" className="border-[#d8e4ff] text-primary">
                Live campaign
              </Badge>
            </div>
            <CardDescription className="mt-1.5 text-xs leading-5">
              Give your links a shared purpose, from a product launch to your next creator
              collaboration.
            </CardDescription>
          </div>
        </div>
        <Button
          size="icon-sm"
          variant="ghost"
          aria-label="Close campaign editor"
          disabled={busy}
          onClick={onClose}
        >
          <X />
        </Button>
      </CardHeader>
      <form noValidate onSubmit={submit} aria-busy={busy}>
        <CardContent className="px-4 py-5 sm:px-6">
          <fieldset disabled={blocked} className="m-0 min-w-0 space-y-5 border-0 p-0">
            <div className="space-y-2">
              <label
                htmlFor="campaign-name"
                className="flex items-center justify-between gap-2 text-sm font-semibold"
              >
                Campaign name{" "}
                <span className="text-xs font-normal text-muted-foreground">{name.length}/80</span>
              </label>
              <Input
                ref={nameInput}
                id="campaign-name"
                required
                maxLength={80}
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  setInvalid(false);
                }}
                aria-invalid={invalid}
                placeholder="e.g. December content launch"
                className="h-11"
              />
              <p className="text-xs leading-5 text-muted-foreground">
                Use a recognizable name. Each campaign name must be unique in your workspace.
              </p>
            </div>
            <Separator />
            <CampaignLinkPicker
              campaignId={campaign?.id}
              campaigns={campaigns}
              edits={edits}
              onChange={setEdits}
            />
          </fieldset>
        </CardContent>
        <CardFooter className="flex flex-wrap justify-between gap-3 border-t border-border bg-[#fbfcff] px-4 py-4 sm:px-6">
          <p className="text-xs text-muted-foreground">Changes are saved to your account.</p>
          <div className="flex gap-2">
            <Button disabled={busy} variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button disabled={blocked} type="submit">
              {busy ? (
                <>
                  <BrandSpinner size="sm" /> Saving…
                </>
              ) : campaign ? (
                "Save changes"
              ) : (
                "Create campaign"
              )}
            </Button>
          </div>
        </CardFooter>
      </form>
    </Card>
  );
}
