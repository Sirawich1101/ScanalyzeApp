/**
 * Scanalyze brand mark (HANDOFF §6: "wordmark lockup — brand asset, ship as SVG").
 * Two-tone, unlike the single-color CustomIcon glyphs — var(--b700)/var(--mint) in the
 * source resolve to explicit primaryColor/accentColor props here, same as Icon's `color`
 * is always passed in rather than defaulted, so callers stay on theme tokens.
 * Sourced verbatim from docs/design/scanalyze-reskin.html via scripts/extract-custom-icons.mjs.
 */
import Svg, { Circle, Path } from "react-native-svg";

import { logoIcon } from "./customIconData.generated";

export interface LogoProps {
  size?: number;
  primaryColor: string;
  accentColor: string;
}

export function Logo({ size = 44, primaryColor, accentColor }: LogoProps) {
  return (
    <Svg width={size} height={size} viewBox={logoIcon.viewBox} fill="none">
      {logoIcon.children.map((child, i) => {
        const { attrs } = child;
        const resolved = Object.fromEntries(
          Object.entries(attrs).map(([k, v]) => {
            if (v === "var(--b700)") return [k, primaryColor];
            if (v === "var(--mint)") return [k, accentColor];
            return [k, v];
          })
        );
        return child.tag === "path" ? <Path key={i} {...resolved} /> : <Circle key={i} {...resolved} />;
      })}
    </Svg>
  );
}
