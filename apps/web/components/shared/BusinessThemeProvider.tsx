import type { CSSProperties, ReactNode } from "react";
import { getAccessibleForeground, isValidHexColor } from "@/lib/theme";

type Props = {
  primaryColor?: string | null;
  secondaryColor?: string | null;
  accentColor?: string | null;
  children: ReactNode;
};

export function BusinessThemeProvider({
  primaryColor,
  secondaryColor,
  accentColor,
  children,
}: Props) {
  const style: Record<string, string> = {};

  if (primaryColor && isValidHexColor(primaryColor)) {
    style["--primary"] = primaryColor;
    style["--ring"] = primaryColor;
    style["--primary-foreground"] = getAccessibleForeground(primaryColor).foreground;
  }

  if (secondaryColor && isValidHexColor(secondaryColor)) {
    style["--secondary"] = secondaryColor;
    style["--secondary-foreground"] = getAccessibleForeground(secondaryColor).foreground;
  }

  if (accentColor && isValidHexColor(accentColor)) {
    style["--accent"] = accentColor;
    style["--accent-foreground"] = getAccessibleForeground(accentColor).foreground;
  }

  return (
    <div style={style as CSSProperties} className="min-h-screen">
      {children}
    </div>
  );
}
