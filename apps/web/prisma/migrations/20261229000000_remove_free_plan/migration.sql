-- Fase 5: Remover concessão do plano Free sem remover histórico de pagamentos.
-- Estabelecimentos ainda com subscriptionStatus = 'FREE' passam para 'SUSPENDED'
-- (preservando BillingEvent e demais registros históricos).
UPDATE "Business"
SET "subscriptionStatus" = 'SUSPENDED'
WHERE "subscriptionStatus" = 'FREE';

-- Desativa o plano FREE no catálogo comercial (sem deletar para manter integridade histórica).
UPDATE "Plan"
SET "isActive" = false
WHERE "code" = 'FREE';
