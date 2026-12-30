export const metadata = {
  title: "Política de Privacidade | Servix",
  description: "Como a plataforma Servix coleta, utiliza e protege dados pessoais (LGPD).",
};

export default function PrivacidadePage() {
  return (
    <article className="mx-auto max-w-3xl px-6 py-12 text-foreground">
      <div className="mb-8 space-y-2">
        <p className="text-sm text-muted-foreground">Versão 1.0 • Última atualização: 21/12/2026</p>
        <h1 className="text-3xl font-bold tracking-tight">Política de Privacidade</h1>
      </div>

      <div className="space-y-6 text-sm leading-relaxed text-muted-foreground">
        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-foreground">1. Dados Coletados</h2>
          <p>
            Coletamos apenas os dados necessários para a operação do serviço: nome, e-mail,
            telefone, dados de agendamento e informações do estabelecimento.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-foreground">2. Finalidade</h2>
          <p>
            Os dados são utilizados para autenticação, gestão de agendamentos, envio de
            notificações transacionais e processamento de assinaturas.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-foreground">3. Compartilhamento</h2>
          <p>
            Não comercializamos dados pessoais. O compartilhamento ocorre apenas com provedores
            essenciais (como gateway de pagamento e serviço de e-mail transacional) e mediante
            obrigação legal.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-foreground">4. Direitos do Titular (LGPD)</h2>
          <p>
            Você pode solicitar confirmação de tratamento, acesso, correção ou exclusão de seus
            dados pessoais pelos canais oficiais de suporte da plataforma.
          </p>
        </section>
      </div>
    </article>
  );
}
