# Runbook — Planos Recorrentes do Mercado Pago no Servix

## Regras importantes
- O trial de **14 dias** é controlado exclusivamente pelo Servix (`Business.trialEndsAt`). **Não** configurar `free_trial` nos planos do Mercado Pago.
- Nunca expor `MP_ACCESS_TOKEN` no frontend, logs ou commits.
- Não executar `sync-mp-plans.ts --apply` em produção sem autorização explícita.

## 1. Homologação (ambiente de teste)

1. Configurar variáveis de ambiente de teste:
   - `MP_ACCESS_TOKEN` (credencial de teste do vendedor no Mercado Pago)
   - `MP_WEBHOOK_SECRET`
   - `MP_TEST_PAYER_EMAIL` (comprador de teste)
   - `APP_URL` (URL pública de homologação ou túnel HTTPS)
   - `CRON_SECRET`
2. Verificar os planos locais (somente leitura):
   ```bash
   cd apps/web
   npx tsx scripts/sync-mp-plans.ts --verify
   ```
3. Criar os planos Pro e Team no ambiente de teste e salvar `mpPlanId`:
   ```bash
   npx tsx scripts/sync-mp-plans.ts --apply
   ```
4. Testar contratação real em sandbox (Pro e Team):
   - Confirmar que o checkout redireciona para o `init_point` sem alterar `Business.planId` antes da confirmação.
   - Confirmar recebimento do webhook `subscription_preapproval` (`authorized`).
   - Confirmar atualização de `Business.plan`, `Business.planId`, `Business.subscriptionStatus = ACTIVE` e `Business.mpPreapprovalId`.
   - Confirmar permissões liberadas em `/admin`.
   - Confirmar idempotência reenviando o mesmo evento.
   - Executar `POST /api/cron/reconcile-billing` com `Authorization: Bearer <CRON_SECRET>`.

## 2. Produção

1. Garantir deploy da branch aprovada na Vercel.
2. Configurar variáveis de produção na Vercel:
   - `MP_ACCESS_TOKEN` (credencial de produção)
   - `MP_WEBHOOK_SECRET`
   - `APP_URL` (domínio oficial)
   - `CRON_SECRET`
   - **Remover** `MP_TEST_PAYER_EMAIL` em produção.
3. Configurar webhook no painel do Mercado Pago apontando para:
   `https://<seu-dominio>/api/webhooks/mercadopago`
   com tópicos de **Assinaturas (preapproval)** e **Pagamentos autorizados (authorized_payments)**.
4. Conferir os planos em modo somente leitura:
   ```bash
   cd apps/web
   npx tsx scripts/sync-mp-plans.ts --verify
   ```
5. Somente após confirmação manual, criar os planos de produção e gravar `mpPlanId`:
   ```bash
   npx tsx scripts/sync-mp-plans.ts --apply
   ```
6. Realizar uma contratação controlada e validar:
   - `Business.plan`, `Business.planId`, `Business.subscriptionStatus = ACTIVE`, `Business.mpPreapprovalId`.
   - Permissões de Pro/Team no painel admin.
   - Execução de `/api/cron/reconcile-billing` e `/api/cron/subscriptions`.
