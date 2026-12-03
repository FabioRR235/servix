export const HEX_COLOR_REGEX = /^#[0-9a-fA-F]{6}$/;

export function isValidHexColor(color: string): boolean {
  return HEX_COLOR_REGEX.test(color);
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return [r, g, b];
}

function relativeLuminance([r, g, b]: [number, number, number]): number {
  const [rs, gs, bs] = [r, g, b].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

export function getContrastRatio(hex1: string, hex2: string): number {
  const l1 = relativeLuminance(hexToRgb(hex1));
  const l2 = relativeLuminance(hexToRgb(hex2));
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return Math.round(((lighter + 0.05) / (darker + 0.05)) * 100) / 100;
}

/**
 * Picks white (#FFFFFF) or dark (#111827) foreground for the given background hex
 * and reports whether the contrast meets WCAG AA (4.5:1).
 */
export function getAccessibleForeground(bgHex: string): {
  foreground: "#FFFFFF" | "#111827";
  ratio: number;
  meetsWcagAa: boolean;
} {
  if (!isValidHexColor(bgHex)) {
    return { foreground: "#FFFFFF", ratio: 1, meetsWcagAa: false };
  }
  const whiteRatio = getContrastRatio(bgHex, "#FFFFFF");
  const darkRatio = getContrastRatio(bgHex, "#111827");

  if (whiteRatio >= darkRatio) {
    return {
      foreground: "#FFFFFF",
      ratio: whiteRatio,
      meetsWcagAa: whiteRatio >= 4.5,
    };
  }
  return {
    foreground: "#111827",
    ratio: darkRatio,
    meetsWcagAa: darkRatio >= 4.5,
  };
}
