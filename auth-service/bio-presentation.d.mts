export type PresentationTheme = {
  preset: string;
  background: { type: string; from: string; to: string | null; pattern: string };
  text: string;
  accent: string;
  button: { style: string; radius: string };
  font: string;
  css_variables: Record<string, string>;
};

export type PresentationBlock = {
  id: number | string;
  type: string;
  title: string | null;
  href: string | null;
  payload: Record<string, unknown>;
};

export type BioPresentation = {
  username: string;
  display_name: string | null;
  bio: string | null;
  avatar_url: string | null;
  header?: { layout?: string; banner_url?: string | null; name_font?: string; name_color?: string | null } | null;
  social_icons: { platform: string; url: string }[];
  theme: PresentationTheme;
  blocks: PresentationBlock[];
  show_badge: boolean;
};

export function parsePresentationTheme(theme: unknown): PresentationTheme;
export function renderBioContent(page: BioPresentation, options?: { preview?: boolean }): string;
export function safePublicUrl(value: unknown, email?: boolean): string | null;
export function videoEmbed(provider: unknown, value: unknown): string | null;
