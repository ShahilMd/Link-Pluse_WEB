import { cn } from "@/lib/utils";

// Monogram contours from public/logo.svg.
const MONOGRAM_OUTLINE = "M160 66 H190 V238 C190 253 194 266 201 274 C201 210 250 156 310 156 C372 156 422 207 422 270 C422 333 372 384 310 384 C292 384 275 380 260 372 V402 C260 427 242 446 219 446 H200 V353 C153 328 122 288 122 238 V114 C122 87 139 66 160 66 Z";
const MONOGRAM_COUNTER = "M310 214 A56 56 0 1 0 310 326 A56 56 0 1 0 310 214 Z";

export function BrandSpinner({ size = "md", className }: { size?: "sm" | "md" | "lg"; className?: string }) {
  const sizes = { sm: "size-5", md: "size-16", lg: "size-24" };
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="88 36 368 440"
      fill="none"
      stroke={size === "sm" ? "currentColor" : "#1478f0"}
      strokeWidth={size === "sm" ? 28 : 17}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("block shrink-0", sizes[size], className)}
      data-slot="brand-spinner"
    >
      <g className="opacity-20 motion-reduce:opacity-100">
        <path d={MONOGRAM_OUTLINE} />
        <path d={MONOGRAM_COUNTER} />
      </g>
      <path
        d={MONOGRAM_OUTLINE}
        pathLength={100}
        strokeDasharray="24 76"
        className="motion-safe:animate-linkpulse-trace motion-reduce:hidden"
      />
    </svg>
  );
}

type LoaderProps = {
  variant?: "page" | "section" | "inline";
  label?: string;
  className?: string;
};

export function BrandLoader({ variant = "section", label = "Loading…", className }: LoaderProps) {
  if (variant === "inline") {
    return (
      <span role="status" className={cn("inline-flex items-center text-muted-foreground", className)}>
        <BrandSpinner size="sm" />
        <span className="sr-only">{label}</span>
      </span>
    );
  }

  return (
    <div role="status" className={cn(
      "flex items-center justify-center px-5 py-8",
      variant === "page" ? "min-h-dvh bg-[#f8f9fb]" : "min-h-[260px]",
      className,
    )}>
      <BrandSpinner size={variant === "page" ? "lg" : "md"} />
      <span className="sr-only">{label}</span>
    </div>
  );
}
