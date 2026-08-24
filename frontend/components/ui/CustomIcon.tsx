/**
 * Renders the 4 icons HANDOFF §6 calls out as "not in SF Symbols 6" — drawn as
 * custom vectors matching SF geometry, sourced verbatim from docs/design/scanalyze-reskin.html
 * via scripts/extract-custom-icons.mjs (see customIconData.generated.ts).
 *
 * Single-color glyphs only (stroke/fill both resolve to the `color` prop, same
 * contract as Icon's SF Symbols) — the two-tone brand mark (i-logo) is Logo.tsx instead.
 */
import Svg, { Circle, Path } from "react-native-svg";

import { customIcons, type CustomIconElement } from "./customIconData.generated";

export type CustomIconName = keyof typeof customIcons;

export interface CustomIconProps {
  name: CustomIconName;
  size?: number;
  color: string;
}

export function CustomIcon({ name, size = 24, color }: CustomIconProps) {
  const icon = customIcons[name];

  return (
    <Svg
      width={size}
      height={size}
      viewBox={icon.viewBox}
      fill="none"
      stroke={icon.stroke ? color : undefined}
      strokeWidth={icon.strokeWidth ?? undefined}
      strokeLinecap={icon.strokeLinecap as "round" | undefined}
      strokeLinejoin={icon.strokeLinejoin as "round" | undefined}
    >
      {icon.children.map((child, i) => (
        <IconElement key={i} element={child} color={color} />
      ))}
    </Svg>
  );
}

function IconElement({ element, color }: { element: CustomIconElement; color: string }) {
  const { attrs } = element;
  // "currentColor" in the source SVG resolves to the icon's color prop; every
  // other attr (d, cx/cy/r, stroke="none" for filled dots, …) passes through as-is.
  const resolved = Object.fromEntries(
    Object.entries(attrs).map(([k, v]) => [k, v === "currentColor" ? color : v])
  );

  if (element.tag === "path") return <Path {...resolved} />;
  return <Circle {...resolved} />;
}
