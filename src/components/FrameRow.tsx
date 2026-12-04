import type { ReactNode } from "react";

/** Shared page rail. The gutters and content are adjacent, softly rounded cells. */
export function FrameRow({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`frame-row ${className}`}>
      <div className="frame-cell">{children}</div>
    </div>
  );
}
