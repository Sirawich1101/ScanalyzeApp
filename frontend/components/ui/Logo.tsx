/**
 * Scanalyze brand mark (HANDOFF §6: "wordmark lockup — brand asset, ship as SVG").
 * Two-tone, unlike the single-color CustomIcon glyphs — var(--b700)/var(--mint) in the
 * source resolve to explicit primaryColor/accentColor props here, same as Icon's `color`
 * is always passed in rather than defaulted, so callers stay on theme tokens.
 * Sourced verbatim from docs/design/scanalyze-reskin.html via scripts/extract-custom-icons.mjs.
 *
 * The reskin's own markup switches the wordmark's font-family to the Thai face when the
 * artboard is Thai (var(--th)) — but a brand wordmark must never localize, it's a proper
 * noun in every language. Fixed here at the component level (hardcoded "System"/Latin bold,
 * never useType()/language-driven) so every lockup call site gets this for free and the
 * bug can't recur by someone reaching for type("largeTitle") on a screen-by-screen basis.
 */
import { Text, View } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";

import { logoIcon } from "./customIconData.generated";

export interface LogoWordmarkStyle {
  fontSize: number;
  letterSpacing: number;
  /** Pulls the wordmark toward the icon — the reskin's lockups all overlap slightly. */
  marginLeft: number;
  gap: number;
}

export interface LogoProps {
  size?: number;
  primaryColor: string;
  accentColor: string;
  /** Renders the full icon+wordmark lockup instead of just the icon mark. */
  wordmark?: LogoWordmarkStyle;
}

export function Logo({ size = 44, primaryColor, accentColor, wordmark }: LogoProps) {
  const icon = (
    <Svg width={size} height={size} viewBox={logoIcon.viewBox} fill="none">
      {logoIcon.children.map((child, i) => {
        const { attrs } = child;
        const resolved = Object.fromEntries(
          Object.entries(attrs).map(([k, v]) => {
            // Generated SVG attributes use kebab-case; RN/React props use camelCase.
            const key = k.replace(/-([a-z])/g, (_match, letter: string) => letter.toUpperCase());
            if (v === "var(--b700)") return [key, primaryColor];
            if (v === "var(--mint)") return [key, accentColor];
            return [key, v];
          })
        );
        return child.tag === "path" ? <Path key={i} {...resolved} /> : <Circle key={i} {...resolved} />;
      })}
    </Svg>
  );

  if (!wordmark) return icon;

  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: wordmark.gap }}>
      {icon}
      <Text
        style={{
          fontFamily: "System",
          fontWeight: "700",
          fontSize: wordmark.fontSize,
          lineHeight: wordmark.fontSize,
          letterSpacing: wordmark.letterSpacing,
          marginLeft: wordmark.marginLeft,
          color: primaryColor,
        }}
      >
        Scan
        <Text style={{ color: accentColor }}>alyze</Text>
      </Text>
    </View>
  );
}
