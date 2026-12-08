# ADR 002 — Migração para PostgreSQL (Neon), Storage R2 e E-mail Transacional

**Status:** Aceito  
**Data:** 2026-12-08  
**Substitui parcialmente:** ADR 001 (itens 1 e 5)

## Contexto
A preparação para produção em ambiente serverless (Vercel) e a necessidade de garantias fortes contra dupla reserva e abuso exigiram revisão da infraestrutura definida no ADR 001.

## Decisões

1. **Banco de Dados: PostgreSQL (Neon):**
   - Substituir MySQL 8 por **PostgreSQL** (Neon em produção/staging e Postgres 16 no `docker-compose.yml` local).
   - Usar `DATABASE_URL` (conexão com pooler) em runtime e `DIRECT_URL` (conexão direta) para migrations (`prisma migrate`).
   - Garantir prevenção de dupla reserva no próprio banco via `btree_gist` + `EXCLUDE USING gist` em `appointments` (`memberId` + `tsrange("startsAt", "endsAt")` para status ativos), combinada com transação `Serializable` e retry para `P2034`.

2. **Storage de Imagens: Cloudflare R2:**
   - Substituir escrita em disco local (`public/uploads/logos`) por `StorageProvider` apontando para **Cloudflare R2** (compatível com S3).
   - Armazenar a chave do objeto (`logoKey`) no banco em vez da URL completa, validando magic bytes (PNG, JPEG, WebP) e removendo o objeto anterior ao atualizar.

3. **E-mail Transacional: Resend + Outbox:**
   - Usar **Resend** via API/SDK oficial com domínio próprio verificado (SPF/DKIM).
   - Toda emissão transacional grava primeiro em `EmailOutbox`, sendo processada de forma assíncrona com retentativas para não acoplar disponibilidade de cadastro/agendamento à latência ou falha do provedor.
