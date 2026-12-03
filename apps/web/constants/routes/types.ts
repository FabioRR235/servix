import { LucideIcon } from "lucide-react";

export interface AppRoute {
  label: string;
  href: string;
  icon?: LucideIcon;

  /**
   * Controle futuro:
   * ADMIN
   * CLIENT
   */
  roles?: string[];

  /**
   * Sidebar visibility
   */
  hidden?: boolean;
}