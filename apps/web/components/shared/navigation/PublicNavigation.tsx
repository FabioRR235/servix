export type PublicNavLink = {
  label: string;
  href: string;
};

export const PUBLIC_HEADER_LINKS: PublicNavLink[] = [
  { label: "Entrar", href: "/login" },
  { label: "Criar conta", href: "/cadastro" },
];

export const PUBLIC_FOOTER_SECTIONS: {
  title: string;
  links: PublicNavLink[];
}[] = [
  {
    title: "Plataforma",
    links: [
      { label: "Estabelecimentos", href: "/estabelecimentos" },
      { label: "Para estabelecimentos", href: "/cadastro-negocio" },
      { label: "Painel admin", href: "/adminLogin" },
    ],
  },
  {
    title: "Institucional",
    links: [
      { label: "Termos de Uso", href: "/termos" },
      { label: "Privacidade", href: "/privacidade" },
      { label: "Assinatura e Cancelamento", href: "/cancelamento" },
    ],
  },
];

export const LEGAL_LINKS: PublicNavLink[] = [
  { label: "Termos de Uso", href: "/termos" },
  { label: "Privacidade", href: "/privacidade" },
  { label: "Assinatura e Cancelamento", href: "/cancelamento" },
];
