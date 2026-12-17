import { downloadResource } from "@/lib/resource-client";
import { toast as downloadToast } from "@/lib/toast";
import {
  Check,
  Copy,
  Globe2,
  Link2,
  LockKeyhole,
  Pause,
  Pencil,
  Play,
  Smartphone,
  Trash2,
} from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { BrandSpinner } from "@/components/ui/brand-loader";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { LinkListRow } from "./smart-links-model";

export type LinkPendingAction = { kind: "save" | "delete" | "status"; id?: string };

type Props = {
  rows: LinkListRow[];
  preview: boolean;
  loading: boolean;
  busy: boolean;
  removeId: string | null;
  copiedId: string | null;
  pendingAction: LinkPendingAction | null;
  setRemoveId: (id: string | null) => void;
  startEditor: (id: string) => void;
  copyDestination: (row: LinkListRow) => Promise<void>;
  deleteRow: (row: LinkListRow) => Promise<void>;
  toggleRowStatus: (row: LinkListRow) => Promise<void>;
};

const updatedDate = new Intl.DateTimeFormat("en", {
  timeZone: "Asia/Kolkata",
  month: "short",
  day: "numeric",
  year: "numeric",
});

export function SmartLinkTable({
  rows,
  preview,
  loading,
  busy,
  removeId,
  copiedId,
  pendingAction,
  setRemoveId,
  startEditor,
  copyDestination,
  deleteRow,
  toggleRowStatus,
}: Props) {
  return (
    <div aria-busy={!preview && loading} className="min-w-0">
      <Table
        className="min-w-[850px]"
        aria-label={preview ? "Example smart links" : "Your smart links"}
      >
        <TableHeader className="bg-[#fafbfc]">
          <TableRow className="hover:bg-transparent">
            <TableHead className="w-[37%] px-4 text-xs text-muted-foreground sm:px-5">
              Link
            </TableHead>
            <TableHead className="text-xs text-muted-foreground">Routing</TableHead>
            <TableHead className="text-xs text-muted-foreground">Status</TableHead>
            <TableHead className="text-xs text-muted-foreground">Clicks (30d)</TableHead>
            <TableHead className="text-xs text-muted-foreground">Updated</TableHead>
            <TableHead className="pr-4 text-right text-xs text-muted-foreground sm:pr-5">
              Actions
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.id}>
              <TableCell className="max-w-[340px] px-4 py-4 sm:px-5">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="grid size-9 shrink-0 place-items-center rounded-lg border border-[#e1e7f2] bg-[#f5f8ff] text-primary">
                    <Link2 size={17} />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold" title={row.title}>
                      {row.title}
                    </p>
                    <p
                      className="mt-1 truncate text-xs font-medium text-primary"
                      title={row.shortLabel}
                    >
                      {row.shortLabel}
                    </p>
                    <p
                      className="mt-0.5 truncate text-[11px] text-muted-foreground"
                      title={row.destination}
                    >
                      {row.destination}
                    </p>
                  </div>
                </div>
              </TableCell>
              <TableCell>
                <Badge
                  variant="outline"
                  className={
                    row.smart
                      ? "border-[#d8e4ff] bg-[#f1f6ff] text-primary"
                      : "bg-white text-muted-foreground"
                  }
                >
                  {row.smart ? <Smartphone /> : <Globe2 />}
                  {row.smart ? "Smart" : "Web"}
                </Badge>
              </TableCell>
              <TableCell>
                <Badge
                  variant="secondary"
                  className={
                    row.status === "active"
                      ? "bg-[#edf7f0] text-[#15803d]"
                      : row.status === "disabled"
                        ? "bg-[#f2f2f3] text-[#666]"
                        : "bg-[#fff6e6] text-[#9a6419]"
                  }
                >
                  <span className="size-1.5 rounded-full bg-current" />
                  {row.status === "active"
                    ? "Active"
                    : row.status === "disabled"
                      ? "Disabled"
                      : "Draft"}
                </Badge>
              </TableCell>
              <TableCell className="text-muted-foreground tabular-nums">
                {row.clicks === undefined ? "—" : row.clicks.toLocaleString()}
              </TableCell>
              <TableCell className="text-xs text-muted-foreground">
                {updatedDate.format(new Date(row.date))}
              </TableCell>
              <TableCell className="pr-4 sm:pr-5">
                {row.source === "live" ? (
                  <div className="flex items-center justify-end gap-1">
                    {removeId === row.id ? (
                      <>
                        <Button
                          variant="destructive"
                          size="sm"
                          disabled={busy || loading}
                          onClick={() => void deleteRow(row)}
                        >
                          {pendingAction?.kind === "delete" && pendingAction.id === row.id ? (
                            <>
                              <BrandSpinner size="sm" /> Deleting…
                            </>
                          ) : (
                            "Delete link"
                          )}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={busy}
                          onClick={() => setRemoveId(null)}
                        >
                          Cancel
                        </Button>
                      </>
                    ) : (
                      <>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          title="Copy short URL"
                          aria-label={`Copy short URL for ${row.title}`}
                          onClick={() => void copyDestination(row)}
                        >
                          {copiedId === row.id ? <Check /> : <Copy />}
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => void downloadResource(`/links/${row.id}/qr.png`, `link-${row.id}-qr.png`).catch((error: Error) => downloadToast.error("Could not download QR code", error.message))}>
                          QR
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          disabled={busy || loading}
                          title="Edit link"
                          aria-label={`Edit ${row.title}`}
                          onClick={() => startEditor(row.id)}
                        >
                          <Pencil />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          disabled={busy || loading}
                          title={row.status === "active" ? "Deactivate" : "Activate"}
                          aria-busy={
                            pendingAction?.kind === "status" && pendingAction.id === row.id
                          }
                          aria-label={`${row.status === "active" ? "Deactivate" : "Activate"} ${row.title}`}
                          onClick={() => void toggleRowStatus(row)}
                        >
                          {pendingAction?.kind === "status" && pendingAction.id === row.id ? (
                            <BrandSpinner size="sm" />
                          ) : row.status === "active" ? (
                            <Pause />
                          ) : (
                            <Play />
                          )}
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          disabled={busy || loading}
                          title="Delete link"
                          aria-label={`Delete ${row.title}`}
                          onClick={() => setRemoveId(row.id)}
                          className="hover:text-destructive"
                        >
                          <Trash2 />
                        </Button>
                      </>
                    )}
                  </div>
                ) : (
                  <div className="flex items-center justify-end gap-1.5 text-xs text-muted-foreground">
                    <LockKeyhole size={14} /> Read-only
                  </div>
                )}
              </TableCell>
            </TableRow>
          ))}
          {!rows.length && (
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={6} className="p-0" />
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
}
