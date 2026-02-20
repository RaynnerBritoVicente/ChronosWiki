# 🕰️ Chronos Wiki

> Wiki imersiva para campanhas de RPG de mesa — *O Outro Lado aguarda.*

Stack: **Next.js 14** · **NestJS** · **PostgreSQL** · **Prisma** · **npm workspaces**

---

## 📁 Estrutura do Monorepo

```
chronos/
├── apps/
│   ├── web/          → Frontend Next.js (App Router)
│   └── api/          → Backend NestJS (Fastify)
├── packages/
│   ├── database/     → Prisma schema + client compartilhado
│   └── shared/       → tipos e utilitários comuns (futuro)
├── docker-compose.yml

```

---

## 🚀 Setup Inicial (passo a passo)

### 1. Pré-requisitos

- [Node.js](https://nodejs.org/) >= 20
- Node.js workspaces nativo (npm >= 7)
- [Docker](https://www.docker.com/) + Docker Compose

---

### 2. Clonar e instalar dependências

```bash
git clone <seu-repo> chronos
cd chronos
npm install
```

---

### 3. Configurar variáveis de ambiente

```bash
# Raiz (para Docker)
cp .env.example .env

# API
cp apps/api/.env.example apps/api/.env

# Frontend
cp apps/web/.env.example apps/web/.env.local
```

> ⚠️ **Importante:** edite `apps/api/.env` e defina um `JWT_SECRET` forte.

---

### 4. Subir o banco de dados

```bash
docker compose up -d
```

Aguarda o container ficar saudável (~5s), então:

```bash
# Rodar as migrations iniciais
npm run db:migrate

# Gerar o Prisma Client
npm run db:generate

# Popular com dados iniciais
npm run db:seed
```

O **pgAdmin** fica disponível em `http://localhost:5432` (admin@chronos.dev / admin).

---

### 5. Rodar em desenvolvimento

```bash
npm run dev
```

| Serviço  | URL                              |
|----------|----------------------------------|
| Frontend | http://localhost:3000            |
| API      | http://localhost:3001/api/v1     |
| Swagger  | http://localhost:3001/docs       |
| pgAdmin  | http://localhost:5050            |

---

## 🗄️ Database

### Comandos úteis

```bash
# Abrir o Prisma Studio (GUI do banco)
npm run db:studio

# Criar uma nova migration após editar o schema
npm run db:migrate

# Reset completo (apaga tudo e re-roda migrations + seed)
npm run db:reset --workspace=packages/database
```

---

## 🗺️ Roadmap

### ✅ Fase 0 — Setup (atual)
- Monorepo npm workspaces
- Docker Compose (PostgreSQL + pgAdmin)
- Prisma schema completo
- NestJS com autenticação JWT
- Next.js 14 com tema dual (Pergaminho / Paranormal)

### 🔲 Fase 1 — MVP
- [ ] CRUD de campanhas
- [ ] CRUD de páginas wiki com Markdown
- [ ] Links dinâmicos `[[Página]]`
- [ ] Controle de privacidade (is_private)

### 🔲 Fase 2 — Atributos e Visualização
- [ ] CharacterStats (FOR, AGI, INT, VIG, PRE)
- [ ] Radar Chart (Recharts)
- [ ] Sistema de Tags com filtros
- [ ] Grafo de conexões entre páginas

### 🔲 Fase 3 — Polimento e Imersão
- [ ] Temas Pergaminho / Paranormal refinados
- [ ] Upload de imagens via Cloudinary
- [ ] Histórico de revisões
- [ ] Backlinks e navegação contextual

---

## 🔐 Variáveis de Ambiente

### `apps/api/.env`

| Variável             | Descrição                          |
|----------------------|------------------------------------|
| `DATABASE_URL`       | Connection string do PostgreSQL    |
| `JWT_SECRET`         | Segredo para assinar tokens JWT    |
| `JWT_EXPIRES_IN`     | Expiração do token (padrão: `7d`)  |
| `FRONTEND_URL`       | URL do frontend (CORS)             |
| `CLOUDINARY_*`       | Credenciais Cloudinary (Fase 3)    |

### `apps/web/.env.local`

| Variável               | Descrição           |
|------------------------|---------------------|
| `NEXT_PUBLIC_API_URL`  | URL base da API     |
