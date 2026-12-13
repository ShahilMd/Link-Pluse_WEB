import type { ComponentType, SVGProps } from "react";
import type { IconProps } from "@animate-ui/react/icons";
import { HugeiconsIcon } from "@hugeicons/react";
import type { IconSvgElement } from "@hugeicons/react";

type UIIconProps = Pick<
  SVGProps<SVGSVGElement>,
  "className" | "width" | "height" | "stroke" | "fill" | "strokeDasharray" |
  "role" | "aria-hidden" | "aria-label" | "aria-labelledby"
> & Pick<IconProps<never>, "size" | "animateOnHover" | "animate"> & { strokeWidth?: number };

export type UIIcon = ComponentType<UIIconProps>;

export function animatedIcon(Glyph: UIIcon): UIIcon {
  return function AppIcon({ size = 24, strokeWidth = 2, ...props }) {
    return (
      <Glyph
        size={size}
        strokeWidth={strokeWidth}
        aria-hidden={props["aria-label"] || props["aria-labelledby"] ? undefined : true}
        {...props}
      />
    );
  };
}

// The animation registry covers a subset of Hugeicons' free glyphs.
export function staticIcon(icon: IconSvgElement): UIIcon {
  return function AppIcon({ size = 24, strokeWidth = 2, stroke, className, ...props }) {
    delete props.animateOnHover;
    delete props.animate;
    return (
      <HugeiconsIcon
        icon={icon}
        size={size}
        strokeWidth={strokeWidth}
        color={typeof stroke === "string" ? stroke : "currentColor"}
        className={className}
        aria-hidden={props["aria-label"] || props["aria-labelledby"] ? undefined : true}
        {...props}
      />
    );
  };
}
