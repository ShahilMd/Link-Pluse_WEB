# LinkPulse icons

Use the named icons from `@/components/icons`. These exports use the rounded stroke set from Hugeicons. Icons in the Animate UI catalogue use the official registry components. The remaining glyphs use Hugeicons' free set directly.

Icons inherit text color and are decorative by default. Give an icon-only button an accessible label. To animate on hover for a whole control, wrap it in `AnimateIcon asChild animateOnHover` from `@animate-ui/react/icons`. The core handles the user's reduced-motion preference.

For a new animated icon, add the registry item listed on the [Animate UI Hugeicons catalogue](https://animate-ui.com/docs/icons/hugeicons) with the shadcn CLI, then expose it in `src/components/icons/index.ts`.

The registry components are distributed with LinkPulse under the [Animate UI license](animate-ui-license.md).
