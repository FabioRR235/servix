import {
  CalendarDays,
  Users,
  Scissors,
  Clock,
  Wallet,
  Boxes,
} from "lucide-react";

import { AppRoute } from "./types";

export const ADMIN_ROUTES: AppRoute[] = [
  {
    label: "Agenda",
    href: "/admin/agenda",
    icon: CalendarDays,
  },

  {
    label: "Clientes",
    href: "/admin/clientes",
    icon: Users,
  },

  {
    label: "Serviços",
    href: "/admin/servicos",
    icon: Scissors,
  },

  {
    label: "Horários",
    href: "/admin/horarios",
    icon: Clock,
  },

  {
    label: "Fechamento de Caixa",
    href: "/admin/financeiro/caixa",
    icon: Boxes,
  },
  {
    label: "Faturamento",
    href: "/admin/financeiro/faturamento",
    icon: Wallet,
  },
];