export const bioNameFonts = [
  { id: "theme", label: "Theme font", family: "" },
  { id: "geist", label: "Geist", family: "Geist, system-ui, sans-serif" },
  { id: "manrope", label: "Manrope", family: "Manrope, system-ui, sans-serif" },
  { id: "serif", label: "Georgia", family: "Georgia, serif" },
  { id: "mono", label: "Monospace", family: "ui-monospace, monospace" },
] as const;

export type BioNameStyle = { font: (typeof bioNameFonts)[number]["id"]; color?: string };
