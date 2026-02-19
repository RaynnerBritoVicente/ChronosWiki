# 📖 PRD: Chronos Wiki - Sistema de Campanha RPG

## 1. Visão Geral

O **Chronos** é uma aplicação web de Wiki pessoal e colaborativa, desenhada especificamente para mestres e jogadores de RPG de mesa (com foco inicial no sistema _Ordem Paranormal_ ). O objetivo é centralizar o _lore_ , fichas de personagens, mapas e documentos de forma interconectada e imersiva.

## 2. Objetivos Estratégicos

- **Centralização:** Eliminar o uso de documentos espalhados (Notion, Drive, Whatsapp).
- **Imersão:** Proporcionar uma interface que mude a "vibe" conforme o tema (Pergaminho vs. Paranormal).
- **Visualização de Dados:** Demonstrar o poder dos personagens através de gráficos de radar para atributos.

---

## 3. Stack Tecnológica

- **Frontend:** [Next.js](https://nextjs.org/) (App Router).
- **Backend:** [NestJS](https://nestjs.com/) (Arquitetura Modular).
- **Banco de Dados:** [PostgreSQL](https://www.postgresql.org/).
- **ORM:** [Prisma](https://www.prisma.io/).
- **UI Library:** [Shadcn/ui](https://ui.shadcn.com/) (Tailwind CSS).
- **Gráficos:** [Recharts](https://recharts.org/) ou [Nivo](https://www.google.com/search?q=https://nivo.rocks/) (Radar Chart).

---

## 4. Requisitos Funcionais

### 4.1 Gestão de Conteúdo (Wiki)

- **Sistema de Páginas:** CRUD de páginas com suporte a **Markdown** .
- **Links Dinâmicos:** Referenciar outras páginas usando sintaxe `[[Nome da Página]]`.
- **Categorização:** Sistema de Tags coloridas para filtrar conteúdos (ex: #NPC, #Local, #Ritual).
- **Privacidade:** Controle de visibilidade (Páginas visíveis apenas para o Mestre).

### 4.2 Atributos e Personagens (Sistema Ordem Paranormal)

- **Stats Engine:** Cadastro de atributos base: **FOR, AGI, INT, VIG, PRE** .
- **Visualização Radar:** Gráfico de pentágono automático baseado nos atributos inseridos.
- **Galeria:** Upload de retratos e imagens de referência (via URL/Cloudinary).

### 4.3 Experiência do Usuário (UX)

- **Theming Dual:**
  - _Light Mode (Pergaminho):_ Estética de biblioteca antiga, tons sépia, fontes serifadas.
  - _Dark Mode (Vazio/Paranormal):_ Tons escuros, brilho neon (roxo/verde), fontes modernas.

---

## 5. Modelagem de Dados (Schema Inicial)

**Snippet de código**

```
// Exemplo de entidades principais
model User {
  id        String   @id @default(uuid())
  role      Role     @default(PLAYER) // ADMIN, MASTER, PLAYER
  campaigns CampaignMember[]
}

model Page {
  id           String   @id @default(uuid())
  title        String
  slug         String   @unique
  content      String   @db.Text
  isPrivate    Boolean  @default(false)
  stats        CharacterStats?
  tags         Tag[]
}

model CharacterStats {
  id           String @id @default(uuid())
  forca        Int    @default(0)
  agilidade    Int    @default(0)
  inteligencia Int    @default(0)
  vigor        Int    @default(0)
  presenca     Int    @default(0)
  page         Page   @relation(fields: [pageId], references: [id])
  pageId       String @unique
}
```

---

## 6. Roadmap de Desenvolvimento

### Fase 1: Fundação (MVP)

- [ ] Configuração do Workspace (Next.js + NestJS + Prisma).
- [ ] Autenticação simples e criação de Campanha.
- [ ] CRUD de páginas Wiki com Markdown simples.

### Fase 2: Atributos e Visualização

- [ ] Implementação do `CharacterStats` no banco de dados.
- [ ] Integração da biblioteca de gráficos (Radar Chart) no Frontend.
- [ ] Sistema de Tags e busca textual.

### Fase 3: Polimento e Imersão

- [ ] Implementação dos Temas (Light/Dark) com Shadcn/ui.
- [ ] Upload de imagens para galeria.
- [ ] Links dinâmicos entre páginas.
