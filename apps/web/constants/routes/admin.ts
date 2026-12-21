import {
  CalendarDays,
  Users,
  Scissors,
  Clock,
  Wallet,
  Boxes,
  Settings,
  UserPlus,
  UserCog,
  CreditCard,
} from "lucide-react";

import { AppRoute } from "./types";

export const ADMIN_ROUTES: AppRoute[] = [
  {
    label: "Agenda",
    href: "/admin/agenda",
    icon: CalendarDays,
    roles: ["ADMIN", "STAFF"],
  },

  {
    label: "Clientes",
    href: "/admin/clientes",
    icon: Users,
    roles: ["ADMIN", "STAFF"],
  },

  {
    label: "Serviços",
    href: "/admin/servicos",
    icon: Scissors,
    roles: ["ADMIN"],
  },

  {
    label: "Horários",
    href: "/admin/horarios",
    icon: Clock,
    roles: ["ADMIN", "STAFF"],
  },

  {
    label: "Fechamento de Caixa",
    href: "/admin/financeiro/caixa",
    icon: Boxes,
    roles: ["ADMIN"],
  },
  {
    label: "Faturamento",
    href: "/admin/financeiro/faturamento",
    icon: Wallet,
    roles: ["ADMIN"],
  },
  {
    label: "Plano e Assinatura",
    href: "/admin/plano",
    icon: CreditCard,
    roles: ["ADMIN"],
  },
  {
    label: "Configurações",
    href: "/admin/configuracoes",
    icon: Settings,
    roles: ["ADMIN"],
  },
  {
    label: "Equipe",
    href: "/admin/equipe",
    icon: UserPlus,
    roles: ["ADMIN"],
  },
  {
    label: "Usuário Admin",
    href: "/admin/usuario",
    icon: UserCog,
    roles: ["ADMIN", "STAFF"],
  },
];