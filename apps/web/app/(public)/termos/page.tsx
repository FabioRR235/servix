import Link from "next/link";

export const metadata = {
  title: "Termos de Uso | Servix",
  description: "Termos e condições gerais de uso da plataforma Servix.",
};

export default function TermosDeUsoPage() {
  return (
    <article className="mx-auto max-w-3xl px-6 py-12 text-foreground">
      <div className="mb-8 space-y-2">
        <p className="text-sm text-muted-foreground">Versão 1.0 • Última atualização: 21/12/2026</p>
        <h1 className="text-3xl font-bold tracking-tight">Termos de Uso</h1>
      </div>

      <div className="space-y-6 text-sm leading-relaxed text-muted-foreground">
        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-foreground">1. Objeto</h2>
          <p>
            Estes Termos de Uso regulam o acesso e a utilização da plataforma Servix, destinada
            à gestão de agendamentos, clientes, equipe e faturamento de estabelecimentos de
            serviços.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-foreground">2. Cadastro e Responsabilidades</h2>
          <p>
            O usuário é responsável pela veracidade dos dados fornecidos no cadastro, pela guarda
            de suas credenciais de acesso e pelas ações realizadas sob sua conta.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-foreground">3. Uso da Plataforma</h2>
          <p>
            É vedado utilizar a plataforma para fins ilícitos, tentar burlar controles de
            segurança ou acessar dados de outros estabelecimentos.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-foreground">4. Planos e Assinaturas</h2>
          <p>
            Os planos pagos seguem a{" "}
            <Link href="/cancelamento" className="text-primary underline">
              Política de Assinatura e Cancelamento
            </Link>
            . A inadimplência após o período de tolerância poderá resultar na suspensão do acesso
            às operações de escrita até a regularização.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-foreground">5. Privacidade e Dados</h2>
          <p>
            O tratamento de dados pessoais é regido pela nossa{" "}
            <Link href="/privacidade" className="text-primary underline">
              Política de Privacidade
            </Link>
            , em conformidade com a LGPD (Lei nº 13.709/2018).
          </p>
        </section>
      </div>
    </article>
  );
}
