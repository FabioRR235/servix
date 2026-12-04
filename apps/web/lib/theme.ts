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

function mixHex(hex1: string, hex2: string, weight: number): string {
  const [r1, g1, b1] = hexToRgb(hex1);
  const [r2, g2, b2] = hexToRgb(hex2);
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  const r = clamp(r1 * (1 - weight) + r2 * weight);
  const g = clamp(g1 * (1 - weight) + g2 * weight);
  const b = clamp(b1 * (1 - weight) + b2 * weight);
  return `#${[r, g, b].map((c) => c.toString(16).padStart(2, "0")).join("")}`;
}

export type BusinessThemeInput = {
  primaryColor?: string | null;
  secondaryColor?: string | null;
  accentColor?: string | null;
  backgroundColor?: string | null;
};

export function buildBusinessThemeVars({
  primaryColor,
  secondaryColor,
  accentColor,
  backgroundColor,
}: BusinessThemeInput): Record<string, string> {
  const vars: Record<string, string> = {};

  if (primaryColor && isValidHexColor(primaryColor)) {
    const fg = getAccessibleForeground(primaryColor).foreground;
    vars["--primary"] = primaryColor;
    vars["--ring"] = primaryColor;
    vars["--primary-foreground"] = fg;
    vars["--sidebar-primary"] = primaryColor;
    vars["--sidebar-primary-foreground"] = fg;
  }

  if (secondaryColor && isValidHexColor(secondaryColor)) {
    vars["--secondary"] = secondaryColor;
    vars["--secondary-foreground"] = getAccessibleForeground(secondaryColor).foreground;
  }

  if (accentColor && isValidHexColor(accentColor)) {
    vars["--accent"] = accentColor;
    vars["--accent-foreground"] = getAccessibleForeground(accentColor).foreground;
  }

  if (backgroundColor && isValidHexColor(backgroundColor)) {
    const fg = getAccessibleForeground(backgroundColor).foreground;
    const isDark = fg === "#FFFFFF";

    vars["--background"] = backgroundColor;
    vars["--foreground"] = fg;
    vars["--sidebar"] = backgroundColor;
    vars["--sidebar-foreground"] = fg;

    if (isDark) {
      vars["--card"] = mixHex(backgroundColor, "#FFFFFF", 0.08);
      vars["--card-foreground"] = "#FFFFFF";
      vars["--popover"] = mixHex(backgroundColor, "#FFFFFF", 0.1);
      vars["--popover-foreground"] = "#FFFFFF";
      vars["--muted"] = mixHex(backgroundColor, "#FFFFFF", 0.12);
      vars["--muted-foreground"] = "#CBD5E1";
      vars["--border"] = mixHex(backgroundColor, "#FFFFFF", 0.16);
      vars["--input"] = mixHex(backgroundColor, "#FFFFFF", 0.16);
    } else {
      vars["--card"] = "#FFFFFF";
      vars["--card-foreground"] = "#111827";
      vars["--popover"] = "#FFFFFF";
      vars["--popover-foreground"] = "#111827";
      vars["--muted"] = mixHex(backgroundColor, "#111827", 0.05);
      vars["--muted-foreground"] = "#4B5563";
      vars["--border"] = mixHex(backgroundColor, "#111827", 0.12);
      vars["--input"] = mixHex(backgroundColor, "#111827", 0.12);
    }
  }

  return vars;
}
