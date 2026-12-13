import { Check, CircleUserRound } from "@/components/icons";
import { Badge } from "@/components/ui/badge";

const layouts = [
  { id: "classic", label: "Classic", shape: "size-11 rounded-full" },
  { id: "hero", label: "Hero", shape: "h-full w-full rounded-lg [mask-image:linear-gradient(black_65%,transparent)]" },
  { id: "banner", label: "Banner", shape: "mt-5 size-9 rounded-full border-2 border-background" },
  { id: "cutout", label: "Cutout", shape: "h-full w-4/5 rounded-t-[45%] [mask-image:radial-gradient(ellipse_at_50%_45%,black_40%,transparent_77%)]" },
  { id: "shape", label: "Shape", shape: "h-12 w-full rounded-[65%_35%_46%_54%/48%_52%_48%_52%]" },
] as const;

export type BioHeaderLayout = (typeof layouts)[number]["id"];

export function BioHeaderLayoutPicker({
  value,
  onChange,
  photo,
}: {
  value: BioHeaderLayout;
  onChange: (layout: BioHeaderLayout) => void;
  photo?: string;
}) {
  return (
    <fieldset className="m-0 min-w-0 border-0 p-0">
      <legend className="mb-2 text-sm font-semibold">Photo layout</legend>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 2xl:grid-cols-5">
        {layouts.map(({ id, label, shape }) => (
          <label key={id} className="relative min-w-0">
            <input
              type="radio"
              name="bio-header-layout"
              value={id}
              checked={value === id}
              onChange={() => onChange(id)}
              className="peer sr-only"
            />
            <span className="flex h-full cursor-pointer flex-col gap-2 rounded-lg border border-border bg-background p-2 text-center transition-colors hover:border-primary peer-focus-visible:outline-2 peer-focus-visible:outline-primary peer-checked:border-primary peer-checked:bg-accent peer-disabled:cursor-not-allowed">
              <span aria-hidden="true" className="relative grid h-16 place-items-center overflow-hidden rounded-md bg-muted/60">
                {id === "banner" && (
                  <span className="absolute inset-x-0 top-0 h-8 overflow-hidden bg-primary/20">
                    {photo && <img src={photo} alt="" className="size-full object-cover object-center opacity-70" />}
                  </span>
                )}
                <span className={`relative grid place-items-center overflow-hidden bg-primary/15 text-primary ${shape}`}>
                  {photo ? <img src={photo} alt="" className="size-full object-cover" /> : <CircleUserRound size={20} />}
                </span>
              </span>
              <span className="flex min-w-0 items-center justify-center gap-1 text-xs font-medium">
                {label}
                {value === id && <Check size={14} className="shrink-0 text-primary" />}
              </span>
            </span>
          </label>
        ))}
      </div>
      <p className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <Badge variant="secondary">Coming soon</Badge>
        Hero, Banner, Cutout, and Shape are preview-only. Published pages use Classic.
      </p>
    </fieldset>
  );
}
