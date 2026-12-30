import Link from "next/link";
import { PUBLIC_FOOTER_SECTIONS } from "./PublicNavigation";

export function PublicFooter() {
  return (
    <footer className="border-t border-border/70 bg-card">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
        <div className="grid gap-8 sm:grid-cols-2 md:grid-cols-3">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm">
              <span className="font-bold text-primary">Servix</span>
              <span className="text-muted-foreground">·</span>
              <span className="text-muted-foreground">
                Agendamentos simplificados
              </span>
            </div>
            <p className="text-xs text-muted-foreground max-w-xs">
              Uma plataforma simples para encontrar estabelecimentos e organizar
              seus agendamentos.
            </p>
          </div>

          {PUBLIC_FOOTER_SECTIONS.map((section) => (
            <div key={section.title} className="space-y-3">
              <h2 className="text-sm font-semibold text-foreground">
                {section.title}
              </h2>
              <ul className="space-y-2 text-sm text-muted-foreground">
                {section.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="hover:text-primary transition"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-8 pt-6 border-t border-border/60 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-muted-foreground">
          <span>Servix · Agendamentos simplificados</span>
          <span>© {new Date().getFullYear()} Servix</span>
        </div>
      </div>
    </footer>
  );
}
