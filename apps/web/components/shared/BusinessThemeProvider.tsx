"use client";

import { useEffect, type CSSProperties, type ReactNode } from "react";
import { buildBusinessThemeVars } from "@/lib/theme";

type Props = {
  primaryColor?: string | null;
  secondaryColor?: string | null;
  accentColor?: string | null;
  backgroundColor?: string | null;
  children: ReactNode;
};

export function BusinessThemeProvider({
  primaryColor,
  secondaryColor,
  accentColor,
  backgroundColor,
  children,
}: Props) {
  const style = buildBusinessThemeVars({
    primaryColor,
    secondaryColor,
    accentColor,
    backgroundColor,
  });

  useEffect(() => {
    const root = document.documentElement;
    const keys = Object.keys(style);

    for (const key of keys) {
      root.style.setProperty(key, style[key]);
    }

    return () => {
      for (const key of keys) {
        root.style.removeProperty(key);
      }
    };
  }, [style]);

  return (
    <div style={style as CSSProperties} className="min-h-screen bg-background text-foreground">
      {children}
    </div>
  );
}
