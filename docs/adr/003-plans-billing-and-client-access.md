# ADR 003 — Planos, Trial, Cobrança, Acesso do Cliente Final e Visibilidade STAFF

**Status:** Aceito  
**Data:** 2026-12-08

## Contexto
Antes de integrar convites de equipe e cobrança recorrente com Mercado Pago, é necessário definir o modelo comercial, o controle de acesso de clientes finais e as permissões padrão de profissionais `STAFF`.

## Decisões

1. **Modelo Comercial (Trial -> Free Limitado):**
   - Novos negócios iniciam com **trial de 14 dias sem cartão**, com acesso completo e tetos anti-abuso.
   - Ao final do trial sem assinatura ativa, o negócio passa para um plano **Free limitado** (1 profissional, teto mensal de agendamentos, sem equipe, financeiro/caixa ou customização de tema/logo), sem apagar dados existentes.
   - Todas as checagens de capacidade e status passam por `getEntitlements(business)` e `requireActiveBusiness()`.

2. **Cobrança Recorrente (Mercado Pago):**
   - Integração via API de Assinaturas (`preapproval` / `preapproval_plan` / `authorized_payments`), usando trial interno antes da contratação.
   - Mudanças de status dependem exclusivamente de webhooks validados (`x-signature`) + consulta ativa na API do Mercado Pago e tabela `BillingEvent` idempotente, complementados por job diário de reconciliação.

3. **Cliente Final sem Conta:**
   - Mantida a decisão do ADR 001: cliente final não possui login nem senha.
   - Rotas legadas `/b/[slug]/login` e `/b/[slug]/perfil` serão removidas/substituídas por acesso via link seguro com token enviado por e-mail (magic link).

4. **Visibilidade Padrão de `STAFF`:**
   - Por padrão, `STAFF` visualiza e altera apenas os próprios agendamentos (`memberId`), podendo ter visibilidade ampliada apenas se o `ADMIN` do negócio liberar explicitamente.
