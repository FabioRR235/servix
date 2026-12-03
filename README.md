# Beluxis — Web

Frontend do sistema de agendamento Beluxis. Permite que clientes agendem serviços de beleza e que administradores gerenciem agenda, clientes, serviços e financeiro.

---

## Stack

| Camada | Tecnologia |
|---|---|
| Framework | Next.js 16 (App Router) |
| UI | React 19 + Tailwind CSS v4 + shadcn/ui + Radix UI |
| Estado servidor | TanStack Query v5 |
| Estado cliente | Zustand v5 |
| Formulários | React Hook Form + Zod |
| HTTP | Axios |
| Datas | date-fns + react-day-picker |
| Gráficos | Recharts |
| Toasts | Sonner |
| Ícones | Lucide React |
| Linguagem | TypeScript 5 |

---

## Pré-requisitos

- Node.js 20+
- npm, yarn, pnpm ou bun

---

## Configuração

**1. Clone o repositório e acesse a pasta:**

```bash
git clone https://github.com/FabioRR235/beluxis-repo.git
cd apps/web
```

**2. Instale as dependências:**

```bash
npm install
```

**3. Configure as variáveis de ambiente:**

```bash
cp .env.example .env.local
```

Edite o `.env.local` com os valores do seu ambiente:

```env
NEXT_PUBLIC_API_URL=http://localhost:3333
```

**4. Rode o servidor de desenvolvimento:**

```bash
npm run dev:web
```

Acesse [http://localhost:3000](http://localhost:3000).

---

## Scripts

```bash
npm run dev:web      # servidor de desenvolvimento
npm run build    # build de produção
npm run start    # servidor de produção
npm run lint     # ESLint
```

---

## Estrutura de pastas

```
apps/web/
├── app/
│   ├── (cliente)/           # Fluxo do cliente (/ , /login, /agendar, /perfil, /avaliacao)
│   │   ├── layout.tsx       # BottomNav
│   │   ├── page.tsx         # Boas-vindas
│   │   ├── login/
│   │   ├── agendar/
│   │   │   └── confirmacao/
│   │   ├── perfil/
│   │   └── avaliacao/
│   ├── admin/               # Fluxo admin (/admin/*)
│   │   ├── layout.tsx       # AdminLayout (Sidebar + Header)
│   │   ├── agenda/          # Dashboard
│   │   ├── clientes/
│   │   ├── servicos/
│   │   ├── horarios/
│   │   └── caixa/
│   ├── layout.tsx           # Root layout (Providers + Toaster)
│   └── globals.css
│
├── components/
│   ├── shared/              # Componentes de domínio e layout
│   │   ├── status-badge.tsx
│   │   ├── avatar.tsx
│   │   ├── price-tag.tsx
│   │   ├── empty-state.tsx
│   │   ├── error-state.tsx
│   │   ├── loading.tsx
│   │   ├── horario-slot.tsx
│   │   ├── sidebar-nav.tsx
│   │   ├── sidebar.tsx
│   │   ├── admin-header.tsx
│   │   ├── admin-layout.tsx
│   │   ├── bottom-nav.tsx
│   │   └── providers.tsx
│   └── ui/                  # Componentes shadcn/ui
│
├── store/
│   ├── agendamento.store.ts # Estado do fluxo de agendamento
│   └── auth.store.ts        # Estado de autenticação (persistido)
│
├── hooks/
│   └── use-debounce.ts
│
├── lib/
│   ├── axios.ts             # Cliente HTTP configurado
│   ├── query-client.ts      # Configuração do TanStack Query
│   └── utils.ts             # cn() helper
│
└── types/
    └── index.ts             # Tipos de domínio (Cliente, Servico, Agendamento)
```

---

## Arquitetura de componentes

Os componentes são organizados em camadas, da mais genérica para a mais específica:

```
shadcn/ui (Button, Input, Badge, Dialog...)
    ↓
Primitivos de domínio (StatusBadge, Avatar, PriceTag, EmptyState)
    ↓
Componentes de estado (Spinner, Skeleton, ErrorState)
    ↓
Compostos reutilizáveis (HorarioSlot, ServicoCard, AgendamentoCard...)
    ↓
Layout / Navegação (Sidebar, AdminLayout, BottomNav)
    ↓
Páginas
```

---

## Modelo de dados

```ts
type Cliente = {
  id: string
  nome: string
  telefone: string
}

type Servico = {
  id: string
  nome: string
  duracao: number  // minutos
  valor: number    // BRL
}

type Agendamento = {
  id: string
  clienteId: string
  servicos: Servico[]
  data: string
  status: "AGENDADO" | "CONCLUIDO" | "CANCELADO"
  pagamento: "PAGO" | "PENDENTE"
}
```

---

## Rotas

| Rota | Descrição | Acesso |
|---|---|---|
| `/` | Boas-vindas | Público |
| `/login` | Login / Cadastro | Público |
| `/agendar` | Novo agendamento | Cliente |
| `/agendar/confirmacao` | Recibo do agendamento | Cliente |
| `/perfil` | Perfil e histórico | Cliente |
| `/avaliacao` | Avaliar serviço | Cliente |
| `/admin/agenda` | Dashboard | Admin |
| `/admin/clientes` | Lista de clientes | Admin |
| `/admin/servicos` | Gerenciar serviços | Admin |
| `/admin/horarios` | Configurar horários | Admin |
| `/admin/caixa` | Fechamento financeiro | Admin |

---

## Variáveis de ambiente

| Variável | Descrição | Exemplo |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | URL base da API | `http://localhost:3333` |

---

## Convenções

- Componentes em `PascalCase`, arquivos em `kebab-case`
- `"use client"` apenas onde há interatividade (hooks, eventos)
- Páginas server components por padrão
- Comentários `// TODO:` marcam onde conectar dados reais da API
- Commits em português seguindo o padrão `feat:`, `fix:`, `chore:`
