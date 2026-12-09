# ADR 001 — Decisões de Arquitetura Multi-Tenant (Servix)

**Status:** Aceito  
**Data:** 2026-12-02

## Contexto
O Servix está evoluindo de um sistema single-tenant com mocks para uma plataforma multi-negócios (MVP com usuários reais), atendendo tanto prestadores solo quanto negócios com equipe.

## Decisões

1. **Banco de Dados:**
   - **MySQL 8** (conforme `docker-compose.yml` e `apps/web/prisma/schema.prisma`).
   - Como MySQL não possui `exclusion constraints` com `tstzrange`/`btree_gist` do Postgres, a prevenção de dupla reserva (M3) será garantida via transação (`$transaction`) com leitura/bloqueio adequado e validação de conflito de horários no servidor.

2. **Autenticação (M2):**
   - **Auth.js (NextAuth v5)** com provedor `Credentials` e sessão via JWT em cookie `httpOnly` (`SameSite=Lax`, `Secure` em produção).
   - O cadastro de prestador/negócio será feito via endpoint dedicado (`/api/auth/register`) que cria `User`, `Business` e `BusinessMember` (`ADMIN`) em uma única transação Prisma, seguido de login via Auth.js.

3. **Roteamento Público por Negócio (M3):**
   - Prefixo **`/b/{slug}`** (ex.: `/b/studio-ana/agendar`), evitando colisão com rotas reservadas (`/admin`, `/api`, `/login`, etc.) e dispensando configuração de DNS wildcard no MVP.

4. **Modelo de Cliente Final (M3 / M4):**
   - **`Client` por negócio sem login**: o agendamento público identifica/cria o cliente por negócio usando telefone e e-mail.
   - Para avaliação de atendimentos concluídos (M4), será usado um token/identificador seguro vinculado ao agendamento/cliente sem exigir criação de senha pelo cliente final.

5. **Storage de Logo (M5):**
   - **Storage local/relativo** (`public/uploads/logos/...` ou rota dedicada) na fase inicial, atrás de uma interface de upload desacoplada para facilitar migração futura para Vercel Blob, S3/R2 ou Cloudinary.
