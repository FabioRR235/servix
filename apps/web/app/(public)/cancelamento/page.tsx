export const metadata = {
  title: "Política de Assinatura e Cancelamento | Servix",
  description: "Regras de cobrança, renovação, inadimplência e cancelamento dos planos Servix.",
};

export default function CancelamentoPage() {
  return (
    <article className="mx-auto max-w-3xl px-6 py-12 text-foreground">
      <div className="mb-8 space-y-2">
        <p className="text-sm text-muted-foreground">Versão 1.0 • Última atualização: 21/12/2026</p>
        <h1 className="text-3xl font-bold tracking-tight">Política de Assinatura e Cancelamento</h1>
      </div>

      <div className="space-y-6 text-sm leading-relaxed text-muted-foreground">
        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-foreground">1. Cobrança Recorrente</h2>
          <p>
            As assinaturas são cobradas de forma recorrente por meio do Mercado Pago, conforme o
            plano selecionado no painel administrativo.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-foreground">2. Período de Tolerância</h2>
          <p>
            Em caso de falha no pagamento, o estabelecimento entra em período de tolerância de
            5 (cinco) dias corridos antes da suspensão das operações de escrita. O acesso à área
            financeira para regularização permanece disponível.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-foreground">3. Cancelamento</h2>
          <p>
            O cancelamento pode ser solicitado a qualquer momento no painel administrativo. Após o
            cancelamento, os recursos do plano pago permanecem ativos até o fim do período já
            pago.
          </p>
        </section>
      </div>
    </article>
  );
}
