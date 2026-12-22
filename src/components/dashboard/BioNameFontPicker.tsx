import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/motion/select";
import { bioNameFonts } from "./bio-name-style";
import type { BioNameStyle } from "./bio-name-style";

export function BioNameFontPicker({ value, name, onChange }: {
  value: BioNameStyle["font"];
  name: string;
  onChange: (font: BioNameStyle["font"]) => void;
}) {
  const selected = bioNameFonts.find((font) => font.id === value) ?? bioNameFonts[0];
  const sample = name.trim() || "Your display name";

  return (
    <div className="grid content-start gap-2">
      <link rel="stylesheet" href="/bio-theme.css" precedence="default" />
      <span className="text-sm font-medium">Display name font</span>
      <Select
        value={selected.id}
        onValueChange={(value) => {
          const font = bioNameFonts.find(({ id }) => id === value);
          if (font) onChange(font.id);
        }}
        className="bio-name-font-select min-w-0"
      >
        <SelectTrigger ariaLabel={`Display name font: ${selected.label}`}>
          <span className="min-w-0 flex-1" style={{ fontFamily: selected.family || undefined }}>
            <SelectValue />
          </span>
        </SelectTrigger>
        <SelectContent className="max-h-[min(18rem,38dvh)] overflow-y-auto overscroll-contain">
          {bioNameFonts.map((font) => (
            <SelectItem key={font.id} value={font.id} textValue={font.label} className="min-h-12">
              <span className="min-w-0 text-left">
                <span className="block truncate text-xs text-muted-foreground">{font.label}</span>
                <span aria-hidden="true" className="block truncate text-base" style={{ fontFamily: font.family || undefined }}>{sample}</span>
              </span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
